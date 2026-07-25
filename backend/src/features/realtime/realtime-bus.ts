import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

/**
 * WebSocket broadcast markazi. Gateway o'z Server'ini bu yerga o'rnatadi;
 * feature servislari (chat, cta, viewers) va REST controllerlar shu orqali
 * xona'larga hodisa yuboradi. Bu gateway ↔ feature modullar orasidagi
 * aylanma bog'liqlikni oldini oladi.
 */
@Injectable()
export class RealtimeBus {
  private readonly logger = new Logger('RealtimeBus');
  private server: Server | null = null;

  setServer(server: Server): void {
    this.server = server;
  }

  private room(webinarId: string): string {
    return `webinar:${webinarId}`;
  }

  private adminRoom(webinarId: string): string {
    return `webinar:${webinarId}:admins`;
  }

  /** Barcha ishtirokchilarga (viewer + admin). */
  toWebinar(webinarId: string, event: string, payload: unknown): void {
    if (!this.server) return;
    this.server.to(this.room(webinarId)).emit(event, payload);
  }

  /** Faqat adminlarga (admin:stats, admin:user_joined). */
  toAdmins(webinarId: string, event: string, payload: unknown): void {
    if (!this.server) return;
    this.server.to(this.adminRoom(webinarId)).emit(event, payload);
  }

  /** Bitta foydalanuvchining shaxsiy xonasiga (user:blocked). */
  toUser(webinarId: string, userId: string, event: string, payload: unknown): void {
    if (!this.server) return;
    this.server.to(`webinar:${webinarId}:user:${userId}`).emit(event, payload);
  }
}
