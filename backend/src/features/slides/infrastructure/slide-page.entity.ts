import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Index('idx_slide_pages_deck_page', ['deckId', 'pageNumber'])
@Entity('slide_pages')
export class SlidePage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'deck_id', type: 'uuid' })
  deckId: string;

  @Column({ name: 'page_number' })
  pageNumber: number;

  @Column({ name: 'image_url' })
  imageUrl: string;

  @Column({ nullable: true })
  width: number | null;

  @Column({ nullable: true })
  height: number | null;
}
