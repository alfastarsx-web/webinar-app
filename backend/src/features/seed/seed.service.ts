import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AdminUser } from '../admin-users/infrastructure/admin-user.entity';
import { AdminRole } from '../../common/enums';
import { env } from '../../config/env';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Seed');

  constructor(
    @InjectRepository(AdminUser) private readonly admins: Repository<AdminUser>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!env.seed.enabled) return;
    await this.seedAdmin();
  }

  private async seedAdmin(): Promise<void> {
    const email = env.seed.adminEmail.toLowerCase().trim();
    const existing = await this.admins.findOne({ where: { email } });
    if (existing) return;

    const passwordHash = await bcrypt.hash(env.seed.adminPassword, 12);
    await this.admins.save(
      this.admins.create({
        email,
        passwordHash,
        fullName: 'Administrator',
        role: AdminRole.Admin,
        isActive: true,
      }),
    );
    this.logger.log(`Standart admin yaratildi: ${email}`);
  }
}
