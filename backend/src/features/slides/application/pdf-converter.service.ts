import { Injectable, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
// sharp CommonJS modul (`export = sharp`). tsconfig'da esModuleInterop yo'q, shuning
// uchun `import sharp from 'sharp'` runtime'da `sharp_1.default` (undefined) bo'lib
// "is not a function" xatosini beradi. TS CommonJS import sintaksisi to'g'ri ishlaydi.
import sharp = require('sharp');

export interface ConvertedPage {
  pageNumber: number;
  buffer: Buffer;
  width: number;
  height: number;
}

/**
 * PDF sahifalarini WebP rasmga aylantiradi (TZ 2.3.2): kamida 1280px kenglik.
 * poppler-utils `pdftoppm` orqali PNG render qilinadi, so'ng sharp WebP'ga o'giradi.
 * Brauzerda PDF render qilinmaydi (mobil qurilmalarda sekin/beqaror — TZ 2.3.2).
 *
 * Deploy talabi: serverda `poppler-utils` o'rnatilgan bo'lishi kerak
 * (apt-get install poppler-utils / brew install poppler).
 */
@Injectable()
export class PdfConverterService {
  private readonly logger = new Logger('PdfConverter');
  private readonly targetWidth = 1280;

  async isAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      const p = spawn('pdftoppm', ['-v']);
      p.on('error', () => resolve(false));
      p.on('close', () => resolve(true));
    });
  }

  /** PDF buffer → WebP sahifalar. Xatolik bo'lsa Error tashlaydi. */
  async convert(pdf: Buffer): Promise<ConvertedPage[]> {
    const work = await fs.mkdtemp(join(tmpdir(), 'webinar-pdf-'));
    const pdfPath = join(work, 'source.pdf');
    const prefix = join(work, 'page');

    try {
      await fs.writeFile(pdfPath, pdf);
      await this.renderToPng(pdfPath, prefix);

      const files = (await fs.readdir(work))
        .filter((f) => f.startsWith('page') && f.endsWith('.png'))
        .sort((a, b) => this.pageNum(a) - this.pageNum(b));

      const pages: ConvertedPage[] = [];
      for (let i = 0; i < files.length; i++) {
        const raw = await fs.readFile(join(work, files[i]));
        const img = sharp(raw).resize({ width: this.targetWidth, withoutEnlargement: false });
        const buffer = await img.webp({ quality: 82 }).toBuffer();
        const meta = await sharp(buffer).metadata();
        pages.push({
          pageNumber: i + 1,
          buffer,
          width: meta.width ?? this.targetWidth,
          height: meta.height ?? 0,
        });
      }
      return pages;
    } finally {
      await fs.rm(work, { recursive: true, force: true }).catch(() => {});
    }
  }

  private renderToPng(pdfPath: string, prefix: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // -r 150 DPI, -png, kenglikni keyin sharp bilan aniqlaymiz
      const p = spawn('pdftoppm', ['-png', '-r', '150', pdfPath, prefix]);
      let stderr = '';
      p.stderr.on('data', (d) => (stderr += d.toString()));
      p.on('error', (e) =>
        reject(new Error(`pdftoppm ishga tushmadi (poppler-utils o'rnatilganmi?): ${e.message}`)),
      );
      p.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`pdftoppm xato (${code}): ${stderr}`)),
      );
    });
  }

  private pageNum(filename: string): number {
    const m = filename.match(/(\d+)\.png$/);
    return m ? parseInt(m[1], 10) : 0;
  }
}
