import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Efir boshlanishidan oldin "Qatnashasizmi?" javobi.
 * attending=true bo'lsa foydalanuvchi admin "qatnashmoqchilar" ro'yxatiga tushadi
 * (telefon orqali eslatish uchun). Telefon faqat backendda saqlanadi.
 */
@Entity('webinar_rsvps')
@Index(['webinarId', 'userId'], { unique: true })
export class WebinarRsvp {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', nullable: true })
  name: string | null;

  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @Column()
  attending: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
