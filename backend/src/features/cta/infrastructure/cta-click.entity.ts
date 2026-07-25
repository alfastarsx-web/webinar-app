import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { LeadStatus } from '../../../common/enums';

/**
 * CTA bosilishi = lead. Ism/telefon o'sha paytdagi holat (snapshot) sifatida saqlanadi (TZ 2.6.5).
 */
@Index('idx_cta_clicks_webinar_clicked', ['webinarId', 'clickedAt'])
@Entity('cta_clicks')
export class CtaClick {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column({ name: 'cta_id', type: 'uuid' })
  ctaId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'user_name', nullable: true })
  userName: string | null;

  @Column({ name: 'user_phone', nullable: true })
  userPhone: string | null;

  @Column({ name: 'form_data', type: 'jsonb', nullable: true })
  formData: unknown | null;

  @Column({ name: 'slide_index_at_click', type: 'int', nullable: true })
  slideIndexAtClick: number | null;

  @Column({ name: 'seconds_since_join', type: 'int', nullable: true })
  secondsSinceJoin: number | null;

  @Column({ name: 'lead_status', type: 'varchar', default: LeadStatus.New })
  leadStatus: LeadStatus;

  @Column({ name: 'lead_note', type: 'text', nullable: true })
  leadNote: string | null;

  @CreateDateColumn({ name: 'clicked_at', type: 'timestamptz' })
  clickedAt: Date;
}
