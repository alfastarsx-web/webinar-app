import { Injectable, Logger } from '@nestjs/common';
import { SETTING_KEYS, SettingsService } from './settings.service';

/**
 * Yangi lead'ni tashqi CRM'ga webhook orqali yuboradi (TZ 3.8.5).
 * URL admin paneldan kiritiladi (app_settings). Yuborish "fire-and-forget" —
 * efir oqimini bloklamaydi.
 */
@Injectable()
export class WebhookService {
  private readonly logger = new Logger('Webhook');

  constructor(private readonly settings: SettingsService) {}

  async fireLead(payload: Record<string, unknown>): Promise<void> {
    const url = await this.settings.get(SETTING_KEYS.webhookUrl);
    if (!url) return;
    // Bloklamaslik uchun kutmaymiz
    void this.post(url, payload);
  }

  private async post(url: string, payload: Record<string, unknown>): Promise<void> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'lead.created', data: payload }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) this.logger.warn(`Webhook ${url} → ${res.status}`);
    } catch (e) {
      this.logger.warn(`Webhook xatosi: ${(e as Error).message}`);
    }
  }
}
