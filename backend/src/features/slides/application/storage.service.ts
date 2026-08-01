import { Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';
import { env } from '../../../config/env';

/**
 * Lokal fayl xotirasi (TZ 4.2 muqobili: server disk + CDN).
 * Fayllar STORAGE_LOCAL_DIR ostida saqlanadi, main.ts /public orqali xizmat qiladi.
 * S3 driver keyinchalik shu interfeys ortidan qo'shilishi mumkin.
 */
@Injectable()
export class StorageService {
  private readonly root = join(process.cwd(), env.storage.localDir);

  async ensureDir(relDir: string): Promise<string> {
    const abs = join(this.root, relDir);
    await fs.mkdir(abs, { recursive: true });
    return abs;
  }

  async write(relPath: string, data: Buffer): Promise<string> {
    const abs = join(this.root, relPath);
    await fs.mkdir(join(abs, '..'), { recursive: true });
    await fs.writeFile(abs, data);
    return abs;
  }

  absPath(relPath: string): string {
    return join(this.root, relPath);
  }

  /** Public URL — /public prefiksi bilan (main.ts useStaticAssets). */
  publicUrl(relPath: string): string {
    return `${env.storage.publicUrl.replace(/\/$/, '')}/${relPath.replace(/^\//, '')}`;
  }

  async remove(relPath: string): Promise<void> {
    await fs.rm(join(this.root, relPath), { recursive: true, force: true });
  }
}
