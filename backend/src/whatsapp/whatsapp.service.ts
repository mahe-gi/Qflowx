import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { WhatsAppLog, MessageType } from './whatsapp-log.entity';

export interface MessageLogEntry {
  clinicId: string;
  clinicName: string;
  recipientPhone: string;
  messageType: MessageType;
  payload: Record<string, unknown>;
}

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly isMock: boolean;
  private readonly logFile: string;
  private readonly waToken: string | null;
  private readonly waPhoneNumberId: string | null;

  constructor(
    @InjectRepository(WhatsAppLog) private logRepo: Repository<WhatsAppLog>,
    private config: ConfigService,
  ) {
    this.isMock = (config.get<string>('WHATSAPP_MODE') ?? 'mock') === 'mock';
    this.waToken = config.get<string>('WHATSAPP_TOKEN') ?? null;
    this.waPhoneNumberId = config.get<string>('WHATSAPP_PHONE_NUMBER_ID') ?? null;
    this.logFile = path.join(process.cwd(), 'logs', 'whatsapp.log');

    // Ensure log directory exists regardless of mode
    const logsDir = path.dirname(this.logFile);
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
  }

  private formatE164(phone: string): string {
    if (phone.startsWith('+')) return phone;
    return `+91${phone.replace(/\D/g, '')}`;
  }

  /**
   * Send a plain-text WhatsApp message via Meta Cloud API.
   * Falls back to mock logging if credentials are missing or the call fails.
   * Blocked silently (logs only) when clinic is on free plan with expired trial.
   * Never throws — callers use fire-and-forget.
   */
  async sendMessage(
    phone: string,
    message: string,
    plan: string = 'free',
    trialActive: boolean = false,
  ): Promise<boolean> {
    const formatted = this.formatE164(phone);

    // FREE plan after trial: log only, do not send real messages
    if (plan === 'free' && !trialActive) {
      this.logger.debug(`[WhatsApp BLOCKED - free plan] To: ${formatted} | ${message}`);
      return false;
    }

    if (this.isMock || !this.waToken || !this.waPhoneNumberId) {
      this.logger.debug(`[WhatsApp MOCK] To: ${formatted} | ${message}`);
      return true;
    }

    try {
      const url = `https://graph.facebook.com/v19.0/${this.waPhoneNumberId}/messages`;
      const body = {
        messaging_product: 'whatsapp',
        to: formatted,
        type: 'text',
        text: { body: message },
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.waToken}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.text();
        this.logger.error(`WhatsApp API error ${res.status}: ${err}`);
        return false;
      }

      return true;
    } catch (err) {
      this.logger.error(`WhatsApp send failed: ${(err as Error).message}`);
      return false;
    }
  }

  async logMessage(entry: MessageLogEntry): Promise<void> {
    const formattedPhone = this.formatE164(entry.recipientPhone);
    const payloadWithClinic = { ...entry.payload, clinicName: entry.clinicName };

    // Write to file log in mock mode
    if (this.isMock) {
      try {
        const logLine = JSON.stringify({
          ...payloadWithClinic,
          recipientPhone: formattedPhone,
          messageType: entry.messageType,
          sentAt: new Date().toISOString(),
        });
        fs.appendFileSync(this.logFile, logLine + '\n');
      } catch {
        // non-fatal
      }
    }

    // Persist to DB regardless of mode
    try {
      const log = this.logRepo.create({
        clinicId: entry.clinicId,
        recipientPhone: formattedPhone,
        messageType: entry.messageType,
        payload: payloadWithClinic,
        deliveryStatus: 'sent',
        sentAt: new Date(),
      });
      await this.logRepo.save(log);
    } catch {
      // non-fatal — do not break the caller
    }
  }

  async sendTokenConfirmation(
    clinicId: string,
    clinicName: string,
    phone: string,
    tokenNumber: number,
    waitingPosition: number,
  ): Promise<void> {
    const message = `${clinicName}: Your token number is ${tokenNumber}. You are #${waitingPosition} in the queue.`;
    await this.sendMessage(phone, message);
    await this.logMessage({
      clinicId,
      clinicName,
      recipientPhone: phone,
      messageType: 'token_confirmation',
      payload: { tokenNumber, waitingPosition, message },
    });
  }

  async sendFollowUpReminder(
    clinicId: string,
    clinicName: string,
    clinicPhone: string,
    patientPhone: string,
    followUpDate: string,
  ): Promise<void> {
    const contactLine = clinicPhone ? ` Call us at ${clinicPhone} to confirm.` : '';
    const message = `${clinicName}: Your follow-up visit is scheduled for ${followUpDate}.${contactLine}`;
    await this.sendMessage(patientPhone, message);
    await this.logMessage({
      clinicId,
      clinicName,
      recipientPhone: patientPhone,
      messageType: 'follow_up_reminder',
      payload: { followUpDate, clinicPhone, message },
    });
  }

  async sendAppointmentReminder(
    clinicId: string,
    clinicName: string,
    phone: string,
    doctorName: string,
    scheduledAt: Date,
  ): Promise<void> {
    const message = `${clinicName}: Reminder — your appointment with ${doctorName} is scheduled. Please arrive on time.`;
    await this.sendMessage(phone, message);
    await this.logMessage({
      clinicId,
      clinicName,
      recipientPhone: phone,
      messageType: 'appointment_reminder',
      payload: { doctorName, scheduledAt: scheduledAt.toISOString(), message },
    });
  }

  async sendPrescriptionLink(
    clinicId: string,
    clinicName: string,
    phone: string,
    pdfUrl: string,
  ): Promise<void> {
    const message = `${clinicName}: Your prescription is ready. Download: ${pdfUrl}`;
    await this.sendMessage(phone, message);
    await this.logMessage({
      clinicId,
      clinicName,
      recipientPhone: phone,
      messageType: 'prescription_link',
      payload: { pdfUrl, message },
    });
  }
}
