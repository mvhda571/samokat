import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RegisteredUser } from './user.entity.js';

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'user';
}

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly config: ConfigService,
    registry: AuthenticationRegistry,
    @InjectRepository(RegisteredUser)
    private readonly users: Repository<RegisteredUser>,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate(claims: JwtClaims): Promise<AuthUser | null> {
    if (claims.sub === 'admin') {
      return {
        id: 'admin',
        email: this.config.getOrThrow<string>('ADMIN_EMAIL').toLowerCase(),
        role: 'admin',
      };
    }
    if (!claims.sub) return null;

    const user = await this.users.findOneBy({ id: claims.sub });
    return user ? { id: user.id, email: user.email, role: 'user' } : null;
  }
}
