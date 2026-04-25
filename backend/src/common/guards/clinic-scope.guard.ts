import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class ClinicScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    // clinicId is injected by JwtStrategy into request.user
    if (request.user?.clinicId) {
      request.clinicId = request.user.clinicId;
    }
    return true;
  }
}
