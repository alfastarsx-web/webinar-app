import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Index('idx_chat_webinar_created', ['webinarId', 'createdAt'])
@Entity('chat_messages')
export class ChatMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'webinar_id', type: 'uuid' })
  webinarId: string;

  // Moderator xabari uchun null bo'lishi mumkin (admin_users'dan)
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  // Xabar egasining nomi (snapshot — o'chirilgan userda ham ko'rinsin)
  @Column({ name: 'author_name', nullable: true })
  authorName: string | null;

  @Column({ type: 'text' })
  text: string;

  @Column({ name: 'is_moderator', default: false })
  isModerator: boolean;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @Column({ name: 'is_pinned', default: false })
  isPinned: boolean;

  @Column({ name: 'is_announcement', default: false })
  isAnnouncement: boolean;

  @Column({ name: 'reply_to_message_id', type: 'uuid', nullable: true })
  replyToMessageId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  @Column({ name: 'deleted_by', type: 'uuid', nullable: true })
  deletedBy: string | null;
}
