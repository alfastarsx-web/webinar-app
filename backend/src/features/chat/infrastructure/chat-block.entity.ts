import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Index('idx_blocks_webinar_user_active', ['webinarId', 'userId', 'isActive'])
@Entity('chat_blocks')
export class ChatBlock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'blocked_by', type: 'uuid', nullable: true })
  blockedBy: string | null;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ name: 'blocked_at', type: 'timestamptz' })
  blockedAt: Date;

  @Column({ name: 'unblocked_at', type: 'timestamptz', nullable: true })
  unblockedAt: Date | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
