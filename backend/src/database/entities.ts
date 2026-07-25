import { AdminUser } from '../features/admin-users/infrastructure/admin-user.entity';
import { RefreshToken } from '../features/auth/infrastructure/refresh-token.entity';
import { Webinar } from '../features/webinars/infrastructure/webinar.entity';
import { WebinarUser } from '../features/viewers/infrastructure/webinar-user.entity';
import { WebinarSession } from '../features/sessions/infrastructure/webinar-session.entity';
import { ChatMessage } from '../features/chat/infrastructure/chat-message.entity';
import { ChatBlock } from '../features/chat/infrastructure/chat-block.entity';
import { SlideDeck } from '../features/slides/infrastructure/slide-deck.entity';
import { SlidePage } from '../features/slides/infrastructure/slide-page.entity';
import { CtaButton } from '../features/cta/infrastructure/cta-button.entity';
import { CtaClick } from '../features/cta/infrastructure/cta-click.entity';
import { AuditLog } from '../features/audit/infrastructure/audit-log.entity';
import { BannedWord } from '../features/moderation/infrastructure/banned-word.entity';
import { AppSetting } from '../features/integrations/infrastructure/app-setting.entity';

export const ENTITIES = [
  AdminUser,
  RefreshToken,
  Webinar,
  WebinarUser,
  WebinarSession,
  ChatMessage,
  ChatBlock,
  SlideDeck,
  SlidePage,
  CtaButton,
  CtaClick,
  AuditLog,
  BannedWord,
  AppSetting,
];
