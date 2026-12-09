import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RegisteredUser } from '../auth/user.entity.js';
import { ScooterPolicy } from '../scooters/scooter.policy.js';
import { Scooter, UnlockCode } from '../scooters/scooter.entity.js';
import { Ride } from './ride.entity.js';
import { RidesController } from './rides.controller.js';
import { RidesService } from './rides.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Ride, Scooter, UnlockCode, RegisteredUser])],
  controllers: [RidesController],
  providers: [RidesService, ScooterPolicy],
})
export class RidesModule {}
