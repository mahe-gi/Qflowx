import { Controller, Get, Post, Patch, Body, Param, Query, Request } from '@nestjs/common';
import { AppointmentService } from './appointment.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentStatusDto } from './dto/update-appointment-status.dto';

@Controller('appointments')
export class AppointmentController {
  constructor(private appointmentService: AppointmentService) {}

  @Post()
  create(@Request() req: { clinicId: string }, @Body() dto: CreateAppointmentDto) {
    return this.appointmentService.create(req.clinicId, dto);
  }

  @Get()
  findAll(
    @Request() req: { clinicId: string },
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('status') status?: string,
    @Query('doctorId') doctorId?: string,
  ) {
    return this.appointmentService.findAll(req.clinicId, { from, to, status, doctorId });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: { clinicId: string }) {
    return this.appointmentService.findOne(id, req.clinicId);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Request() req: { clinicId: string },
    @Body() dto: UpdateAppointmentStatusDto,
  ) {
    return this.appointmentService.updateStatus(id, req.clinicId, dto);
  }
}
