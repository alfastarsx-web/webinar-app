export type WebinarStatus = 'draft' | 'scheduled' | 'live' | 'ended';
export type ViewMode = 'video' | 'slide' | 'split';
export type ChatMode = 'open' | 'slow' | 'readonly' | 'disabled';
export type VideoControlMode = 'strict' | 'free';
export type AdminRole = 'admin' | 'moderator';
export type CtaType = 'lead' | 'link' | 'deeplink' | 'form';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string | null;
  role: AdminRole;
}

export interface Webinar {
  id: string;
  title: string;
  description: string | null;
  speakerName: string | null;
  speakerTitle: string | null;
  youtubeVideoId: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  status: WebinarStatus;
  viewMode: ViewMode;
  currentSlideIndex: number;
  activeDeckId: string | null;
  chatMode: ChatMode;
  chatSlowSeconds: number;
  viewersExtra: number;
  viewersNamesCount: number;
  videoControlMode: VideoControlMode;
  accessOpen: boolean;
  joinAnnounce: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string | null;
  userId: string | null;
  userName: string | null;
  text: string;
  isModerator: boolean;
  isAnnouncement?: boolean;
  isPinned?: boolean;
  system?: boolean;
  createdAt: string;
}

export interface Stats {
  real: number;
  extra: number;
  total: number;
  messages: number;
  ctaClicks: number;
  leads: number;
}

export interface CtaButton {
  id: string;
  title: string;
  type: CtaType;
  isActive: boolean;
  style: string | null;
  position: string | null;
  sortOrder: number;
}

export interface ChatBlock {
  id: string;
  userId: string;
  reason: string | null;
  blockedAt: string;
}
