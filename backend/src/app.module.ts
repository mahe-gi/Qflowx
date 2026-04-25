import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { RedisModule } from './redis/redis.module';
import { SmsModule } from './sms/sms.module';
import { AuthModule } from './auth/auth.module';
import { ClinicModule } from './clinic/clinic.module';
import { PatientModule } from './patient/patient.module';
import { QueueModule } from './queue/queue.module';
import { FrontDeskModule } from './front-desk/front-desk.module';
import { AppointmentModule } from './appointment/appointment.module';
import { PrescriptionModule } from './prescription/prescription.module';
import { WhatsAppModule } from './whatsapp/whatsapp.module';
import { FollowUpModule } from './follow-up/follow-up.module';
import { StaffModule } from './staff/staff.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { ClinicScopeGuard } from './common/guards/clinic-scope.guard';
import { SubscriptionGuard } from './common/guards/subscription.guard';
import { Clinic } from './clinic/clinic.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
        synchronize: false,
      }),
      inject: [ConfigService],
    }),
    // SubscriptionGuard needs direct access to Clinic repo
    TypeOrmModule.forFeature([Clinic]),
    RedisModule,
    SmsModule,
    AuthModule,
    ClinicModule,
    PatientModule,
    QueueModule,
    FrontDeskModule,
    AppointmentModule,
    PrescriptionModule,
    WhatsAppModule,
    FollowUpModule,
    StaffModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: ClinicScopeGuard },
    { provide: APP_GUARD, useClass: SubscriptionGuard },
  ],
})
export class AppModule {}
