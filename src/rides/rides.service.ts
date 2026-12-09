import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { DataSource, IsNull, LessThan, MoreThan, Repository } from 'typeorm';
import type { AuthUser } from '../auth/jwt-auth.provider.js';
import { RegisteredUser } from '../auth/user.entity.js';
import { isMockVisaValid } from '../payments/mock-visa.js';
import { Scooter, UnlockCode } from '../scooters/scooter.entity.js';
import { haversineMeters } from '../scooters/scooters.service.js';
import { Ride } from './ride.entity.js';
import type { EndRide, StartRide } from './ride.schemas.js';
import {
  calculateRideTotal,
  getBillableRideMinutes,
  MAX_RIDE_SECONDS,
} from './ride-pricing.js';

@Injectable()
export class RidesService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Ride)
    private readonly rides: Repository<Ride>,
  ) {}

  async startRide(authUser: AuthUser, input: StartRide) {
    return this.dataSource.transaction(async (manager) => {
      if (!isMockVisaValid(input.mockCardNumber, input.mockCardPin)) {
        throw new BadRequestException('Karta ma’lumotlari noto‘g‘ri');
      }

      const now = new Date();

      await manager.update(
        Scooter,
        { status: 'reserved', reservedUntil: LessThan(now) },
        { status: 'available', reservedByUserId: null, reservedUntil: null },
      );

      const existingActive = await manager.findOneBy(Ride, {
        userId: authUser.id,
        status: 'active',
      });
      if (existingActive) {
        throw new ConflictException('Sizda allaqachon faol safar mavjud');
      }

      const scooter = await manager.findOneBy(Scooter, { id: input.scooterId });
      if (!scooter) {
        throw new NotFoundException('Samokat topilmadi');
      }
      if (scooter.batteryPercent < 10) {
        throw new BadRequestException(
          'Samokat batareyasi juda past (10% dan kam)',
        );
      }
      if (scooter.status === 'in_use') {
        throw new ConflictException('Samokat hozirda boshqa safarda');
      }
      if (scooter.status === 'maintenance') {
        throw new ConflictException('Samokat texnik xizmatda');
      }
      if (
        scooter.status === 'reserved' &&
        scooter.reservedByUserId !== authUser.id
      ) {
        throw new ConflictException(
          'Samokat boshqa foydalanuvchi tomonidan band qilingan',
        );
      }

      if (input.unlockCode) {
        const codeHash = createHash('sha256')
          .update(`${scooter.id}:${input.unlockCode}`)
          .digest('hex');
        const code = await manager.findOne(UnlockCode, {
          where: {
            scooterId: scooter.id,
            codeHash,
            consumedAt: IsNull(),
            expiresAt: MoreThan(now),
          },
        });
        if (!code) {
          throw new UnauthorizedException(
            'Kod yaroqsiz, ishlatilgan yoki muddati tugagan',
          );
        }
        const consumed = await manager.update(
          UnlockCode,
          { id: code.id, consumedAt: IsNull(), expiresAt: MoreThan(now) },
          { consumedAt: now },
        );
        if (!consumed.affected) {
          throw new UnauthorizedException('Kod allaqachon ishlatilgan');
        }
      }

      if (authUser.role === 'user') {
        const user = await manager.findOneBy(RegisteredUser, {
          id: authUser.id,
        });
        if (!user) {
          throw new NotFoundException('Foydalanuvchi topilmadi');
        }
        const maximumRideCost = calculateRideTotal(
          scooter.unlockFee,
          scooter.pricePerMinute,
          5,
        );
        if (user.walletBalance < maximumRideCost) {
          throw new BadRequestException(
            '5 daqiqalik sinov safari uchun hamyonda mablag‘ yetarli emas',
          );
        }
      }

      const updatedScooter = await manager.update(
        Scooter,
        { id: scooter.id, status: scooter.status },
        {
          status: 'in_use',
          reservedByUserId: null,
          reservedUntil: null,
        },
      );
      if (!updatedScooter.affected) {
        throw new ConflictException(
          'Samokat holati o‘zgardi, qayta urinib ko‘ring',
        );
      }

      const ride = manager.create(Ride, {
        userId: authUser.id,
        scooterId: scooter.id,
        status: 'active',
        startedAt: now,
        endedAt: null,
        startLat: scooter.latitude,
        startLng: scooter.longitude,
        endLat: null,
        endLng: null,
        distanceKm: 0,
        durationSeconds: 0,
        unlockFee: scooter.unlockFee,
        pricePerMinute: scooter.pricePerMinute,
        totalCost: scooter.unlockFee,
        mockCardLastFour: input.mockCardNumber.slice(-4),
      });

      const saved = await manager.save(ride);
      return toRideResponse(saved, scooter);
    });
  }

  async endRide(authUser: AuthUser, rideId: number, input: EndRide) {
    return this.dataSource.transaction(async (manager) => {
      const ride = await manager.findOne(Ride, {
        where: { id: rideId, userId: authUser.id, status: 'active' },
      });
      if (!ride) {
        throw new NotFoundException('Faol safar topilmadi');
      }

      const scooter = await manager.findOneBy(Scooter, { id: ride.scooterId });
      if (!scooter) {
        throw new NotFoundException('Samokat topilmadi');
      }

      const now = new Date();
      const durationSeconds = Math.min(
        MAX_RIDE_SECONDS,
        Math.max(
          1,
          Math.round(
            (now.getTime() - new Date(ride.startedAt).getTime()) / 1000,
          ),
        ),
      );
      const billableMinutes = getBillableRideMinutes(durationSeconds);
      const totalCost = calculateRideTotal(
        ride.unlockFee,
        ride.pricePerMinute,
        billableMinutes,
      );

      const hasCoords =
        input.latitude !== undefined && input.longitude !== undefined;
      const endLat = hasCoords
        ? input.latitude!
        : Number((ride.startLat + 0.0024).toFixed(6));
      const endLng = hasCoords
        ? input.longitude!
        : Number((ride.startLng + 0.0031).toFixed(6));

      const rawMeters = haversineMeters(
        ride.startLat,
        ride.startLng,
        endLat,
        endLng,
      );
      const distanceKm = Math.max(
        0.1,
        Math.round((rawMeters / 1000) * 100) / 100,
      );

      await manager.update(
        Ride,
        { id: ride.id, status: 'active' },
        {
          status: 'completed',
          endedAt: now,
          endLat,
          endLng,
          distanceKm,
          durationSeconds,
          totalCost,
        },
      );

      const batteryDrain = Math.max(1, Math.round(distanceKm * 4));
      const nextBattery = Math.max(5, scooter.batteryPercent - batteryDrain);

      await manager.update(
        Scooter,
        { id: scooter.id },
        {
          status: 'available',
          latitude: endLat,
          longitude: endLng,
          batteryPercent: nextBattery,
          reservedByUserId: null,
          reservedUntil: null,
        },
      );

      let walletBalance = 0;
      if (authUser.role === 'user') {
        const user = await manager.findOneBy(RegisteredUser, {
          id: authUser.id,
        });
        if (user) {
          walletBalance = Math.max(0, user.walletBalance - totalCost);
          await manager.update(
            RegisteredUser,
            { id: user.id },
            { walletBalance },
          );
        }
      }

      const completed = await manager.findOneByOrFail(Ride, { id: ride.id });
      const freshScooter = await manager.findOneByOrFail(Scooter, {
        id: scooter.id,
      });

      return {
        ride: toRideResponse(completed, freshScooter),
        walletBalance,
      };
    });
  }

  async getActiveRide(authUser: AuthUser) {
    const ride = await this.rides.findOne({
      where: { userId: authUser.id, status: 'active' },
      relations: { scooter: true },
      order: { startedAt: 'DESC' },
    });
    if (!ride) {
      return { ride: null };
    }
    return { ride: toRideResponse(ride, ride.scooter) };
  }

  async getHistory(authUser: AuthUser) {
    const rows = await this.rides.find({
      where: { userId: authUser.id },
      relations: { scooter: true },
      order: { startedAt: 'DESC' },
      take: 50,
    });
    return rows.map((ride) => toRideResponse(ride, ride.scooter));
  }
}

function toRideResponse(ride: Ride, scooter?: Scooter | null) {
  return {
    id: ride.id,
    userId: ride.userId,
    scooterId: ride.scooterId,
    scooterName: scooter?.name ?? `Samokat #${ride.scooterId}`,
    scooterSerialNumber: scooter?.serialNumber ?? '',
    scooterModel: scooter?.model ?? '',
    status: ride.status,
    startedAt: ride.startedAt,
    endedAt: ride.endedAt,
    startLat: ride.startLat,
    startLng: ride.startLng,
    endLat: ride.endLat,
    endLng: ride.endLng,
    distanceKm: ride.distanceKm,
    durationSeconds: ride.durationSeconds,
    unlockFee: ride.unlockFee,
    pricePerMinute: ride.pricePerMinute,
    totalCost: ride.totalCost,
    mockCardLastFour: ride.mockCardLastFour,
  };
}
