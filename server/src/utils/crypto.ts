import crypto from 'crypto';
import * as dotenv from 'dotenv';

dotenv.config();

const ENCRYPTION_KEY = process.env.NOTES_ENCRYPTION_KEY || '12345678901234567890123456789012'; // Exactly 32 characters
const ALGORITHM = 'aes-256-gcm';

export class CryptoUtils {
  /**
   * Encrypts plain text into a secure token string containing the IV and auth tag
   */
  static encrypt(text: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag().toString('hex');
    
    // Combine initialization vector, authentication tag, and encrypted data into a single string
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  }

  /**
   * Decrypts an encrypted token string back into plain text
   */
  static decrypt(encryptedToken: string): string {
    const [ivHex, authTagHex, encryptedData] = encryptedToken.split(':');
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
    
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}