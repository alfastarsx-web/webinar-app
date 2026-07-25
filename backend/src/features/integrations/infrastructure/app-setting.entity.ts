import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Tizim sozlamalari (key/value): webhook URL, standart CTA shablonlari va h.k. (TZ 3.9). */
@Entity('app_settings')
export class AppSetting {
  @PrimaryColumn()
  key: string;

  @Column({ type: 'text', nullable: true })
  value: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
