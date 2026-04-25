import { Controller, Get, Patch, Body, Request } from '@nestjs/common';
import { ClinicService } from './clinic.service';
import { UpdateClinicDto } from './dto/update-clinic.dto';

@Controller('clinic')
export class ClinicController {
  constructor(private clinicService: ClinicService) {}

  @Get('me')
  getMe(@Request() req: { clinicId: string }) {
    return this.clinicService.findById(req.clinicId);
  }

  @Patch('me')
  updateMe(@Request() req: { clinicId: string }, @Body() dto: UpdateClinicDto) {
    return this.clinicService.update(req.clinicId, dto);
  }

  /** Returns plan + trial status — used by frontend banner */
  @Get('subscription')
  getSubscription(
    @Request() req: { clinicId: string; clinicPlan?: string; trialActive?: boolean; trialEndsAt?: Date },
  ) {
    return {
      plan: req.clinicPlan ?? 'free',
      trialActive: req.trialActive ?? false,
      trialEndsAt: req.trialEndsAt ?? null,
    };
  }
}
