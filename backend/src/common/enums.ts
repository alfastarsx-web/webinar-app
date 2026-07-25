export enum WebinarStatus {
  Draft = 'draft',
  Scheduled = 'scheduled',
  Live = 'live',
  Ended = 'ended',
}

export enum ViewMode {
  Video = 'video',
  Slide = 'slide',
  Split = 'split',
}

export enum ChatMode {
  Open = 'open',
  Slow = 'slow',
  Readonly = 'readonly',
  Disabled = 'disabled',
}

export enum VideoControlMode {
  Strict = 'strict',
  Free = 'free',
}

export enum AdminRole {
  Admin = 'admin',
  Moderator = 'moderator',
}

export enum DeckStatus {
  Pending = 'pending',
  Processing = 'processing',
  Ready = 'ready',
  Failed = 'failed',
}

export enum CtaType {
  Lead = 'lead',
  Link = 'link',
  Deeplink = 'deeplink',
  Form = 'form',
}

export enum LeadStatus {
  New = 'new',
  Called = 'called',
  Won = 'won',
  Lost = 'lost',
}

export enum DeviceType {
  Ios = 'ios',
  Android = 'android',
  Unknown = 'unknown',
}
