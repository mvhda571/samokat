import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../auth/jwt-auth.provider.js';

@Policy()
export class ScooterPolicy {
  administer(user: AuthUser | null) {
    return user?.role === 'admin';
  }

  use(user: AuthUser | null) {
    return user !== null;
  }
}
