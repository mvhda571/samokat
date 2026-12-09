import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Scooter, UnlockCode } from './scooter.entity.js';
import { ScootersController } from './scooters.controller.js';
import { ScootersService } from './scooters.service.js';
import { ScooterPolicy } from './scooter.policy.js';

@Module({
  imports: [TypeOrmModule.forFeature([Scooter, UnlockCode])],
  controllers: [ScootersController],
  providers: [ScootersService, ScooterPolicy],
})
export class ScootersModule {}
