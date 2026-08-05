import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Webinar } from '../infrastructure/webinar.entity';
import { ViewMode, WebinarStatus } from '../../../common/enums';
import { extractYoutubeVideoId } from '../../../common/youtube';
import { RealtimeBus } from '../../realtime/realtime-bus';
import {
  CreateWebinarDto,
  ListWebinarsQueryDto,
  UpdateWebinarDto,
} from '../presentation/dto/webinar.dto';

@Injectable()
export class WebinarsService {
  constructor(
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly bus: RealtimeBus,
  ) {}

  async list(query: ListWebinarsQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const where = query.status ? { status: query.status } : {};

    const [items, total] = await this.webinars.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async getOrFail(id: string): Promise<Webinar> {
    const webinar = await this.webinars.findOne({ where: { id } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    return webinar;
  }

  async create(dto: CreateWebinarDto, createdBy: string | null): Promise<Webinar> {
    const webinar = this.webinars.create({
      title: dto.title,
      description: dto.description ?? null,
      speakerName: dto.speakerName ?? null,
      speakerTitle: dto.speakerTitle ?? null,
      speakerPhotoUrl: dto.speakerPhotoUrl ?? null,
      youtubeVideoId: extractYoutubeVideoId(dto.youtubeUrl),
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
      status: dto.scheduledAt ? WebinarStatus.Scheduled : WebinarStatus.Draft,
      createdBy,
    });
    this.applyOptional(webinar, dto);
    return this.webinars.save(webinar);
  }

  async update(id: string, dto: UpdateWebinarDto): Promise<Webinar> {
    const webinar = await this.getOrFail(id);
    if (dto.title !== undefined) webinar.title = dto.title;
    if (dto.description !== undefined) webinar.description = dto.description;
    if (dto.speakerName !== undefined) webinar.speakerName = dto.speakerName;
    if (dto.speakerTitle !== undefined) webinar.speakerTitle = dto.speakerTitle;
    if (dto.speakerPhotoUrl !== undefined) webinar.speakerPhotoUrl = dto.speakerPhotoUrl;
    if (dto.youtubeUrl !== undefined) {
      webinar.youtubeVideoId = extractYoutubeVideoId(dto.youtubeUrl);
    }
    if (dto.scheduledAt !== undefined) webinar.scheduledAt = new Date(dto.scheduledAt);
    if (dto.viewMode !== undefined) webinar.viewMode = dto.viewMode;
    const wasRecorded = webinar.recordedSync;
    this.applyOptional(webinar, dto);

    // Jonli efirda avtovebinar yangi yoqilsa — "tasma" shu ondan boshlanadi.
    if (dto.recordedSync === true && !wasRecorded && webinar.status === WebinarStatus.Live) {
      webinar.startedAt = new Date();
    }
    const saved = await this.webinars.save(webinar);

    // Live tomoshabinlar video sinxronini yangilashi uchun.
    if (dto.recordedSync !== undefined || dto.youtubeUrl !== undefined) {
      this.bus.toWebinar(saved.id, 'video:sync', {
        recordedSync: saved.recordedSync,
        startedAt: saved.startedAt,
        youtubeVideoId: saved.youtubeVideoId,
      });
    }
    // HTML prezentatsiya havolasi o'zgarsa — live tomoshabinlarga yuboramiz.
    if (dto.slideUrl !== undefined) {
      this.bus.toWebinar(saved.id, 'presentation:url', { slideUrl: saved.slideUrl });
    }
    return saved;
  }

  private applyOptional(webinar: Webinar, dto: CreateWebinarDto): void {
    if (dto.videoControlMode !== undefined) webinar.videoControlMode = dto.videoControlMode;
    if (dto.recordedSync !== undefined) webinar.recordedSync = dto.recordedSync;
    if (dto.slideUrl !== undefined) webinar.slideUrl = dto.slideUrl ? dto.slideUrl.trim() : null;
    if (dto.chatMode !== undefined) webinar.chatMode = dto.chatMode;
    if (dto.viewersExtra !== undefined) webinar.viewersExtra = dto.viewersExtra;
    if (dto.chatSlowSeconds !== undefined) webinar.chatSlowSeconds = dto.chatSlowSeconds;
    if (dto.viewersNamesCount !== undefined) webinar.viewersNamesCount = dto.viewersNamesCount;
    if (dto.accessOpen !== undefined) webinar.accessOpen = dto.accessOpen;
    if (dto.joinAnnounce !== undefined) webinar.joinAnnounce = dto.joinAnnounce;
  }

  async start(id: string): Promise<Webinar> {
    const webinar = await this.getOrFail(id);
    webinar.status = WebinarStatus.Live;
    // Avtovebinar bo'lsa har "boshlash"da tasma 0'dan boshlanadi; jonli efirda esa
    // birinchi boshlangan vaqt saqlanadi.
    webinar.startedAt = webinar.recordedSync ? new Date() : (webinar.startedAt ?? new Date());
    const saved = await this.webinars.save(webinar);
    this.bus.toWebinar(id, 'webinar:status', { status: WebinarStatus.Live, startedAt: saved.startedAt });
    return saved;
  }

  async end(id: string): Promise<Webinar> {
    const webinar = await this.getOrFail(id);
    webinar.status = WebinarStatus.Ended;
    webinar.endedAt = new Date();
    const saved = await this.webinars.save(webinar);
    this.bus.toWebinar(id, 'webinar:status', { status: WebinarStatus.Ended });
    return saved;
  }

  /** Ko'rinish rejimini o'zgartiradi (video/slide/split) va barchaga yuboradi (TZ 4.3 view:mode). */
  async setViewMode(id: string, mode: ViewMode): Promise<Webinar> {
    const webinar = await this.getOrFail(id);
    webinar.viewMode = mode;
    const saved = await this.webinars.save(webinar);
    this.bus.toWebinar(id, 'view:mode', { mode });
    return saved;
  }

  async remove(id: string): Promise<void> {
    const webinar = await this.getOrFail(id);
    await this.webinars.remove(webinar);
  }

  /**
   * Viewer (WebView) uchun ochiq holat — hech qanday maxfiy ma'lumot yo'q.
   */
  toPublicState(webinar: Webinar) {
    return {
      id: webinar.id,
      title: webinar.title,
      description: webinar.description,
      speakerName: webinar.speakerName,
      speakerTitle: webinar.speakerTitle,
      speakerPhotoUrl: webinar.speakerPhotoUrl,
      youtubeVideoId: webinar.youtubeVideoId,
      recordedSync: webinar.recordedSync,
      slideUrl: webinar.slideUrl,
      startedAt: webinar.startedAt,
      scheduledAt: webinar.scheduledAt,
      status: webinar.status,
      viewMode: webinar.viewMode,
      currentSlideIndex: webinar.currentSlideIndex,
      activeDeckId: webinar.activeDeckId,
      chatMode: webinar.chatMode,
      chatSlowSeconds: webinar.chatSlowSeconds,
      videoControlMode: webinar.videoControlMode,
      accessOpen: webinar.accessOpen,
    };
  }
}
