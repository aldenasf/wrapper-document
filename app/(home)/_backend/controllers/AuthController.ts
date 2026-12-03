import { Elysia } from "elysia"
import bcrypt from "bcryptjs"
import be from "@/externals/utils/be";
import { db } from "@/externals/utils/db";
import { guardedAuth } from "@/externals/utils/elysia";
import { LoadAuth } from "@/internals/utils/elysia";
import { subtle } from "crypto";

function parseDeviceType(userAgent?: string): 'desktop' | 'mobile' | 'tablet' {
  if (!userAgent) return 'desktop';
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk/i.test(ua)) {
    return 'tablet';
  }
  if (/mobi|ipod|phone|iphone|blackberry|opera mini|fennec|minimo|symbian|psp|nintendo/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

function isAllowedMobileOrigin(origin?: string) {
  if (!origin) return false;
  return (process.env.MOBILE_APP_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .includes(origin);
}

const AuthController = new Elysia().use(LoadAuth).group('', (app) => {
  app.post('/login', async ({ body, set, auth, cookie, headers }) => {
    const { username, password } = be.validateRequest(body as any, { username: { required: true }, password: { required: true } });

    // Verify user
    const user = await db.auth.table('users')
      .select('id', 'username', 'password')
      .where({ username })
      .first();

    if (!user) {
      set.status = 422
      return { invalids: { username: ['Username tidak terdaftar!'] } }
    }

    if (auth.user?.id === user.id) {
      set.status = 422
      return { invalids: { username: ['Anda sudah login dengan akun ini!'] } }
    }

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      set.status = 422
      return { invalids: { password: ['Password salah!'] } }
    }
    delete user.password;

    // Insert PAT
    const device = parseDeviceType(headers?.['user-agent']);

    let dataToken: any = null;
    if (auth.user?.token?.id) {
      dataToken = auth.user.token;
      await db.auth.table('tokens').where('id', dataToken.id).update({
        user_id: user.id,
        impersonate_user_id: null,
        device,
        last_used_at: new Date(),
      });
    } else {
      dataToken = await db.auth.table('tokens').create({
        user_id: user.id,
        device,
        last_used_at: new Date(),
      });
    }

    // Generate token
    const encoder = new TextEncoder();
    const data = encoder.encode(String(dataToken.id));

    const secretKey = process.env.APP_SECRET_KEY || 'secretKey'
    const keyBytes = encoder.encode(secretKey.padEnd(32, "0").slice(0, 32)); // Must 32 byte
    const keyMaterial = await subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await subtle.encrypt({ name: "AES-GCM", iv }, keyMaterial, data);

    const combined = Buffer.concat([Buffer.from(iv), Buffer.from(encrypted)]);
    const token = combined.toString("base64url");

    // Get user role defualt
    const userRole = await db.auth.table('user_roles').where('user_id', user.id).orderBy('role_id').first();

    // Set cookies
    const isMobileOrigin = isAllowedMobileOrigin(headers.origin);
    const cookieName = process.env.NEXT_PUBLIC_COOKIE_AUTH || 'userToken';
    cookie[cookieName].set({
      value: token,
      httpOnly: true,
      secure: isMobileOrigin || process.env.NODE_ENV === 'production',
      sameSite: isMobileOrigin ? 'none' : 'lax',
      path: '/',
      // maxAge: 7 * 24 * 60 * 60, // 7 days
      domain: process.env.NEXT_PUBLIC_PARENT_DOMAIN || undefined
    });

    // Response
    return { message: 'Login berhasil!', token, user, userRole };
  }, {});



  app.onBeforeHandle(guardedAuth)
    .post('/logout', async ({ auth, cookie, headers }) => {
      if (auth.user?.token?.id) {
        await db.auth.table('tokens')
          .where("id", auth.user.token.id)
          .delete();
      }

      const isMobileOrigin = isAllowedMobileOrigin(headers.origin);
      const cookieName = process.env.NEXT_PUBLIC_COOKIE_AUTH || 'userToken';
      cookie[cookieName].set({
        value: '',
        maxAge: 0,
        secure: isMobileOrigin || process.env.NODE_ENV === 'production',
        sameSite: isMobileOrigin ? 'none' : 'lax',
        path: '/',
        domain: process.env.NEXT_PUBLIC_PARENT_DOMAIN || undefined
      });

      return { message: "Logout berhasil!" }
    })
    .get('/profile', async ({ auth }) => {
      delete auth?.user?.token;
      return auth;
    })
    .get('/profiles', async ({ auth }) => {
      const user = auth.user?.id ? await db.auth.table('users').where('id', auth.user.id).first() : null;
      if (user) delete (user as any).password;
      return { users: user ? [user] : [] }
    })



  return app
})



export default AuthController
