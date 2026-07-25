import * as dotenv from 'dotenv';

dotenv.config();

const int = (v: string | undefined, def: number): number => {
  const n = parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : def;
};

const bool = (v: string | undefined, def: boolean): boolean => {
  if (v === undefined) return def;
  return v === 'true' || v === '1';
};

const list = (v: string | undefined): string[] =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: int(process.env.PORT, 4100),
  corsOrigins: list(process.env.CORS_ORIGINS),

  db: {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: int(process.env.DB_PORT, 5433),
    name: process.env.DB_NAME ?? 'webinar',
    user: process.env.DB_USER ?? 'webinar',
    pass: process.env.DB_PASS ?? 'webinar',
    sync: bool(process.env.TYPEORM_SYNC, true),
  },

  redis: {
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: int(process.env.REDIS_PORT, 6380),
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret',
    accessTtl: int(process.env.JWT_ACCESS_TTL, 900),
    refreshTtl: int(process.env.JWT_REFRESH_TTL, 1209600),
  },

  viewerTokenSecret: process.env.VIEWER_TOKEN_SECRET ?? 'dev-viewer-secret',

  seed: {
    enabled: bool(process.env.SEED_DEMO, true),
    adminEmail: process.env.SEED_ADMIN_EMAIL ?? 'admin@webinar.uz',
    adminPassword: process.env.SEED_ADMIN_PASSWORD ?? 'admin12345',
  },

  storage: {
    driver: process.env.STORAGE_DRIVER ?? 'local',
    localDir: process.env.STORAGE_LOCAL_DIR ?? 'storage',
    publicUrl: process.env.STORAGE_PUBLIC_URL ?? 'http://localhost:4100/static',
  },
};

export type Env = typeof env;
