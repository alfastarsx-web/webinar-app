import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DeckStatus } from '../../../common/enums';

@Entity('slide_decks')
export class SlideDeck {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column({ name: 'original_filename' })
  originalFilename: string;

  @Column({ name: 'file_url', nullable: true })
  fileUrl: string | null;

  @Column({ name: 'page_count', default: 0 })
  pageCount: number;

  @Column({
    name: 'processing_status',
    type: 'varchar',
    default: DeckStatus.Pending,
  })
  processingStatus: DeckStatus;

  // Konvertatsiya progressi (0-100) — TZ 3.5.2
  @Column({ name: 'processed_pages', default: 0 })
  processedPages: number;

  @Column({ name: 'uploaded_by', type: 'uuid', nullable: true })
  uploadedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
