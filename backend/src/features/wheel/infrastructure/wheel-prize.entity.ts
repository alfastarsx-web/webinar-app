import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Omad barabani sovrini (bir vebinarga tegishli).
 * `minViewers` — MAXFIY ichki siyosat: shu sovrin real "tushishi mumkin" bo'lishi
 * uchun vebinardagi ko'rinadigan o'quvchilar soni shu qiymatga yetishi kerak.
 * Yetmasa — sovrin barabanda ko'rinadi, lekin hech qachon tanlanmaydi.
 */
@Entity('wheel_prizes')
export class WheelPrize {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column()
  title: string;

  // Maxfiy shart: shu sovrin ochilishi uchun kerakli minimal o'quvchi soni.
  @Column({ name: 'min_viewers', type: 'int', default: 0 })
  minViewers: number;

  // Mos sovrinlar orasidagi nisbiy ehtimol (katta = ko'proq chiqadi).
  @Column({ type: 'int', default: 1 })
  weight: number;

  // Baraban sektori rangi (bo'sh bo'lsa frontend avtomatik beradi).
  @Column({ type: 'varchar', nullable: true })
  color: string | null;

  // Umumiy nechta marta yutilishi mumkin (null = cheksiz).
  @Column({ name: 'quantity_limit', type: 'int', nullable: true })
  quantityLimit: number | null;

  @Column({ name: 'won_count', type: 'int', default: 0 })
  wonCount: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
