import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { User } from '../user/user.entity';
import { Clinic } from '../clinic/clinic.entity';
import { RedisService } from '../redis/redis.service';
import { SmsService } from '../sms/sms.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

// Redis key helpers
const OTP_KEY = (phone: string) => `otp:${phone}`;
const RATE_KEY = (phone: string) => `otp_limit:${phone}`;

const OTP_TTL = 300;           // 5 minutes
const OTP_MAX_ATTEMPTS = 3;
const RATE_LIMIT_TTL = 600;    // 10 minutes
const RATE_LIMIT_MAX = 3;

interface OtpPayload {
  code: string;
  attempts: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly isDev: boolean;

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Clinic) private clinicRepo: Repository<Clinic>,
    private jwtService: JwtService,
    private config: ConfigService,
    private dataSource: DataSource,
    private redis: RedisService,
    private sms: SmsService,
  ) {
    this.isDev = (config.get<string>('NODE_ENV') ?? 'development') !== 'production';
  }

  // ─── OTP: Send ─────────────────────────────────────────────────────────────

  async sendOtp(dto: SendOtpDto): Promise<{ message: string }> {
    const phone = this.normalizePhone(dto.phone);

    // Rate limit: max 3 sends per 10 minutes per phone (Redis-backed, multi-instance safe)
    const sends = await this.redis.incrWithTtl(RATE_KEY(phone), RATE_LIMIT_TTL);
    if (sends > RATE_LIMIT_MAX) {
      throw new BadRequestException(
        'Too many OTP requests. Please wait 10 minutes before trying again.',
      );
    }

    const code = this.generateOtp();
    const payload: OtpPayload = { code, attempts: 0 };
    await this.redis.set(OTP_KEY(phone), JSON.stringify(payload), OTP_TTL);

    // Send SMS — failure is non-fatal; dev mode logs to console
    const sent = await this.sms.sendOtp(phone, code);
    if (!sent && !this.isDev) {
      this.logger.warn(`SMS delivery failed for ${phone}. OTP stored but not delivered.`);
    }

    return { message: 'OTP sent successfully' };
  }

  // ─── OTP: Verify ───────────────────────────────────────────────────────────

  async verifyOtp(dto: VerifyOtpDto) {
    const phone = this.normalizePhone(dto.phone);
    const raw = await this.redis.get(OTP_KEY(phone));

    if (!raw) {
      throw new UnauthorizedException('OTP not found or expired. Please request a new one.');
    }

    const payload: OtpPayload = JSON.parse(raw);

    // Increment attempts before checking — prevents timing attacks
    payload.attempts += 1;

    if (payload.attempts > OTP_MAX_ATTEMPTS) {
      await this.redis.del(OTP_KEY(phone));
      throw new UnauthorizedException('Too many incorrect attempts. Please request a new OTP.');
    }

    if (payload.code !== dto.otp) {
      // Persist updated attempt count back to Redis (keep same TTL via re-set)
      await this.redis.set(OTP_KEY(phone), JSON.stringify(payload), OTP_TTL);

      if (payload.attempts >= OTP_MAX_ATTEMPTS) {
        await this.redis.del(OTP_KEY(phone));
        throw new UnauthorizedException('Too many incorrect attempts. Please request a new OTP.');
      }

      const remaining = OTP_MAX_ATTEMPTS - payload.attempts;
      throw new UnauthorizedException(
        `Invalid OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      );
    }

    // OTP correct — delete it immediately (single-use)
    await this.redis.del(OTP_KEY(phone));

    // Find or create user
    let user = await this.userRepo.findOne({ where: { phone } });

    if (!user) {
      user = await this.createClinicAndOwner(phone, dto.clinicName);
    } else {
      user.isPhoneVerified = true;
      await this.userRepo.save(user);
    }

    return this.buildAuthResponse(user);
  }

  // ─── Email/Password: Signup (legacy — kept for backward compat) ────────────

  async signup(dto: SignupDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    return this.dataSource.transaction(async (manager) => {
      const slug = await this.generateSlug(dto.clinicName, manager);

      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + 14);

      const clinic = manager.create(Clinic, {
        name: dto.clinicName,
        slug,
        workingHours: this.defaultWorkingHours(),
        plan: 'free',
        trialEndsAt,
      });
      const savedClinic = await manager.save(clinic);

      const passwordHash = await bcrypt.hash(dto.password, 10);
      const user = manager.create(User, {
        email: dto.email,
        passwordHash,
        role: 'owner',
        clinicId: savedClinic.id,
      });
      const savedUser = await manager.save(user);

      return this.buildAuthResponse(savedUser);
    });
  }

  // ─── Email/Password: Login (legacy — kept for backward compat) ────────────

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.buildAuthResponse(user);
  }

  // ─── Password Reset: Forgot ────────────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { email: dto.email } });

    // Always return success to prevent email enumeration
    if (!user) {
      return { message: 'If that email is registered, a reset link has been sent.' };
    }

    const token = crypto.randomBytes(32).toString('hex');
    user.resetToken = token;
    user.resetTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await this.userRepo.save(user);

    const resetUrl = `${this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173'}/reset-password?token=${token}`;

    if (this.isDev) {
      this.logger.log(`[PASSWORD RESET DEV] Email: ${dto.email} | URL: ${resetUrl}`);
    } else {
      // TODO: integrate email provider (SendGrid, Resend, etc.)
      this.logger.log(`[PASSWORD RESET] Token generated for ${dto.email}`);
    }

    return { message: 'If that email is registered, a reset link has been sent.' };
  }

  // ─── Password Reset: Reset ─────────────────────────────────────────────────

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { resetToken: dto.token } });

    if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token.');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    user.resetToken = null;
    user.resetTokenExpiresAt = null;
    await this.userRepo.save(user);

    return { message: 'Password updated successfully.' };
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private normalizePhone(phone: string): string {
    const stripped = phone.replace(/\s/g, '');
    if (stripped.startsWith('+')) return stripped;
    // Bare 10-digit Indian number
    if (/^\d{10}$/.test(stripped)) return `+91${stripped}`;
    return `+${stripped.replace(/\D/g, '')}`;
  }

  private generateOtp(): string {
    // Cryptographically random 6-digit OTP
    const buf = crypto.randomBytes(4);
    const num = buf.readUInt32BE(0) % 900000 + 100000;
    return num.toString();
  }

  private buildAuthResponse(user: User) {
    const accessToken = this.jwtService.sign({
      sub: user.id,
      clinicId: user.clinicId,
      role: user.role,
    });
    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
        clinicId: user.clinicId,
      },
    };
  }

  private async createClinicAndOwner(phone: string, clinicName?: string): Promise<User> {
    return this.dataSource.transaction(async (manager) => {
      const name = clinicName?.trim() || `Clinic ${phone.slice(-4)}`;
      const slug = await this.generateSlug(name, manager);

      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + 14);

      const clinic = manager.create(Clinic, {
        name,
        slug,
        workingHours: this.defaultWorkingHours(),
        plan: 'free',
        trialEndsAt,
      });
      const savedClinic = await manager.save(clinic);

      const user = manager.create(User, {
        phone,
        isPhoneVerified: true,
        role: 'owner',
        clinicId: savedClinic.id,
      });
      return manager.save(user);
    });
  }

  private async generateSlug(clinicName: string, manager: DataSource['manager']): Promise<string> {
    const base = clinicName
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    let slug = base || 'clinic';
    let suffix = 2;
    while (await manager.findOne(Clinic, { where: { slug } })) {
      slug = `${base}-${suffix++}`;
    }
    return slug;
  }

  private defaultWorkingHours() {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const hours: Record<string, unknown> = {};
    for (const d of days) hours[d] = { open: '09:00', close: '18:00', closed: false };
    hours['sunday'] = { open: '09:00', close: '18:00', closed: true };
    return hours;
  }
}
