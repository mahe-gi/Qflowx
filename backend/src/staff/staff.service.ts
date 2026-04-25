import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../user/user.entity';
import { CreateStaffDto } from './dto/create-staff.dto';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  async create(clinicId: string, dto: CreateStaffDto): Promise<Omit<User, 'passwordHash'>> {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      clinicId,
      email: dto.email,
      name: dto.name,
      passwordHash,
      role: 'staff',
    });
    const saved = await this.userRepo.save(user);
    // Never return the password hash
    const { passwordHash: _, ...result } = saved;
    return result;
  }

  async findAll(clinicId: string): Promise<Omit<User, 'passwordHash'>[]> {
    const users = await this.userRepo.find({
      where: { clinicId },
      order: { createdAt: 'ASC' },
    });
    return users.map(({ passwordHash: _, ...u }) => u);
  }

  async remove(id: string, clinicId: string, requestingUserId: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.clinicId !== clinicId) throw new ForbiddenException();
    if (user.id === requestingUserId) throw new ForbiddenException('Cannot remove yourself');
    if (user.role === 'owner') throw new ForbiddenException('Cannot remove the clinic owner');
    await this.userRepo.remove(user);
  }
}
