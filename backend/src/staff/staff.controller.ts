import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Request,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';

@Controller('staff')
export class StaffController {
  constructor(private staffService: StaffService) {}

  @Post()
  create(
    @Request() req: { clinicId: string; user: { userId: string; role: string } },
    @Body() dto: CreateStaffDto,
  ) {
    if (req.user.role !== 'owner') throw new ForbiddenException('Only owners can add staff');
    return this.staffService.create(req.clinicId, dto);
  }

  @Get()
  findAll(@Request() req: { clinicId: string; user: { role: string } }) {
    if (req.user.role !== 'owner') throw new ForbiddenException('Only owners can view staff');
    return this.staffService.findAll(req.clinicId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id') id: string,
    @Request() req: { clinicId: string; user: { userId: string; role: string } },
  ) {
    if (req.user.role !== 'owner') throw new ForbiddenException('Only owners can remove staff');
    return this.staffService.remove(id, req.clinicId, req.user.userId);
  }
}
