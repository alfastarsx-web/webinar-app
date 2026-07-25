import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { env } from '../config/env';
import { ENTITIES } from './entities';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: env.db.host,
      port: env.db.port,
      username: env.db.user,
      password: env.db.pass,
      database: env.db.name,
      entities: ENTITIES,
      synchronize: env.db.sync,
      autoLoadEntities: true,
    }),
  ],
})
export class DatabaseModule {}
