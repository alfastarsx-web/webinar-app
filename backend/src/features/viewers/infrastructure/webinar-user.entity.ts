import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DeviceType } from '../../../common/enums';

/**
 * Vebinar tomoshabini — mobil ilova foydalanuvchisi.
 * Telefon raqami faqat backendda saqlanadi, frontendga hech qachon qaytarilmaydi (TZ 2.4.2 / 4.6).
 */
@Entity('webinar_users')
export class WebinarUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Mobil ilova bazasidagi ID (TZ 4.4)
  @Index({ unique: true })
  @Column({ name: 'external_user_id' })
  externalUserId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  phone: string | null;

  @Column({ name: 'device_type', type: 'varchar', default: DeviceType.Unknown })
  deviceType: DeviceType;

  @Column({ name: 'app_version', nullable: true })
  appVersion: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
