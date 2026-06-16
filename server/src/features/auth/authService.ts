import { db } from '../../db/index.js';
import { users, userPreferences, moodLogStreaks } from '../../db/schema/index.js';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

// Input contracts validated via Zod [cite: 3]
export const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string(),
});

// Infer TypeScript types directly from Zod validation contracts
type RegisterInput = z.infer<typeof registerSchema>;
type LoginInput = z.infer<typeof loginSchema>;

export class AuthService {
  /**
   * Core transaction worker handling user account persistence and dependent profiles
   */
  static async registerUser(input: RegisterInput) {
    // 1. Check for pre-existing account collisions [cite: 14]
    const [existingUser] = await db.select().from(users).where(eq(users.email, input.email));
    if (existingUser) {
      throw new Error('COLLISION: An account with this email already exists.');
    }

    // 2. Hash raw credentials [cite: 3]
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(input.password, salt); //[cite: 3]

    // 3. Persist main account identity profile [cite: 14]
    const [newUser] = await db.insert(users).values({
      email: input.email,
      pinHash: passwordHash, 
    }).returning();

    // 4. Instantiate default configurations and tracking sub-systems [cite: 17, 26]
    await db.insert(userPreferences).values({
      userId: newUser.id, 
      timezone: 'UTC', 
    });

    await db.insert(moodLogStreaks).values({
      userId: newUser.id, 
      currentStreak: 0, 
      longestStreak: 0, 
    });

    // 5. Build signed payload signature tokens 
    const token = this.generateToken(newUser.id, newUser.subscriptionTier); 

    return {
      token,
      user: { id: newUser.id, email: newUser.email, tier: newUser.subscriptionTier }, 
    };
  }

  /**
   * Core verification engine identifying accounts and validating credentials
   */
  static async authenticateUser(input: LoginInput) {
    // 1. Fetch criteria profiles matching email address [cite: 14]
    const [user] = await db.select().from(users).where(eq(users.email, input.email));
    if (!user || !user.pinHash || user.deletedAt) { 
      throw new Error('UNAUTHORIZED: Invalid email or password parameters.');
    }

    // 2. Check password hash match 
    const isMatch = await bcrypt.compare(input.password, user.pinHash);
    if (!isMatch) {
      throw new Error('UNAUTHORIZED: Invalid email or password parameters.');
    }

    // 3. Generate fresh authentication access tokens [cite: 3]
    const token = this.generateToken(user.id, user.subscriptionTier); //[cite: 14]

    return {
      token,
      user: { id: user.id, email: user.email, tier: user.subscriptionTier }, //[cite: 14]
    };
  }

  /**
   * Internal utility to sign standard application session tokens [cite: 3]
   */
  private static generateToken(userId: string, subscriptionTier: string): string { 
    return jwt.sign(
      { userId, subscriptionTier }, 
      process.env.JWT_SECRET!, 
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] } 
    );
  }
}