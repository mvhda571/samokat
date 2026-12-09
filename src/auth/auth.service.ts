import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../database/typeorm-errors.js';
import { isMockVisaValid } from '../payments/mock-visa.js';
import type { Register, SignIn, TopUpWallet } from './auth.schemas.js';
import type { AuthUser } from './jwt-auth.provider.js';
import { RegisteredUser } from './user.entity.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private passwordHash!: string;
  private readonly adminEmail: string;

  constructor(
    private readonly config: ConfigService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    @InjectRepository(RegisteredUser)
    private readonly users: Repository<RegisteredUser>,
  ) {
    this.adminEmail = this.config
      .getOrThrow<string>('ADMIN_EMAIL')
      .trim()
      .toLowerCase();
  }

  async onModuleInit() {
    const password = this.config.getOrThrow<string>('ADMIN_PASSWORD');
    if (password.length < 12) {
      throw new Error('ADMIN_PASSWORD must contain at least 12 characters');
    }
    this.passwordHash = await this.passwordHasher.hash(password);
  }

  async login(credentials: SignIn) {
    const email = credentials.email.trim().toLowerCase();
    if (email === this.adminEmail) {
      const validAdminPassword = await this.passwordHasher.verify(
        credentials.password,
        this.passwordHash,
      );
      if (!validAdminPassword) {
        throw new UnauthorizedException('Email yoki parol noto‘g‘ri');
      }
      const tokens = await this.tokens.issue('admin', { method: 'password' });
      return { id: 'admin', email: this.adminEmail, ...tokens };
    }

    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
    const validPassword = await this.passwordHasher.verify(
      credentials.password,
      user?.passwordHash,
    );
    if (!user || !validPassword) {
      throw new UnauthorizedException('Email yoki parol noto‘g‘ri');
    }

    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.users.update(
        { id: user.id },
        { passwordHash: await this.passwordHasher.hash(credentials.password) },
      );
    }
    const tokens = await this.tokens.issue(user.id, { method: 'password' });
    return { id: user.id, email: user.email, ...tokens };
  }

  async register(input: Register) {
    if (input.email === this.adminEmail) {
      throw new ConflictException('Bu email admin akkaunti uchun band');
    }

    const user = this.users.create({
      id: randomUUID(),
      email: input.email,
      fullName: input.fullName ?? null,
      walletBalance: 5_000,
      passwordHash: await this.passwordHasher.hash(input.password),
    });

    try {
      await this.users.save(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Bu email allaqachon ro‘yxatdan o‘tgan');
      }
      throw error;
    }

    const tokens = await this.tokens.issue(user.id, { method: 'password' });
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      walletBalance: user.walletBalance,
      ...tokens,
    };
  }

  async getProfile(authUser: AuthUser) {
    if (authUser.role === 'admin') {
      return {
        id: 'admin',
        email: authUser.email,
        fullName: 'Fleet Administrator',
        role: 'admin' as const,
        walletBalance: 0,
        createdAt: null,
      };
    }

    const user = await this.users.findOneBy({ id: authUser.id });
    if (!user) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: 'user' as const,
      walletBalance: user.walletBalance,
      createdAt: user.createdAt,
    };
  }

  async topUpWallet(authUser: AuthUser, input: TopUpWallet) {
    if (authUser.role === 'admin') {
      throw new BadRequestException('Admin akkaunti hamyon balansiga ega emas');
    }
    if (!isMockVisaValid(input.mockCardNumber, input.mockCardPin)) {
      throw new BadRequestException('Karta ma’lumotlari noto‘g‘ri');
    }

    const result = await this.users.increment(
      { id: authUser.id },
      'walletBalance',
      input.amount,
    );
    if (!result.affected) {
      throw new NotFoundException('Foydalanuvchi topilmadi');
    }

    const updated = await this.users.findOneBy({ id: authUser.id });
    return {
      walletBalance: updated?.walletBalance ?? 0,
    };
  }
}
