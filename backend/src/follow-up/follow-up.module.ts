import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FollowUpController } from './follow-up.controller';
import { FollowUpService } from './follow-up.service';
import { FollowUpWorker } from './follow-up.worker';
import { FollowUp } from './follow-up.entity';
import { WhatsAppModule } from '../whatsapp/whatsapp.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([FollowUp]),
    WhatsAppModule,
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get<string>('REDIS_HOST') ?? 'localhost',
          port: config.get<number>('REDIS_PORT') ?? 6379,
          password: config.get<string>('REDIS_PASSWORD') ?? undefined,
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({ name: 'followup-reminders' }),
  ],
  controllers: [FollowUpController],
  providers: [FollowUpService, FollowUpWorker],
  exports: [FollowUpService],
})
export class FollowUpModule {}
