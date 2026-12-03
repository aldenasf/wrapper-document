import { db } from "@/externals/utils/db";
import Elysia from "elysia";
import { checkAccess } from "./auth";



// #################################################### Plugin ####################################################
type typeCtxUserAuthed = {
  user: (typeUserAuthed & {
    token?: {
      id: string;
      user_id: number;
      device?: string;
      created_at: Date;
      last_used_at: Date;
      impersonate_user_id?: number | null;
    }
  }) | null;
  message?: string;
  statusCode: number;
};



/**
 * Helper function untuk menangani impersonasi pengguna (login sebagai user lain)
 * Mendeteksi target user dari x-client-query / query parameter URL
 */
async function resolveImpersonatedUser(
  adminUser: typeUserAuthed,
  dataToken: any,
  { query, headers }: any
): Promise<typeCtxUserAuthed['user']> {
  const targetId = Number(query?.impersonate_user_id || new URLSearchParams(headers?.['x-client-query']).get('impersonate_user_id'));

  if (!targetId || targetId === Number(dataToken?.user_id) || targetId === adminUser.id) {
    return adminUser;
  }

  const targetUser: typeCtxUserAuthed['user'] = await db.auth.from('users')
    .where('id', targetId)
    .whereNull('deleted_at')
    .first();

  if (!targetUser) return adminUser;

  // Validasi izin real admin
  const adminRole = adminUser.roles?.kurikulum;
  const isTargetStudent = (targetUser.user_type || '').toLowerCase().includes('siswa');
  const requiredRule: any = isTargetStudent ? { 'kurikulum@siswa': ['create'] } : { 'kurikulum@guru-pegawai': ['create'] };
  if (!checkAccess(requiredRule, adminRole)) return adminUser;

  // Query user_roles milik target pengguna
  const userRoles = await db.auth.table('user_roles AS ur')
    .join('roles AS r', 'ur.role_id', 'r.id')
    .select('r.name', 'r.code', 'ur.user_id', 'ur.role_id', 'ur.id AS user_role_id', 'r.permissions')
    .where('ur.user_id', targetUser.id)
    .whereNull('ur.deleted_at')
    .whereNull('r.deleted_at');

  const rolesMap: Record<string, typeRole> = {};
  userRoles.forEach((r: any) => {
    const appCode = r.code?.includes('|')
      ? r.code.split('|')[0]
      : (r.permissions?._app || Object.keys(r.permissions ?? {})[0]?.split('@')[0] || 'kurikulum');
    rolesMap[appCode] = r;
  });

  delete (targetUser as any).password;
  targetUser.token = dataToken;
  targetUser.roles = rolesMap;
  (targetUser as any).is_impersonating = true;
  (targetUser as any).impersonated_by = adminUser.id;
  (targetUser as any).impersonated_by_name = adminUser.name;

  return targetUser;
}



/**
 * Helper function untuk mengambil data admin utama (auto-auth)
 */
async function getAdminUser(): Promise<any> {
  // Prioritas 1: username admin utama (admin@00000001)
  let adminUser = await db.auth.from('users')
    .where('username', 'admin@00000001')
    .whereNull('deleted_at')
    .first();

  // Prioritas 2: user dengan role admin
  if (!adminUser) {
    adminUser = await db.auth.from('users AS u')
      .join('user_roles AS ur', 'u.id', 'ur.user_id')
      .join('roles AS r', 'ur.role_id', 'r.id')
      .where((qb: any) => {
        qb.where('r.code', 'kurikulum|admin')
          .orWhere('r.code', 'like', '%|admin')
          .orWhere('r.name', 'Admin');
      })
      .whereNull('u.deleted_at')
      .whereNull('ur.deleted_at')
      .whereNull('r.deleted_at')
      .select('u.*')
      .orderBy('u.id', 'asc')
      .first();
  }

  // Prioritas 3: username dengan prefix admin
  if (!adminUser) {
    adminUser = await db.auth.from('users')
      .where('username', 'like', 'admin%')
      .whereNull('deleted_at')
      .orderBy('id', 'asc')
      .first();
  }

  // Prioritas 4: fallback user pertama di database
  if (!adminUser) {
    adminUser = await db.auth.from('users')
      .whereNull('deleted_at')
      .orderBy('id', 'asc')
      .first();
  }

  return adminUser;
}



/**
 * Helper function untuk menyusun objek UserAuthed (roles, impersonasi, dan pembersihan password)
 */
async function buildUserAuthed(
  user: any,
  dataToken?: any,
  { query, headers }: any = {}
): Promise<typeCtxUserAuthed['user']> {
  delete (user as any).password;

  // Get roles
  const userRoles = await db.auth.table('user_roles AS ur')
    .join('roles AS r', 'ur.role_id', 'r.id')
    .select(
      'r.name',
      'r.code',
      'ur.user_id',
      'ur.role_id',
      'ur.id AS user_role_id',
      'r.permissions'
    )
    .where('ur.user_id', user.id)
    .whereNull('ur.deleted_at')
    .whereNull('r.deleted_at');

  const rolesMap: Record<string, typeRole> = {};
  userRoles.forEach((r: any) => {
    const appCode = r.code?.includes('|')
      ? r.code.split('|')[0]
      : (r.permissions?._app || Object.keys(r.permissions ?? {})[0]?.split('@')[0] || 'kurikulum');
    rolesMap[appCode] = r;
  });

  // Jika tanpa token (auto auth), lengkapi rolesMap dengan seluruh role admin yang tersedia di sistem
  if (!dataToken) {
    const adminRoles = await db.auth.table('roles')
      .where((qb: any) => {
        qb.where('code', 'like', '%|admin')
          .orWhere('name', 'Admin');
      })
      .whereNull('deleted_at');

    adminRoles.forEach((r: any) => {
      const appCode = r.code?.includes('|')
        ? r.code.split('|')[0]
        : (r.permissions?._app || Object.keys(r.permissions ?? {})[0]?.split('@')[0] || 'kurikulum');
      if (!rolesMap[appCode]) {
        rolesMap[appCode] = r;
      }
    });
  }

  // Fallback admin role jika rolesMap masih kosong
  if (Object.keys(rolesMap).length === 0) {
    const defaultAdminRole = await db.auth.table('roles')
      .where('code', 'kurikulum|admin')
      .orWhere('name', 'Admin')
      .whereNull('deleted_at')
      .first();

    if (defaultAdminRole) {
      const appCode = defaultAdminRole.code?.includes('|')
        ? defaultAdminRole.code.split('|')[0]
        : 'kurikulum';
      rolesMap[appCode] = {
        role_id: defaultAdminRole.id,
        name: defaultAdminRole.name,
        code: defaultAdminRole.code,
        permissions: defaultAdminRole.permissions
      };
    }
  }

  user.token = dataToken;
  user.roles = rolesMap;

  // Handle Impersonation via separate helper function (query / x-client-query)
  return await resolveImpersonatedUser(user, dataToken, { query, headers });
}



export const LoadAuth = new Elysia()
  .derive({ as: 'global' }, async ({ auth: existAuth, ca, cookie, query, headers }: any) => {
    // Check previous derive
    if (existAuth) return { auth: existAuth, ca } as { auth: typeCtxUserAuthed; ca: (rules: Record<string, string[]>) => boolean; };

    // Init var
    let auth: typeCtxUserAuthed = { user: null, statusCode: 401 };

    // Check exist token
    const cookieName = process.env.NEXT_PUBLIC_COOKIE_AUTH || 'userToken';
    const token = cookie[cookieName]?.value;
    const isAutoAuth = String(process.env.NEXT_PUBLIC_AUTO_AUTH).trim().toLowerCase() === 'true';

    if (!token) {
      if (isAutoAuth) {
        const adminUser = await getAdminUser();
        if (adminUser) {
          auth.user = await buildUserAuthed(adminUser, undefined, { query, headers });
          auth.statusCode = 200;
        } else {
          auth.message = 'Admin user not found!';
        }
      } else {
        auth.message = 'Auth token not exist!';
      }
    } else {
      const encoder = new TextEncoder();
      const secretKey = process.env.APP_SECRET_KEY || 'secretKey'
      const keyBytes = encoder.encode(secretKey.padEnd(32, "0").slice(0, 32)); // Must 32 byte
      const keyMaterial = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
      const combined = Buffer.from(token, "base64url");

      // Take first 12 bytes as IV
      const iv = combined.subarray(0, 12);
      const data = combined.subarray(12);

      let tokenId = 0;
      try {
        const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, keyMaterial, data);
        tokenId = Number(new TextDecoder().decode(decrypted));
      } catch (err) { }

      // Check tokenId
      if (!tokenId) auth.message = 'Invalid token value!'; else {
        const qbToken = db.auth.table('tokens').where('id', tokenId)
        const dataToken = await qbToken.clone().first();
        if (!dataToken?.user_id) auth.message = 'Token not registered!'; else {
          // Get user
          const user: typeCtxUserAuthed['user'] = await db.auth.from('users').where('id', dataToken.user_id ?? 0).first();

          if (!user) {
            auth.message = 'User not found or token expired!';
          } else {
            auth.user = await buildUserAuthed(user, dataToken, { query, headers });

            // Final: Inject user to context
            await qbToken.clone().update({ last_used_at: new Date() });
            auth.statusCode = 200;
          }
        }

        // Remove token
        if (auth.statusCode == 401) {
          if (dataToken) await qbToken.clone().delete();
          cookie[cookieName].set({
            value: '',
            maxAge: 0,
            path: '/',
            domain: process.env.NEXT_PUBLIC_PARENT_DOMAIN || undefined
          });
        }
      }
    }

    return {
      auth,
      ca: (rules: Record<string, string[]>) => {
        if (!rules || !Object.keys(rules).length) return true;
        for (const [ruleFeature] of Object.entries(rules)) {
          const appCode = ruleFeature.split('@')[0];
          if (checkAccess(rules, auth.user?.roles?.[appCode])) return true;
        }
        return false;
      }
    }
  })