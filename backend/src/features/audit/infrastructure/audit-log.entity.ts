import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Audit log — kim nimani o'chirdi, kimni bloklada (TZ 3.9).
 */
@Index('idx_audit_webinar', ['webinarId'])
@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'admin_user_id', type: 'uuid', nullable: true })
  adminUserId: string | null;

  @Column({ name: 'webinar_id', type: 'uuid', nullable: true })
  webinarId: string | null;

  @Column()
  action: string;

  @Column({ type: 'jsonb', nullable: true })
  payload: unknown | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
