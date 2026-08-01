import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SlideDeck } from '../infrastructure/slide-deck.entity';
import { SlidePage } from '../infrastructure/slide-page.entity';
import { Webinar } from '../../webinars/infrastructure/webinar.entity';
import { DeckStatus } from '../../../common/enums';
import { RealtimeBus } from '../../realtime/realtime-bus';
import { StorageService } from './storage.service';
import { PdfConverterService } from './pdf-converter.service';

const MAX_PAGES = 200; // TZ 3.5.1

@Injectable()
export class SlidesService {
  private readonly logger = new Logger('Slides');

  constructor(
    @InjectRepository(SlideDeck) private readonly decks: Repository<SlideDeck>,
    @InjectRepository(SlidePage) private readonly pages: Repository<SlidePage>,
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly storage: StorageService,
    private readonly converter: PdfConverterService,
    private readonly bus: RealtimeBus,
  ) {}

  async uploadDeck(
    webinarId: string,
    file: { originalname: string; mimetype: string; buffer: Buffer; size: number },
    adminId: string | null,
  ) {
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Faqat PDF fayl qabul qilinadi');
    }
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');

    const deck = await this.decks.save(
      this.decks.create({
        webinarId,
        originalFilename: file.originalname,
        processingStatus: DeckStatus.Pending,
        uploadedBy: adminId,
      }),
    );

    // Konvertatsiya fon rejimida (efirni bloklamaydi) — progress deck qatorida
    void this.processDeck(deck.id, file.buffer);
    return this.toDeckDto(deck);
  }

  private async processDeck(deckId: string, pdf: Buffer): Promise<void> {
    await this.decks.update(deckId, { processingStatus: DeckStatus.Processing, processedPages: 0 });
    const deck = await this.decks.findOne({ where: { id: deckId } });
    if (!deck) return;

    try {
      const converted = await this.converter.convert(pdf);
      if (converted.length === 0) throw new Error('Sahifa topilmadi');
      if (converted.length > MAX_PAGES) {
        throw new Error(`Sahifalar soni ${MAX_PAGES} dan oshmasligi kerak (${converted.length})`);
      }

      for (const page of converted) {
        const rel = `webinars/${deck.webinarId}/decks/${deck.id}/page-${page.pageNumber}.webp`;
        await this.storage.write(rel, page.buffer);
        await this.pages.save(
          this.pages.create({
            deckId: deck.id,
            pageNumber: page.pageNumber,
            imageUrl: this.storage.publicUrl(rel),
            width: page.width,
            height: page.height,
          }),
        );
        await this.decks.update(deck.id, { processedPages: page.pageNumber });
      }

      await this.decks.update(deck.id, {
        processingStatus: DeckStatus.Ready,
        pageCount: converted.length,
        processedPages: converted.length,
      });

      // Deck tayyor bo'lgach avtomatik faollashtiramiz — agar vebinarda hali faol
      // prezentatsiya bo'lmasa. Aks holda slaydlar hech qachon ko'rinmaydi:
      // viewer `activeDeckId` ga qaraydi, admin esa slayd bosishda deckId yubormaydi.
      const webinar = await this.webinars.findOne({ where: { id: deck.webinarId } });
      if (webinar && !webinar.activeDeckId) {
        webinar.activeDeckId = deck.id;
        webinar.currentSlideIndex = 0;
        await this.webinars.save(webinar);
        // 'slide:change' — viewer aynan shu eventni eshitadi (onSlide).
        this.bus.toWebinar(deck.webinarId, 'slide:change', {
          slideIndex: 0,
          deckId: deck.id,
          imageUrl: this.storage.publicUrl(
            `webinars/${deck.webinarId}/decks/${deck.id}/page-1.webp`,
          ),
        });
      }

      this.bus.toAdmins(deck.webinarId, 'deck:ready', { deckId: deck.id, pageCount: converted.length });
    } catch (e) {
      this.logger.error(`Konvertatsiya xatosi (${deckId}): ${(e as Error).message}`);
      await this.decks.update(deck.id, { processingStatus: DeckStatus.Failed });
      this.bus.toAdmins(deck.webinarId, 'deck:failed', { deckId: deck.id, message: (e as Error).message });
    }
  }

  async listDecks(webinarId: string) {
    const decks = await this.decks.find({ where: { webinarId }, order: { createdAt: 'ASC' } });
    return decks.map((d) => this.toDeckDto(d));
  }

  async getDeck(deckId: string) {
    const deck = await this.decks.findOne({ where: { id: deckId } });
    if (!deck) throw new NotFoundException('Prezentatsiya topilmadi');
    const pages = await this.pages.find({ where: { deckId }, order: { pageNumber: 'ASC' } });
    return { ...this.toDeckDto(deck), pages: pages.map((p) => ({ pageNumber: p.pageNumber, imageUrl: p.imageUrl })) };
  }

  /** Viewer uchun faol deck sahifalari (oldindan yuklash — TZ 2.3.3). */
  async viewerSlides(webinarId: string) {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar?.activeDeckId) return { deckId: null, currentSlideIndex: 0, pages: [] };
    const pages = await this.pages.find({
      where: { deckId: webinar.activeDeckId },
      order: { pageNumber: 'ASC' },
    });
    return {
      deckId: webinar.activeDeckId,
      currentSlideIndex: webinar.currentSlideIndex,
      pages: pages.map((p) => ({ pageNumber: p.pageNumber, imageUrl: p.imageUrl })),
    };
  }

  /** Moderator slaydni almashtiradi — barcha foydalanuvchilarda sinxron (TZ 2.3.1, 4.3 slide:change). */
  async goToSlide(webinarId: string, slideIndex: number, deckId?: string) {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');

    const activeDeckId = deckId ?? webinar.activeDeckId;
    if (!activeDeckId) throw new BadRequestException('Faol prezentatsiya yo‘q');

    const idx = Math.max(0, slideIndex);
    const page = await this.pages.findOne({
      where: { deckId: activeDeckId, pageNumber: idx + 1 },
    });

    webinar.activeDeckId = activeDeckId;
    webinar.currentSlideIndex = idx;
    await this.webinars.save(webinar);

    this.bus.toWebinar(webinarId, 'slide:change', {
      slideIndex: idx,
      deckId: activeDeckId,
      imageUrl: page?.imageUrl ?? null,
    });
    return { slideIndex: idx, deckId: activeDeckId, imageUrl: page?.imageUrl ?? null };
  }

  private toDeckDto(d: SlideDeck) {
    return {
      id: d.id,
      originalFilename: d.originalFilename,
      pageCount: d.pageCount,
      processedPages: d.processedPages,
      processingStatus: d.processingStatus,
      createdAt: d.createdAt,
    };
  }
}
