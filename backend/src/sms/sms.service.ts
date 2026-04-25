import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly apiKey: string | null;
  private readonly provider: string;
  private readonly isDev: boolean;

  constructor(private config: ConfigService) {
    this.apiKey = config.get<string>('SMS_API_KEY') ?? null;
    this.provider = config.get<string>('SMS_PROVIDER') ?? 'fast2sms';
    this.isDev = (config.get<string>('NODE_ENV') ?? 'development') !== 'production';
  }

  /**
   * Send an OTP via SMS.
   * Returns true if sent (or mocked), false if the API call failed.
   * Never throws — callers must handle false gracefully.
   */
  async sendOtp(phone: string, otp: string): Promise<boolean> {
    // In development or when no API key is configured, log and return success
    if (this.isDev || !this.apiKey) {
      this.logger.log(`[SMS DEV] To: ${phone} | OTP: ${otp}`);
      return true;
    }

    try {
      if (this.provider === 'fast2sms') {
        return await this.sendFast2Sms(phone, otp);
      }
      if (this.provider === 'msg91') {
        return await this.sendMsg91(phone, otp);
      }
      this.logger.warn(`Unknown SMS provider: ${this.provider}. OTP not sent.`);
      return false;
    } catch (err) {
      this.logger.error(`SMS send failed: ${(err as Error).message}`);
      return false;
    }
  }

  // ─── Fast2SMS ─────────────────────────────────────────────────────────────

  private async sendFast2Sms(phone: string, otp: string): Promise<boolean> {
    // Fast2SMS expects the number without country code for Indian numbers
    const number = phone.startsWith('+91') ? phone.slice(3) : phone.replace(/^\+/, '');

    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: this.apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        variables_values: otp,
        route: 'otp',
        numbers: number,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`Fast2SMS error ${res.status}: ${body}`);
      return false;
    }

    const data = (await res.json()) as { return: boolean; message?: string[] };
    if (!data.return) {
      this.logger.error(`Fast2SMS rejected: ${JSON.stringify(data.message)}`);
      return false;
    }

    return true;
  }

  // ─── MSG91 ────────────────────────────────────────────────────────────────

  private async sendMsg91(phone: string, otp: string): Promise<boolean> {
    const templateId = this.config.get<string>('MSG91_TEMPLATE_ID');
    if (!templateId) {
      this.logger.error('MSG91_TEMPLATE_ID is not set');
      return false;
    }

    // MSG91 expects E.164 without the leading +
    const mobile = phone.startsWith('+') ? phone.slice(1) : phone;

    const res = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        authkey: this.apiKey!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile,
        otp,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      this.logger.error(`MSG91 error ${res.status}: ${body}`);
      return false;
    }

    return true;
  }
}
