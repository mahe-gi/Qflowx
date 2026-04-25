import { Controller, Post, Get, Body, Request } from '@nestjs/common';
import { QueueService } from './queue.service';
import { AssignTokenDto } from './dto/assign-token.dto';

@Controller('queue')
export class QueueController {
  constructor(private queueService: QueueService) {}

  @Post('tokens')
  assignToken(@Request() req: { clinicId: string }, @Body() dto: AssignTokenDto) {
    return this.queueService.assignToken(req.clinicId, dto);
  }

  @Get('status')
  getStatus(@Request() req: { clinicId: string }) {
    return this.queueService.getStatus(req.clinicId);
  }

  @Post('next')
  callNext(@Request() req: { clinicId: string }) {
    return this.queueService.callNext(req.clinicId);
  }

  // Today's queue list — ordered by token number, shows waiting + called
  @Get('today')
  getTodayQueue(@Request() req: { clinicId: string }) {
    return this.queueService.getTodayQueue(req.clinicId);
  }

  // Most recently called token — used by doctor's "Now Serving" banner
  @Get('current')
  getCurrentPatient(@Request() req: { clinicId: string }) {
    return this.queueService.getCurrentPatient(req.clinicId);
  }
}
