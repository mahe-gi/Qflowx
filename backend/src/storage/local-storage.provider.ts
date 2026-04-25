import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { StorageProvider } from './storage.provider';

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(key: string, buffer: Buffer, _contentType: string): Promise<string> {
    const filePath = path.join(this.uploadDir, key.replace(/\//g, '_'));
    fs.writeFileSync(filePath, buffer);
    return `http://localhost:3000/uploads/${key.replace(/\//g, '_')}`;
  }

  async getSignedUrl(key: string, _expiresInSeconds: number): Promise<string> {
    return `http://localhost:3000/uploads/${key.replace(/\//g, '_')}`;
  }
}
