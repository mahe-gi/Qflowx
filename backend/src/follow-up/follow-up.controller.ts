import { Controller, Get, Patch, Param, Query, Request } from '@nestjs/common';
import { FollowUpService } from './follow-up.service';

@Controller('followups')
export class FollowUpController {
  constructor(private followUpService: FollowUpService) {}

  @Get()
  findAll(
    @Request() req: { clinicId: string },
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.followUpService.findAll(req.clinicId, { status, from, to });
  }

  @Patch(':id/complete')
  complete(@Param('id') id: string, @Request() req: { clinicId: string }) {
    return this.followUpService.complete(id, req.clinicId);
  }

  @Get('upcoming')
  getUpcoming(@Request() req: { clinicId: string }) {
    return this.followUpService.getUpcoming(req.clinicId);
  }
}
