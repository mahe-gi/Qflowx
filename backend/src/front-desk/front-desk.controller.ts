import { Controller, Get, Post, Body, Request } from '@nestjs/common';
import { FrontDeskService } from './front-desk.service';
import { QuickAddDto } from './dto/quick-add.dto';

@Controller('front-desk')
export class FrontDeskController {
  constructor(private frontDeskService: FrontDeskService) {}

  @Get()
  getFrontDesk(@Request() req: { clinicId: string }) {
    return this.frontDeskService.getFrontDesk(req.clinicId);
  }

  @Post('queue/next')
  callNext(@Request() req: { clinicId: string }) {
    return this.frontDeskService.callNext(req.clinicId);
  }

  @Post('quick-add')
  quickAdd(
    @Request() req: { clinicId: string; clinicPlan?: string; trialActive?: boolean },
    @Body() dto: QuickAddDto,
  ) {
    return this.frontDeskService.quickAdd(
      req.clinicId,
      dto,
      req.clinicPlan ?? 'free',
      req.trialActive ?? false,
    );
  }
}
