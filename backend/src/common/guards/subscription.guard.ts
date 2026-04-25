import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clinic } from '../../clinic/clinic.entity';

export const REQUIRE_PRO_KEY = 'requirePro';

/** Decorator — mark a route as PRO-only */
export function RequirePro() {
  return (target: object, key: string, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(REQUIRE_PRO_KEY, true, descriptor.value);
    return descriptor;
  };
}

/**
 * Checks clinic plan and trial status.
 * - PRO clinics: always allowed.
 * - FREE clinics within trial: allowed.
 * - FREE clinics past trial: blocked on routes decorated with @RequirePro().
 *
 * Also attaches `req.clinicPlan` and `req.trialActive` for use in services.
 */
@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRepository(Clinic) private clinicRepo: Repository<Clinic>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const clinicId: string | undefined = request.clinicId;

    // Skip for unauthenticated routes
    if (!clinicId) return true;

    const clinic = await this.clinicRepo.findOne({ where: { id: clinicId } });
    if (!clinic) return true;

    const now = new Date();
    const trialActive = clinic.trialEndsAt ? clinic.trialEndsAt > now : false;
    const isPro = clinic.plan === 'pro';

    // Attach to request for downstream use
    request.clinicPlan = clinic.plan;
    request.trialActive = trialActive;
    request.trialEndsAt = clinic.trialEndsAt;

    const requiresPro = this.reflector.get<boolean>(
      REQUIRE_PRO_KEY,
      context.getHandler(),
    );

    if (requiresPro && !isPro && !trialActive) {
      throw new ForbiddenException({
        message: 'This feature requires a Pro plan. Your free trial has ended.',
        plan: clinic.plan,
        trialEndsAt: clinic.trialEndsAt,
      });
    }

    return true;
  }
}
