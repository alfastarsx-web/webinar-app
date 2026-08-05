import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AdminUser } from '../../admin-users/infrastructure/admin-user.entity';
import { RefreshToken } from '../infrastructure/refresh-token.entity';
import { WebinarUser } from '../../viewers/infrastructure/webinar-user.entity';
import { Webinar } from '../../webinars/infrastructure/webinar.entity';
import { DeviceType, WebinarStatus } from '../../../common/enums';
import { TokenService } from './token.service';

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(AdminUser) private readonly admins: Repository<AdminUser>,
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
    @InjectRepository(WebinarUser) private readonly viewers: Repository<WebinarUser>,
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly tokens: TokenService,
  ) {}

  // ---- Admin panel ----

  async adminLogin(email: string, password: string) {
    const admin = await this.admins.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Email yoki parol noto’g’ri');
    }

    if (admin.lockedUntil && admin.lockedUntil > new Date()) {
      throw new ForbiddenException(
        'Akkaunt vaqtincha bloklangan. Biroz kutib qayta urinib ko’ring',
      );
    }

    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) {
      admin.failedLoginCount += 1;
      if (admin.failedLoginCount >= MAX_FAILED) {
        admin.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60_000);
        admin.failedLoginCount = 0;
      }
      await this.admins.save(admin);
      throw new UnauthorizedException('Email yoki parol noto’g’ri');
    }

    admin.failedLoginCount = 0;
    admin.lockedUntil = null;
    admin.lastLoginAt = new Date();
    await this.admins.save(admin);

    return this.issueAdminTokens(admin);
  }

  async adminRefresh(refreshToken: string) {
    if (!refreshToken) throw new UnauthorizedException('Refresh token yo’q');
    const hash = this.tokens.hash(refreshToken);
    const stored = await this.refreshTokens.findOne({ where: { tokenHash: hash } });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Sessiya muddati o’tgan, qayta kiring');
    }

    const admin = await this.admins.findOne({ where: { id: stored.adminUserId } });
    if (!admin || !admin.isActive) throw new UnauthorizedException('Akkaunt faol emas');

    // Rotatsiya: eski refresh tokenni bekor qilamiz, yangisini beramiz
    stored.revokedAt = new Date();
    await this.refreshTokens.save(stored);

    return this.issueAdminTokens(admin);
  }

  async adminLogout(refreshToken: string): Promise<void> {
    if (!refreshToken) return;
    const hash = this.tokens.hash(refreshToken);
    await this.refreshTokens.update({ tokenHash: hash }, { revokedAt: new Date() });
  }

  private async issueAdminTokens(admin: AdminUser) {
    const accessToken = this.tokens.signAdminAccess({
      sub: admin.id,
      email: admin.email,
      role: admin.role,
    });
    const refresh = this.tokens.createRefreshToken();
    await this.refreshTokens.save(
      this.refreshTokens.create({
        adminUserId: admin.id,
        tokenHash: refresh.hash,
        expiresAt: refresh.expiresAt,
      }),
    );
    return {
      accessToken,
      refreshToken: refresh.token,
      user: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: admin.role,
      },
    };
  }

  // ---- Viewer (mobil ilova ↔ WebView, TZ 4.6 Variant A) ----

  /**
   * Mobil ilova bergan qisqa muddatli kirish tokenini sessiya tokeniga almashtiradi.
   * webinar_users jadvalida foydalanuvchini yaratadi/yangilaydi.
   */
  async exchangeViewerToken(entryToken: string, deviceType?: string, appVersion?: string) {
    let claims;
    try {
      claims = this.tokens.verifyMobileEntryToken(entryToken);
    } catch {
      throw new UnauthorizedException('Kirish tokeni yaroqsiz yoki muddati o’tgan');
    }

    if (!claims.sub || !claims.webinar_id) {
      throw new BadRequestException('Kirish tokeni to’liq emas');
    }

    const webinar = await this.webinars.findOne({ where: { id: claims.webinar_id } });
    if (!webinar) throw new BadRequestException('Vebinar topilmadi');
    if (webinar.status === WebinarStatus.Ended) {
      throw new ForbiddenException('Bu vebinar yakunlangan');
    }
    if (!webinar.accessOpen) {
      throw new ForbiddenException('Vebinarga kirish vaqtincha yopiq');
    }

    let viewer = await this.viewers.findOne({ where: { externalUserId: claims.sub } });
    const device = this.parseDevice(deviceType);
    if (!viewer) {
      viewer = this.viewers.create({
        externalUserId: claims.sub,
        name: claims.name ?? 'Mehmon',
        phone: claims.phone ?? null,
        deviceType: device,
        appVersion: appVersion ?? null,
      });
    } else {
      viewer.name = claims.name ?? viewer.name;
      if (claims.phone) viewer.phone = claims.phone;
      viewer.deviceType = device;
      if (appVersion) viewer.appVersion = appVersion;
    }
    viewer = await this.viewers.save(viewer);

    const sessionToken = this.tokens.signViewerSession({
      sub: viewer.id,
      externalUserId: viewer.externalUserId,
      name: viewer.name,
      webinarId: webinar.id,
    });

    // Telefon raqami hech qachon frontendga qaytarilmaydi (TZ 4.6)
    return {
      sessionToken,
      webinarId: webinar.id,
      viewer: { id: viewer.id, name: viewer.name },
    };
  }

  /**
   * Mehmon/query sessiyasi — tokensiz ko'rish uchun (ilova iframe'idan
   * `?w=<id>&name=<ism>&userId=<id>` bilan). Ism va userId querydan keladi.
   * userId berilmasa — anonim mehmon (ism "Mehmon"), id brauzerda saqlanadi.
   */
  async guestSession(
    webinarId: string,
    userId?: string,
    name?: string,
    deviceType?: string,
    phone?: string,
  ) {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new BadRequestException('Vebinar topilmadi');
    if (webinar.status === WebinarStatus.Ended) throw new ForbiddenException('Bu vebinar yakunlangan');
    if (!webinar.accessOpen) throw new ForbiddenException('Vebinarga kirish vaqtincha yopiq');

    // userId bo'lsa — ilova foydalanuvchisi (barqaror kimlik); bo'lmasa — anonim mehmon
    const external = userId ? String(userId) : 'guest-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    let viewer = await this.viewers.findOne({ where: { externalUserId: external } });
    const device = this.parseDevice(deviceType);
    const cleanPhone = phone ? String(phone).trim().slice(0, 32) : null;
    if (!viewer) {
      viewer = this.viewers.create({ externalUserId: external, name: name || 'Mehmon', phone: cleanPhone, deviceType: device });
    } else {
      if (name) viewer.name = name;
      // Telefon faqat berilgan bo'lsa yangilanadi (mavjudini o'chirib yubormaymiz).
      if (cleanPhone) viewer.phone = cleanPhone;
      viewer.deviceType = device;
    }
    viewer = await this.viewers.save(viewer);

    const sessionToken = this.tokens.signViewerSession({
      sub: viewer.id,
      externalUserId: viewer.externalUserId,
      name: viewer.name,
      webinarId: webinar.id,
    });
    return { sessionToken, webinarId: webinar.id, viewer: { id: viewer.id, name: viewer.name }, userId: external };
  }

  private parseDevice(v?: string): DeviceType {
    const s = (v ?? '').toLowerCase();
    if (s.includes('ios')) return DeviceType.Ios;
    if (s.includes('android')) return DeviceType.Android;
    return DeviceType.Unknown;
  }

  /** Muddati o’tgan/bekor qilingan refresh tokenlarni tozalash (rejalashtirilgan ish uchun). */
  async purgeExpiredRefreshTokens(): Promise<void> {
    await this.refreshTokens.delete({ expiresAt: LessThan(new Date()) });
  }
}
