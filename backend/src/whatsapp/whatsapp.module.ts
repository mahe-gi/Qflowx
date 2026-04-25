import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WhatsAppService } from './whatsapp.service';
import { WhatsAppLog } from './whatsapp-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WhatsAppLog])],
  providers: [WhatsAppService],
  exports: [WhatsAppService],
})
export class WhatsAppModule {}
