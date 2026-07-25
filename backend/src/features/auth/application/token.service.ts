import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'crypto';
import { env } from '../../../config/env';
import { AdminRole } from '../../../common/enums';

export interface AdminAccessPayload {
  sub: string;
  email: string;
  role: AdminRole;
  type: 'access';
}

export interface ViewerSessionPayload {
  sub: string; // webinar_users.id
  externalUserId: string;
  name: string;
  webinarId: string;
  type: 'viewer';
}

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  signAdminAccess(payload: Omit<AdminAccessPayload, 'type'>): string {
    return this.jwt.sign(
      { ...payload, type: 'access' },
      { secret: env.jwt.accessSecret, expiresIn: env.jwt.accessTtl },
    );
  }

  /** Refresh token — tasodifiy string; DB'da faqat xeshi saqlanadi. */
  createRefreshToken(): { token: string; hash: string; expiresAt: Date } {
    const token = `${randomUUID()}.${randomUUID()}`;
    return {
      token,
      hash: this.hash(token),
      expiresAt: new Date(Date.now() + env.jwt.refreshTtl * 1000),
    };
  }

  hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  verifyAdminAccess(token: string): AdminAccessPayload {
    return this.jwt.verify(token, { secret: env.jwt.accessSecret });
  }

  signViewerSession(payload: Omit<ViewerSessionPayload, 'type'>): string {
    return this.jwt.sign(
      { ...payload, type: 'viewer' },
      { secret: env.viewerTokenSecret, expiresIn: '12h' },
    );
  }

  verifyViewerSession(token: string): ViewerSessionPayload {
    return this.jwt.verify(token, { secret: env.viewerTokenSecret });
  }

  /**
   * Mobil ilova bergan kirish tokeni (TZ 4.6 Variant A) — VIEWER_TOKEN_SECRET bilan imzolangan.
   * Payload: { sub, name, phone, webinar_id, jti, iat, exp }.
   */
  verifyMobileEntryToken(token: string): {
    sub: string;
    name: string;
    phone?: string;
    webinar_id: string;
    jti?: string;
  } {
    return this.jwt.verify(token, { secret: env.viewerTokenSecret });
  }
}
