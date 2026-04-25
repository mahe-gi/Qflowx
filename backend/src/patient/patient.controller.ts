import { Controller, Get, Post, Patch, Body, Param, Query, Request } from '@nestjs/common';
import { PatientService } from './patient.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';

@Controller('patients')
export class PatientController {
  constructor(private patientService: PatientService) {}

  @Post()
  create(@Request() req: { clinicId: string }, @Body() dto: CreatePatientDto) {
    return this.patientService.create(req.clinicId, dto);
  }

  @Get()
  findAll(
    @Request() req: { clinicId: string },
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.patientService.findAll(
      req.clinicId,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: { clinicId: string }) {
    return this.patientService.findOne(id, req.clinicId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Request() req: { clinicId: string },
    @Body() dto: UpdatePatientDto,
  ) {
    return this.patientService.update(id, req.clinicId, dto);
  }

  @Get(':id/history')
  getHistory(@Param('id') id: string, @Request() req: { clinicId: string }) {
    return this.patientService.getHistory(id, req.clinicId);
  }
}
