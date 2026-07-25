export type WebinarStatus = 'draft' | 'scheduled' | 'live' | 'ended';
export type ViewMode = 'video' | 'slide' | 'split';
export type ChatMode = 'open' | 'slow' | 'readonly' | 'disabled';
export type VideoControlMode = 'strict' | 'free';
export type CtaType = 'lead' | 'link' | 'deeplink' | 'form';

export interface WebinarState {
  id: string;
  title: string;
  description: string | null;
  speakerName: string | null;
  speakerTitle: string | null;
  speakerPhotoUrl: string | null;
  youtubeVideoId: string | null;
  scheduledAt: string | null;
  status: WebinarStatus;
  viewMode: ViewMode;
  currentSlideIndex: number;
  activeDeckId: string | null;
  chatMode: ChatMode;
  chatSlowSeconds: number;
  videoControlMode: VideoControlMode;
  accessOpen: boolean;
}

export interface ChatMessageDto {
  id: string | null;
  userId: string | null;
  userName: string | null;
  text: string;
  isModerator: boolean;
  isAnnouncement?: boolean;
  isPinned?: boolean;
  replyToMessageId?: string | null;
  system?: boolean;
  createdAt: string;
}

export interface ViewersUpdate {
  real: number;
  extra: number;
  total: number;
  names: string[];
}

export interface CtaButtonDto {
  id: string;
  title: string;
  type: CtaType;
  style: string | null;
  position: string | null;
  formSchema: FormField[] | null;
}

export interface FormField {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'tel';
  required?: boolean;
}

export interface CtaClickResult {
  ok: boolean;
  type: CtaType;
  alreadyClicked?: boolean;
  targetUrl?: string | null;
  deeplinkPath?: string | null;
  message?: string;
}

export type ConnectionStatus = 'connecting' | 'online' | 'reconnecting' | 'demo';
export type ChatRejectReason =
  | 'blocked'
  | 'readonly'
  | 'disabled'
  | 'too_fast'
  | 'duplicate'
  | 'empty'
  | 'hidden';
