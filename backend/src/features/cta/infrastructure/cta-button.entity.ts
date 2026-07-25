import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CtaType } from '../../../common/enums';

@Entity('cta_buttons')
export class CtaButton {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column()
  title: string;

  @Column({ type: 'varchar', default: CtaType.Lead })
  type: CtaType;

  @Column({ name: 'target_url', nullable: true })
  targetUrl: string | null;

  @Column({ name: 'deeplink_path', nullable: true })
  deeplinkPath: string | null;

  // form turidagi CTA maydonlari sxemasi (TZ 2.6.2)
  @Column({ name: 'form_schema', type: 'jsonb', nullable: true })
  formSchema: unknown | null;

  // asosiy / ikkilamchi / diqqat tortuvchi
  @Column({ nullable: true })
  style: string | null;

  // video ostida / chat tepasida / suzuvchi
  @Column({ nullable: true })
  position: string | null;

  @Column({ name: 'is_active', default: false })
  isActive: boolean;

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number;

  // efir boshlanganidan N daqiqa keyin avtomatik chiqadi (TZ 2.6.4)
  @Column({ name: 'auto_show_after_minutes', type: 'int', nullable: true })
  autoShowAfterMinutes: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
