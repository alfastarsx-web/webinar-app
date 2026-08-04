import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Baraban aylantirilishi = natija (g'olib yoki omadsiz).
 * Yutgan foydalanuvchilar lid sifatida admin panelda ko'rinadi.
 * Har foydalanuvchi bitta vebinarda faqat bir marta aylantiradi.
 */
@Entity('wheel_spins')
@Index(['webinarId', 'userId'], { unique: true })
export class WheelSpin {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'user_name', type: 'varchar', nullable: true })
  userName: string | null;

  // Faqat backend/admin uchun — frontendga qaytarilmaydi.
  @Column({ name: 'user_phone', type: 'varchar', nullable: true })
  userPhone: string | null;

  @Column({ name: 'prize_id', type: 'uuid', nullable: true })
  prizeId: string | null;

  @Column({ name: 'prize_title', type: 'varchar', nullable: true })
  prizeTitle: string | null;

  @Column({ default: false })
  won: boolean;

  // Aylantirish paytidagi ko'rinadigan o'quvchilar soni (audit uchun).
  @Column({ name: 'viewers_at_spin', type: 'int', default: 0 })
  viewersAtSpin: number;

  @CreateDateColumn({ name: 'spun_at', type: 'timestamptz' })
  spunAt: Date;
}
