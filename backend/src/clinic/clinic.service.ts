import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clinic } from './clinic.entity';
import { UpdateClinicDto } from './dto/update-clinic.dto';

@Injectable()
export class ClinicService {
  constructor(
    @InjectRepository(Clinic) private clinicRepo: Repository<Clinic>,
  ) {}

  async findById(id: string): Promise<Clinic> {
    const clinic = await this.clinicRepo.findOne({ where: { id } });
    if (!clinic) throw new NotFoundException('Clinic not found');
    return clinic;
  }

  async update(id: string, dto: UpdateClinicDto): Promise<Clinic> {
    const clinic = await this.findById(id);
    if (dto.name !== undefined) clinic.name = dto.name;
    if (dto.address !== undefined) clinic.address = dto.address;
    if (dto.phone !== undefined) clinic.phone = dto.phone;
    if (dto.logoUrl !== undefined) clinic.logoUrl = dto.logoUrl;
    if (dto.workingHours !== undefined) clinic.workingHours = dto.workingHours;
    return this.clinicRepo.save(clinic);
  }

  async generateUniqueSlug(name: string): Promise<string> {
    const baseSlug = name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    let slug = baseSlug;
    let suffix = 2;
    while (await this.clinicRepo.findOne({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }
    return slug;
  }
}
