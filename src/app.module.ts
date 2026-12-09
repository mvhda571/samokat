import { Module } from '@nestjs/common';
import { AuthorizationModule } from '@nestjs/authorization';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AuthenticationModule } from '@nestjs/authentication';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CreateUsersMigration1796400000001 } from './auth/users.migration.js';
import { KicksharingFeaturesMigration1796400000002 } from './database/kicksharing-features.migration.js';
import { SeedMoreScootersMigration1796400000003 } from './database/seed-more-scooters.migration.js';
import { SeedCityScootersMigration1796400000004 } from './database/seed-city-scooters.migration.js';
import { MockCardRideMigration1796400000005 } from './database/mock-card-ride.migration.js';
import { RidesModule } from './rides/rides.module.js';
import { InitialScootersMigration1796400000000 } from './scooters/initial-scooters.migration.js';
import { ScootersModule } from './scooters/scooters.module.js';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const key = config.getOrThrow<string>('JWT_ACCESS_TOKEN_KEY');
        if (Buffer.byteLength(key, 'utf8') < 32) {
          throw new Error('JWT_ACCESS_TOKEN_KEY must be at least 32 bytes');
        }

        return {
          accessToken: { key, ttl: '15m' },
          refreshToken: false,
        };
      },
    }),
    AuthorizationModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseFile = config.get<string>(
          'DATABASE_FILE',
          'data/scooters.sqlite',
        );
        if (databaseFile !== ':memory:') {
          mkdirSync(dirname(databaseFile), { recursive: true });
        }
        return {
          type: 'better-sqlite3' as const,
          database: databaseFile,
          autoLoadEntities: true,
          synchronize: false,
          migrations: [
            InitialScootersMigration1796400000000,
            CreateUsersMigration1796400000001,
            KicksharingFeaturesMigration1796400000002,
            SeedMoreScootersMigration1796400000003,
            SeedCityScootersMigration1796400000004,
            MockCardRideMigration1796400000005,
          ],
          migrationsRun: true,
        };
      },
    }),
    AuthModule,
    ScootersModule,
    RidesModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'project-products',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
