import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Request,
  Res,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { PrescriptionService } from './prescription.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';

@Controller('prescriptions')
export class PrescriptionController {
  constructor(private prescriptionService: PrescriptionService) {}

  @Post()
  create(
    @Request() req: { clinicId: string; user: { userId: string } },
    @Body() dto: CreatePrescriptionDto,
  ) {
    return this.prescriptionService.create(req.clinicId, req.user.userId, dto);
  }

  @Get(':id/pdf')
  async getPdf(
    @Param('id') id: string,
    @Request() req: { clinicId: string },
    @Res() res: Response,
  ) {
    const pdfBuffer = await this.prescriptionService.generatePdf(id, req.clinicId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="prescription-${id}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.status(HttpStatus.OK).send(pdfBuffer);
  }
}
