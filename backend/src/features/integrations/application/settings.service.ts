import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppSetting } from '../infrastructure/app-setting.entity';

export const SETTING_KEYS = {
  webhookUrl: 'lead_webhook_url',
} as const;

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(AppSetting) private readonly settings: Repository<AppSetting>,
  ) {}

  async get(key: string): Promise<string | null> {
    const row = await this.settings.findOne({ where: { key } });
    return row?.value ?? null;
  }

  async set(key: string, value: string | null): Promise<void> {
    await this.settings.save(this.settings.create({ key, value }));
  }

  async all(): Promise<Record<string, string | null>> {
    const rows = await this.settings.find();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
}
