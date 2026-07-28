import { Injectable } from '@nestjs/common';
import { Workbook } from 'exceljs';
import { LeadStatus } from '../../../common/enums';
import { AllLeadRow, LeadRow, ReportsService, ViewerLogRow } from './reports.service';

const LEAD_STATUS_UZ: Record<LeadStatus, string> = {
  [LeadStatus.New]: 'Yangi',
  [LeadStatus.Called]: 'Qo‘ng‘iroq qilindi',
  [LeadStatus.Won]: 'Sotildi',
  [LeadStatus.Lost]: 'Rad etdi',
};

function fmtDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

@Injectable()
export class ReportsExportService {
  constructor(private readonly reports: ReportsService) {}

  async viewerLogXlsx(webinarId: string): Promise<Buffer> {
    const rows = await this.reports.viewerLog(webinarId);
    const wb = new Workbook();
    const ws = wb.addWorksheet('Tomoshabinlar');
    ws.columns = [
      { header: 'Ism', key: 'name', width: 22 },
      { header: 'Telefon', key: 'phone', width: 16 },
      { header: 'Kirgan vaqti', key: 'joinedAt', width: 20 },
      { header: 'Chiqqan vaqti', key: 'leftAt', width: 20 },
      { header: 'Jami ko‘rgan (daq)', key: 'minutes', width: 16 },
      { header: 'Sessiyalar', key: 'sessions', width: 12 },
      { header: 'Xabarlar', key: 'messages', width: 10 },
      { header: 'CTA bosgan', key: 'cta', width: 12 },
      { header: 'Qurilma', key: 'device', width: 10 },
    ];
    rows.forEach((r: ViewerLogRow) =>
      ws.addRow({
        name: r.name,
        phone: r.phone ?? '',
        joinedAt: r.joinedAt ? new Date(r.joinedAt).toLocaleString('uz-UZ') : '',
        leftAt: r.leftAt ? new Date(r.leftAt).toLocaleString('uz-UZ') : '',
        minutes: Math.round(r.totalSeconds / 60),
        sessions: r.sessions,
        messages: r.messages,
        cta: r.ctaClicked ? 'Ha' : 'Yo‘q',
        device: r.device,
      }),
    );
    ws.getRow(1).font = { bold: true };
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  async leadsXlsx(webinarId: string): Promise<Buffer> {
    const rows = await this.reports.leads(webinarId);
    const wb = new Workbook();
    const ws = wb.addWorksheet('Leadlar');
    ws.columns = [
      { header: 'Ism', key: 'name', width: 22 },
      { header: 'Telefon', key: 'phone', width: 16 },
      { header: 'CTA', key: 'cta', width: 28 },
      { header: 'Bosilgan vaqt', key: 'clickedAt', width: 20 },
      { header: 'Efirdan (daq)', key: 'sinceJoin', width: 14 },
      { header: 'Slayd', key: 'slide', width: 8 },
      { header: 'Holati', key: 'status', width: 18 },
      { header: 'Izoh', key: 'note', width: 30 },
    ];
    rows.forEach((r: LeadRow) =>
      ws.addRow({
        name: r.name ?? '',
        phone: r.phone ?? '',
        cta: r.ctaTitle,
        clickedAt: new Date(r.clickedAt).toLocaleString('uz-UZ'),
        sinceJoin: r.secondsSinceJoin != null ? fmtDuration(r.secondsSinceJoin) : '',
        slide: r.slideIndex != null ? r.slideIndex + 1 : '',
        status: LEAD_STATUS_UZ[r.status] ?? r.status,
        note: r.note ?? '',
      }),
    );
    ws.getRow(1).font = { bold: true };
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  async allLeadsXlsx(): Promise<Buffer> {
    const rows = await this.reports.allLeads();
    const wb = new Workbook();
    const ws = wb.addWorksheet('Lidlar');
    ws.columns = [
      { header: 'Ism', key: 'name', width: 22 },
      { header: 'Telefon', key: 'phone', width: 16 },
      { header: 'Vebinar', key: 'webinar', width: 28 },
      { header: 'CTA', key: 'cta', width: 24 },
      { header: 'Bosilgan vaqt', key: 'clickedAt', width: 20 },
      { header: 'Efirdan (daq)', key: 'sinceJoin', width: 14 },
      { header: 'Holati', key: 'status', width: 18 },
      { header: 'Izoh', key: 'note', width: 30 },
    ];
    rows.forEach((r: AllLeadRow) =>
      ws.addRow({
        name: r.name ?? '',
        phone: r.phone ?? '',
        webinar: r.webinarTitle,
        cta: r.ctaTitle,
        clickedAt: new Date(r.clickedAt).toLocaleString('uz-UZ'),
        sinceJoin: r.secondsSinceJoin != null ? fmtDuration(r.secondsSinceJoin) : '',
        status: LEAD_STATUS_UZ[r.status] ?? r.status,
        note: r.note ?? '',
      }),
    );
    ws.getRow(1).font = { bold: true };
    return Buffer.from(await wb.xlsx.writeBuffer());
  }
}
