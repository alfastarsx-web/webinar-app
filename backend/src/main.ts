import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { ServerOptions } from 'socket.io';
import Redis from 'ioredis';
import { join } from 'path';
import { existsSync } from 'fs';
import type { Request, Response } from 'express';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpErrorFilter } from './http-error.filter';
import { env } from './config/env';

/**
 * Socket.IO adapter Redis pub/sub bilan — WebSocket'ni bir nechta
 * instansiyaga gorizontal masshtablash uchun (TZ 4.2 majburiy shart).
 */
class RedisIoAdapter extends IoAdapter {
  private adapterConstructor: ReturnType<typeof createAdapter>;

  async connect(): Promise<void> {
    const pubClient = new Redis({ host: env.redis.host, port: env.redis.port });
    const subClient = pubClient.duplicate();
    this.adapterConstructor = createAdapter(pubClient, subClient);
  }

  createIOServer(port: number, options?: ServerOptions): any {
    const server = super.createIOServer(port, {
      ...options,
      cors: { origin: env.corsOrigins.length ? env.corsOrigins : true, credentials: true },
    });
    if (this.adapterConstructor) server.adapter(this.adapterConstructor);
    return server;
  }
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['log', 'error', 'warn'],
  });

  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: env.corsOrigins.length ? env.corsOrigins : true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  app.useGlobalFilters(new HttpErrorFilter());

  // OpenAPI/Swagger hujjati (TZ 7: barcha endpointlar hujjatlangan) → /api/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Vebinar platformasi API')
    .setDescription('Jonli vebinar platformasi REST API (TZ Vebinar_TZ_v1.0)')
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer' }, 'admin')
    .addApiKey({ type: 'apiKey', name: 'x-viewer-token', in: 'header' }, 'viewer')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'Vebinar API',
    swaggerOptions: { persistAuthorization: true },
  });

  // Lokal fayl xotirasi (slayd rasmlari, spiker rasmlari) uchun statik xizmat
  if (env.storage.driver === 'local') {
    app.useStaticAssets(join(process.cwd(), env.storage.localDir), { prefix: '/static/' });
  }

  // Frontend'larni bitta servisdan berish (office.myteacher.uz CRM uslubi):
  //   /        -> viewer (mobil WebView SPA)
  //   /admin   -> admin panel SPA
  // Deploy build'lari backend/public/ ga joylanadi (public/ + public/admin/).
  const publicDir = join(process.cwd(), 'public');
  if (existsSync(publicDir)) {
    app.useStaticAssets(publicDir, { index: false });
    const viewerIndex = join(publicDir, 'index.html');
    const adminIndex = join(publicDir, 'admin', 'index.html');
    // SPA fallback — API/static/socket.io'dan tashqari GET so'rovlar index.html'ga
    const http = app.getHttpAdapter().getInstance();
    http.get(/^\/(?!api\/|static\/|socket\.io\/).*/, (req: Request, res: Response) => {
      const file = req.path === '/admin' || req.path.startsWith('/admin/') ? adminIndex : viewerIndex;
      if (existsSync(file)) return res.sendFile(file);
      return res.status(404).send('Not found');
    });
    Logger.log('Frontend xizmati yoqildi: / (viewer), /admin (admin)', 'Bootstrap');
  }

  const redisAdapter = new RedisIoAdapter(app);
  try {
    await redisAdapter.connect();
    app.useWebSocketAdapter(redisAdapter);
    Logger.log('Redis WebSocket adapter ulandi', 'Bootstrap');
  } catch (e) {
    Logger.warn(
      `Redis'ga ulanib bo'lmadi — WebSocket bitta instansiyada ishlaydi: ${(e as Error).message}`,
      'Bootstrap',
    );
  }

  await app.listen(env.port);
  Logger.log(`Vebinar backend ishga tushdi: http://localhost:${env.port}/api/v1`, 'Bootstrap');
}

bootstrap();
