import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AdminUser } from '../infrastructure/admin-user.entity';
import { AdminRole } from '../../../common/enums';
import { AuditService } from '../../audit/application/audit.service';

interface CreateInput {
  email: string;
  password: string;
  fullName?: string;
  role: AdminRole;
}

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(AdminUser) private readonly admins: Repository<AdminUser>,
    private readonly audit: AuditService,
  ) {}

  async list() {
    const rows = await this.admins.find({ order: { createdAt: 'DESC' } });
    return rows.map((a) => this.toDto(a));
  }

  async create(input: CreateInput, actorId: string) {
    const email = input.email.toLowerCase().trim();
    if (!input.password || input.password.length < 6) {
      throw new BadRequestException('Parol kamida 6 belgidan iborat bo‘lishi kerak');
    }
    const existing = await this.admins.findOne({ where: { email } });
    if (existing) throw new ConflictException('Bu email allaqachon mavjud');

    const admin = await this.admins.save(
      this.admins.create({
        email,
        passwordHash: await bcrypt.hash(input.password, 12),
        fullName: input.fullName ?? null,
        role: input.role,
        isActive: true,
      }),
    );
    await this.audit.record(actorId, 'admin_user.create', { email, role: input.role });
    return this.toDto(admin);
  }

  async update(
    id: string,
    data: { fullName?: string; role?: AdminRole; isActive?: boolean; password?: string },
    actorId: string,
  ) {
    const admin = await this.admins.findOne({ where: { id } });
    if (!admin) throw new NotFoundException('Foydalanuvchi topilmadi');

    if (data.fullName !== undefined) admin.fullName = data.fullName;
    if (data.role !== undefined) admin.role = data.role;
    if (data.isActive !== undefined) admin.isActive = data.isActive;
    if (data.password) {
      if (data.password.length < 6) throw new BadRequestException('Parol juda qisqa');
      admin.passwordHash = await bcrypt.hash(data.password, 12);
    }
    await this.admins.save(admin);
    await this.audit.record(actorId, 'admin_user.update', { id, changes: Object.keys(data) });
    return this.toDto(admin);
  }

  async remove(id: string, actorId: string) {
    if (id === actorId) throw new BadRequestException('O‘zingizni o‘chira olmaysiz');
    const admin = await this.admins.findOne({ where: { id } });
    if (!admin) throw new NotFoundException('Foydalanuvchi topilmadi');
    await this.admins.remove(admin);
    await this.audit.record(actorId, 'admin_user.delete', { email: admin.email });
  }

  private toDto(a: AdminUser) {
    return {
      id: a.id,
      email: a.email,
      fullName: a.fullName,
      role: a.role,
      isActive: a.isActive,
      lastLoginAt: a.lastLoginAt,
      createdAt: a.createdAt,
    };
  }
}
