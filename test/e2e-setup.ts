process.env.ADMIN_EMAIL ??= 'admin@example.test';
process.env.ADMIN_PASSWORD ??= 'test-password-with-32-bytes';
process.env.JWT_ACCESS_TOKEN_KEY ??=
  'test-only-jwt-secret-with-at-least-32-bytes-long';
process.env.DATABASE_FILE = ':memory:';
