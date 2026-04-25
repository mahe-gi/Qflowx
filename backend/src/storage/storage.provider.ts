export interface StorageProvider {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>;
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>;
}

export const STORAGE_PROVIDER = 'STORAGE_PROVIDER';
