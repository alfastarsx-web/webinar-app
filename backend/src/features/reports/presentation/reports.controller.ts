import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from '../application/reports.service';
import { ReportsExportService } from '../application/reports-export.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../../auth/presentation/roles.guard';
import { UpdateLeadDto } from './dto/lead.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly exporter: ReportsExportService,
  ) {}

  @Get('webinars/:id/report/summary')
  summary(@Param('id') id: string) {
    return this.reports.summary(id);
  }

  @Get('webinars/:id/report/viewers')
  async viewers(@Param('id') id: string, @Query('export') exp: string, @Res() res: Response) {
    if (exp === 'xlsx') {
      const buf = await this.exporter.viewerLogXlsx(id);
      return this.sendXlsx(res, buf, `tomoshabinlar-${id}.xlsx`);
    }
    res.json(await this.reports.viewerLog(id));
  }

  @Get('webinars/:id/report/leads')
  async leads(@Param('id') id: string, @Query('export') exp: string, @Res() res: Response) {
    if (exp === 'xlsx') {
      const buf = await this.exporter.leadsXlsx(id);
      return this.sendXlsx(res, buf, `leadlar-${id}.xlsx`);
    }
    res.json(await this.reports.leads(id));
  }

  @Get('leads')
  async allLeads(@Query('export') exp: string, @Res() res: Response) {
    if (exp === 'xlsx') {
      const buf = await this.exporter.allLeadsXlsx();
      return this.sendXlsx(res, buf, 'lidlar.xlsx');
    }
    res.json(await this.reports.allLeads());
  }

  @Patch('leads/:leadId')
  updateLead(@Param('leadId') leadId: string, @Body() dto: UpdateLeadDto) {
    return this.reports.updateLead(leadId, dto.status, dto.note);
  }

  private sendXlsx(res: Response, buf: Buffer, filename: string) {
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(buf.length),
    });
    res.end(buf);
  }
}
