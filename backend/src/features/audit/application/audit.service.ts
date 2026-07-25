import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../infrastructure/audit-log.entity';

/** Audit log — kim nimani qildi (TZ 3.9). */
@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog) private readonly logs: Repository<AuditLog>,
  ) {}

  async record(
    adminUserId: string | null,
    action: string,
    payload?: unknown,
    webinarId?: string | null,
  ): Promise<void> {
    await this.logs.save(
      this.logs.create({ adminUserId, action, payload: payload ?? null, webinarId: webinarId ?? null }),
    );
  }

  async list(limit = 200): Promise<AuditLog[]> {
    return this.logs.find({ order: { createdAt: 'DESC' }, take: Math.min(500, limit) });
  }
}
