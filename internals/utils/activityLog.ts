import fs from 'fs';
import { join, dirname } from 'path';

export interface ActivityLogActor {
  id: number;
  name: string;
  username: string;
}

export interface ActivityLogItem {
  id: number | string;
  title: string; // Descriptive title, e.g. "Menambahkan Ulinnuha pada data siswa"
  jenisData: string;
  detailUrl: string;
  actor: ActivityLogActor;
  timestamp: string; // ISO string
}

export type ActivityLogInput = Omit<ActivityLogItem, 'id' | 'timestamp' | 'actor'> & {
  id?: number | string;
  timestamp?: string;
  actor?: Partial<ActivityLogActor>;
};

export type ActivityLogResolver = (
  context: any
) =>
  | Promise<ActivityLogInput | ActivityLogInput[] | null | undefined | void>
  | ActivityLogInput
  | ActivityLogInput[]
  | null
  | undefined
  | void;

export interface ActivityLogOptions {
  filePath?: string;
  maxItems?: number;
}

const DEFAULT_LOG_FILE_PATH = join(process.cwd(), 'storage/logs/activity_logs.json');
const DEFAULT_MAX_ITEMS = 500;

/**
 * Membaca riwayat activity logs dari berkas JSON
 */
export function getActivityLogs(filePath: string = DEFAULT_LOG_FILE_PATH): ActivityLogItem[] {
  try {
    if (!fs.existsSync(filePath)) {
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('[ActivityLog] Gagal membaca berkas activity logs:', error);
    return [];
  }
}

/**
 * Menulis / menyisipkan item log baru ke berkas JSON
 */
export function writeActivityLogs(
  items: ActivityLogItem | ActivityLogItem[],
  options?: ActivityLogOptions
): ActivityLogItem[] {
  try {
    const filePath = options?.filePath || DEFAULT_LOG_FILE_PATH;
    const maxItems = options?.maxItems || DEFAULT_MAX_ITEMS;
    const targetDir = dirname(filePath);

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const existingLogs = getActivityLogs(filePath);
    const newItems = Array.isArray(items) ? items : [items];

    // Prepend log baru agar log terbaru berada di urutan teratas
    const combined = [...newItems, ...existingLogs].slice(0, maxItems);

    fs.writeFileSync(filePath, JSON.stringify(combined, null, 2), 'utf-8');
    return combined;
  } catch (error) {
    console.error('[ActivityLog] Gagal menulis ke berkas activity logs:', error);
    return [];
  }
}

/**
 * Helper fleksibel untuk memformat dan menyimpan log aktivitas
 */
export function saveActivityLog(
  input: ActivityLogInput | ActivityLogInput[],
  defaultActor?: Partial<ActivityLogActor>,
  options?: ActivityLogOptions
): ActivityLogItem[] {
  const inputs = Array.isArray(input) ? input : [input];
  if (!inputs.length) return [];

  const now = Date.now();
  const formattedItems: ActivityLogItem[] = inputs.map((item, index) => ({
    id: item.id ?? (now + index),
    title: item.title,
    jenisData: item.jenisData,
    detailUrl: item.detailUrl || '#',
    actor: {
      id: Number(item.actor?.id ?? defaultActor?.id ?? 0),
      name: String(item.actor?.name ?? defaultActor?.name ?? 'Admin'),
      username: String(item.actor?.username ?? defaultActor?.username ?? 'admin'),
    },
    timestamp: item.timestamp ?? new Date(now + index).toISOString(),
  }));

  return writeActivityLogs(formattedItems, options);
}

/**
 * Elysia beforeHandle utility untuk mencatat log aktivitas ke file
 *
 * Contoh penggunaan pada route:
 * ```ts
 * app.delete('/', handler, {
 *   beforeHandle: [
 *     guardFunction,
 *     logActivityBeforeHandle(async ({ body, auth }) => {
 *       // query data sebelum dihapus, lalu return objek log
 *       return {
 *         title: 'Menghapus data siswa ...',
 *         jenisData: 'siswa',
 *         detailUrl: '/kurikulum/admin/siswa'
 *       };
 *     })
 *   ]
 * })
 * ```
 */
export function logActivityBeforeHandle(
  resolver: ActivityLogResolver,
  options?: ActivityLogOptions
) {
  return async (context: any) => {
    try {
      const result = await resolver(context);
      if (!result) return;

      const actorUser = context?.auth?.user;
      const defaultActor: Partial<ActivityLogActor> = {
        id: actorUser?.id,
        name: actorUser?.name,
        username: actorUser?.username,
      };

      saveActivityLog(result, defaultActor, options);
    } catch (error) {
      console.error('[ActivityLog beforeHandle] Error saat memproses activity log:', error);
    }
  };
}

/**
 * Elysia afterHandle utility untuk mencatat log aktivitas setelah operasi (POST/PUT) berhasil
 */
export function logActivityAfterHandle(
  resolver: ActivityLogResolver,
  options?: ActivityLogOptions
) {
  return async (context: any) => {
    try {
      if (context?.set?.status && context.set.status >= 400) return;

      const result = await resolver(context);
      if (!result) return;

      const actorUser = context?.auth?.user;
      const defaultActor: Partial<ActivityLogActor> = {
        id: actorUser?.id,
        name: actorUser?.name,
        username: actorUser?.username,
      };

      saveActivityLog(result, defaultActor, options);
    } catch (error) {
      console.error('[ActivityLog afterHandle] Error saat memproses activity log:', error);
    }
  };
}
