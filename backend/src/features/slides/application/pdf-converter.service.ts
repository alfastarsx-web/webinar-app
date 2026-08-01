import { Injectable, Logger } from '@nestjs/common';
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
 * Render mupdf (WASM) orqali — tashqi tizim paketi (poppler) KERAK EMAS, hammasi
 * node_modules ichida keladi. So'ng sharp WebP'ga o'giradi.
 *
 * Brauzerda PDF render qilinmaydi (mobil qurilmalarda sekin/beqaror — TZ 2.3.2).
 */
@Injectable()
export class PdfConverterService {
  private readonly logger = new Logger('PdfConverter');
  private readonly targetWidth = 1280;

  // mupdf ESM-only. tsconfig `module: commonjs` bo'lgani uchun oddiy `import()` ni
  // TS `require()` ga aylantiradi va ERR_REQUIRE_ESM beradi. Function konstruktori
  // orqali chaqirsak, TS uni o'zgartirmaydi va runtime'da haqiqiy dinamik import bo'ladi.
  // (Type sifatida `any` — tsconfig moduleResolution mupdf `exports` type'larini
  // o'qimaydi, ammo modul runtime'da dinamik yuklanadi.)
  private mupdf: Promise<any> | null = null;

  private loadMupdf(): Promise<any> {
    if (!this.mupdf) {
      const dynamicImport = new Function('m', 'return import(m)') as (
        m: string,
      ) => Promise<any>;
      this.mupdf = dynamicImport('mupdf');
    }
    return this.mupdf;
  }

  /** PDF buffer → WebP sahifalar. Xatolik bo'lsa Error tashlaydi. */
  async convert(pdf: Buffer): Promise<ConvertedPage[]> {
    const mupdf = await this.loadMupdf();
    const doc = mupdf.Document.openDocument(pdf, 'application/pdf');
    try {
      const count = doc.countPages();
      const pages: ConvertedPage[] = [];

      for (let i = 0; i < count; i++) {
        const page = doc.loadPage(i);
        try {
          const bounds = page.getBounds(); // [x0, y0, x1, y1] (punkt)
          const widthPts = bounds[2] - bounds[0];
          const scale = widthPts > 0 ? this.targetWidth / widthPts : 1;

          const pixmap = page.toPixmap(
            mupdf.Matrix.scale(scale, scale),
            mupdf.ColorSpace.DeviceRGB,
            false,
          );
          let png: Uint8Array;
          try {
            png = pixmap.asPNG();
          } finally {
            pixmap.destroy();
          }

          const webp = await sharp(Buffer.from(png))
            .resize({ width: this.targetWidth, withoutEnlargement: false })
            .webp({ quality: 82 })
            .toBuffer();
          const meta = await sharp(webp).metadata();

          pages.push({
            pageNumber: i + 1,
            buffer: webp,
            width: meta.width ?? this.targetWidth,
            height: meta.height ?? 0,
          });
        } finally {
          page.destroy();
        }
      }

      if (pages.length === 0) throw new Error('PDF sahifasi topilmadi');
      return pages;
    } finally {
      doc.destroy();
    }
  }
}
