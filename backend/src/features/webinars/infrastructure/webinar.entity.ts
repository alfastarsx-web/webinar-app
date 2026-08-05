import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  ChatMode,
  VideoControlMode,
  ViewMode,
  WebinarStatus,
} from '../../../common/enums';

@Entity('webinars')
export class Webinar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'speaker_name', nullable: true })
  speakerName: string | null;

  @Column({ name: 'speaker_title', nullable: true })
  speakerTitle: string | null;

  @Column({ name: 'speaker_photo_url', nullable: true })
  speakerPhotoUrl: string | null;

  @Column({ name: 'youtube_video_id', nullable: true })
  youtubeVideoId: string | null;

  // Avtovebinar: yozib olingan YouTube video efirdek sinxron ko'rsatiladi
  // (pozitsiya = hozir - startedAt). Har bir tomoshabin bir xil daqiqada ko'radi.
  @Column({ name: 'recorded_sync', default: false })
  recordedSync: boolean;

  // HTML prezentatsiya havolasi (PDF o'rniga iframe'da ko'rsatiladi).
  @Column({ name: 'slide_url', type: 'text', nullable: true })
  slideUrl: string | null;

  @Index()
  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt: Date | null;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'ended_at', type: 'timestamptz', nullable: true })
  endedAt: Date | null;

  @Index()
  @Column({ type: 'varchar', default: WebinarStatus.Draft })
  status: WebinarStatus;

  @Column({ name: 'view_mode', type: 'varchar', default: ViewMode.Video })
  viewMode: ViewMode;

  @Column({ name: 'current_slide_index', default: 0 })
  currentSlideIndex: number;

  @Column({ name: 'active_deck_id', type: 'uuid', nullable: true })
  activeDeckId: string | null;

  @Column({ name: 'chat_mode', type: 'varchar', default: ChatMode.Open })
  chatMode: ChatMode;

  @Column({ name: 'chat_slow_seconds', default: 30 })
  chatSlowSeconds: number;

  // Moderator qo'shgan "qo'shimcha" tomoshabinlar soni (TZ 2.5.2)
  @Column({ name: 'viewers_extra', default: 0 })
  viewersExtra: number;

  // Ismlar bilan ko'rsatiladigan tomoshabinlar soni (10-15, TZ 2.5.3)
  @Column({ name: 'viewers_names_count', default: 12 })
  viewersNamesCount: number;

  // Eng yuqori bir vaqtdagi real tomoshabinlar (peak, TZ 3.8.1)
  @Column({ name: 'peak_viewers', default: 0 })
  peakViewers: number;

  @Column({ name: 'peak_at', type: 'timestamptz', nullable: true })
  peakAt: Date | null;

  @Column({
    name: 'video_control_mode',
    type: 'varchar',
    default: VideoControlMode.Strict,
  })
  videoControlMode: VideoControlMode;

  @Column({ name: 'access_open', default: true })
  accessOpen: boolean;

  // Chatda "foydalanuvchi qo'shildi" tizim xabari (TZ 2.5.5)
  @Column({ name: 'join_announce', default: false })
  joinAnnounce: boolean;

  // Omad barabani (prize wheel) konfiguratsiyasi
  @Column({ name: 'wheel_enabled', default: false })
  wheelEnabled: boolean;

  // Baraban ochilish vaqti (viewerda countdown shu vaqtga sanaydi). null = darhol.
  @Column({ name: 'wheel_opens_at', type: 'timestamptz', nullable: true })
  wheelOpensAt: Date | null;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
