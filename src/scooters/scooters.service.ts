import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { DataSource, IsNull, LessThan, MoreThan, Repository } from 'typeorm';
import QRCode from 'qrcode';
import { isUniqueViolation } from '../database/typeorm-errors.js';
import { Scooter, UnlockCode } from './scooter.entity.js';
import type {
  CreateScooter,
  MapQuery,
  ScanByCode,
  ScanQr,
  UnlockScooter,
} from './scooter.schemas.js';

const UNLOCK_CODE_TTL_MS = 60_000;
const RESERVE_TTL_MS = 10 * 60_000;

@Injectable()
export class ScootersService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Scooter)
    private readonly scooters: Repository<Scooter>,
    @InjectRepository(UnlockCode)
    private readonly codes: Repository<UnlockCode>,
  ) {}

  async create(input: CreateScooter) {
    const qrToken = randomBytes(32).toString('base64url');
    const scooter = this.scooters.create({
      name: input.name,
      serialNumber: input.serialNumber,
      model: input.model ?? 'Ninebot Max G2',
      latitude: input.latitude ?? 41.3111,
      longitude: input.longitude ?? 69.2797,
      batteryPercent: input.batteryPercent ?? 95,
      unlockFee: input.unlockFee ?? 2000,
      pricePerMinute: input.pricePerMinute ?? 700,
      status: 'available',
      qrTokenHash: hash(qrToken),
    });

    try {
      await this.scooters.save(scooter);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Bu serial raqam allaqachon mavjud');
      }
      throw error;
    }

    const qrCode = await QRCode.toDataURL(qrToken);
    return {
      id: scooter.id,
      name: scooter.name,
      serialNumber: scooter.serialNumber,
      model: scooter.model,
      latitude: scooter.latitude,
      longitude: scooter.longitude,
      batteryPercent: scooter.batteryPercent,
      estimatedRangeKm: estimateRangeKm(scooter.batteryPercent),
      status: scooter.status,
      unlockFee: scooter.unlockFee,
      pricePerMinute: scooter.pricePerMinute,
      createdAt: scooter.createdAt,
      qrToken,
      qrCode,
    };
  }

  async list() {
    await this.releaseExpiredReservations();
    const scooters = await this.scooters.find({
      order: { id: 'ASC' },
    });
    return scooters.map((scooter) => toScooterResponse(scooter, null));
  }

  async listForMap(query: MapQuery, currentUserId: string | null) {
    await this.releaseExpiredReservations();
    const qb = this.scooters.createQueryBuilder('scooter');

    if (query.minBattery !== undefined) {
      qb.andWhere('scooter.batteryPercent >= :minBattery', {
        minBattery: query.minBattery,
      });
    }
    if (query.status !== undefined) {
      qb.andWhere('scooter.status = :status', { status: query.status });
    }

    qb.orderBy('scooter.id', 'ASC');
    const rows = await qb.getMany();

    const mapped = rows.map((scooter) => {
      const dto = toScooterResponse(scooter, currentUserId);
      const distanceMeters =
        query.lat !== undefined && query.lng !== undefined
          ? Math.round(
              haversineMeters(
                query.lat,
                query.lng,
                scooter.latitude,
                scooter.longitude,
              ),
            )
          : null;
      return { ...dto, distanceMeters };
    });

    if (query.lat !== undefined && query.lng !== undefined) {
      mapped.sort(
        (a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0),
      );
    }

    return mapped;
  }

  async getById(id: number, currentUserId: string | null) {
    await this.releaseExpiredReservations();
    const scooter = await this.scooters.findOneBy({ id });
    if (!scooter) {
      throw new NotFoundException('Samokat topilmadi');
    }
    return toScooterResponse(scooter, currentUserId);
  }

  async scan(input: ScanQr) {
    const scooter = await this.scooters
      .createQueryBuilder('scooter')
      .addSelect('scooter.qrTokenHash')
      .where('scooter.qrTokenHash = :qrTokenHash', {
        qrTokenHash: hash(input.qrToken),
      })
      .getOne();

    if (!scooter) {
      throw new NotFoundException('QR kod topilmadi');
    }

    return this.issueUnlockCode(scooter.id);
  }

  async scanByCode(input: ScanByCode, currentUserId: string) {
    await this.releaseExpiredReservations();
    const raw = input.code.trim();
    const upper = raw.toUpperCase();
    const numericId = /^\d+$/.test(raw) ? Number.parseInt(raw, 10) : null;

    let scooter = await this.scooters
      .createQueryBuilder('scooter')
      .where('UPPER(scooter.serialNumber) = :serial', { serial: upper })
      .getOne();

    if (!scooter && numericId !== null) {
      scooter = await this.scooters.findOneBy({ id: numericId });
    }

    if (!scooter) {
      scooter = await this.scooters
        .createQueryBuilder('scooter')
        .where('scooter.qrTokenHash = :qrTokenHash', {
          qrTokenHash: hash(raw),
        })
        .getOne();
    }

    if (!scooter) {
      throw new NotFoundException('Bunday QR kod yoki serial raqamli samokat topilmadi');
    }

    if (scooter.status === 'in_use') {
      throw new ConflictException('Bu samokat hozirda safarda');
    }
    if (scooter.status === 'maintenance') {
      throw new ConflictException('Bu samokat texnik xizmatda');
    }
    if (
      scooter.status === 'reserved' &&
      scooter.reservedByUserId !== currentUserId
    ) {
      throw new ConflictException('Bu samokat boshqa foydalanuvchi tomonidan band qilingan');
    }

    const issued = await this.issueUnlockCode(scooter.id);
    return {
      ...issued,
      scooterName: scooter.name,
      serialNumber: scooter.serialNumber,
    };
  }

  async unlock(input: UnlockScooter) {
    const now = new Date();
    const code = await this.codes.findOne({
      where: {
        scooterId: input.scooterId,
        codeHash: hash(`${input.scooterId}:${input.unlockCode}`),
        consumedAt: IsNull(),
        expiresAt: MoreThan(now),
      },
    });
    if (!code) {
      throw new UnauthorizedException(
        'Kod yaroqsiz, ishlatilgan yoki muddati tugagan',
      );
    }

    const result = await this.codes.update(
      {
        id: code.id,
        consumedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      { consumedAt: new Date() },
    );
    if (!result.affected) {
      throw new UnauthorizedException('Kod allaqachon ishlatilgan');
    }

    return { scooterId: input.scooterId, authorized: true };
  }

  async reserve(scooterId: number, currentUserId: string) {
    return this.dataSource.transaction(async (manager) => {
      const now = new Date();
      await manager.update(
        Scooter,
        { status: 'reserved', reservedUntil: LessThan(now) },
        { status: 'available', reservedByUserId: null, reservedUntil: null },
      );

      const existing = await manager.findOneBy(Scooter, { id: scooterId });
      if (!existing) {
        throw new NotFoundException('Samokat topilmadi');
      }

      if (
        existing.status === 'reserved' &&
        existing.reservedByUserId === currentUserId
      ) {
        return toScooterResponse(existing, currentUserId);
      }

      const anotherReservation = await manager.findOneBy(Scooter, {
        reservedByUserId: currentUserId,
        status: 'reserved',
      });
      if (anotherReservation && anotherReservation.id !== scooterId) {
        throw new ConflictException(
          'Sizda allaqachon boshqa band qilingan samokat mavjud',
        );
      }

      if (existing.batteryPercent < 10) {
        throw new BadRequestException(
          'Samokat batareyasi juda past (10% dan kam)',
        );
      }

      const reservedUntil = new Date(now.getTime() + RESERVE_TTL_MS);
      const updated = await manager.update(
        Scooter,
        { id: scooterId, status: 'available' },
        {
          status: 'reserved',
          reservedByUserId: currentUserId,
          reservedUntil,
        },
      );

      if (!updated.affected) {
        throw new ConflictException(
          'Samokat hozir band yoki safarda, boshqa samokat tanlang',
        );
      }

      const fresh = await manager.findOneByOrFail(Scooter, { id: scooterId });
      return toScooterResponse(fresh, currentUserId);
    });
  }

  async cancelReserve(scooterId: number, currentUserId: string) {
    await this.releaseExpiredReservations();
    const existing = await this.scooters.findOneBy({ id: scooterId });
    if (!existing) {
      throw new NotFoundException('Samokat topilmadi');
    }

    const updated = await this.scooters.update(
      {
        id: scooterId,
        status: 'reserved',
        reservedByUserId: currentUserId,
      },
      {
        status: 'available',
        reservedByUserId: null,
        reservedUntil: null,
      },
    );

    if (!updated.affected) {
      throw new ConflictException(
        'Sizda ushbu samokat uchun faol bron mavjud emas',
      );
    }

    const fresh = await this.scooters.findOneByOrFail({ id: scooterId });
    return toScooterResponse(fresh, currentUserId);
  }

  private async issueUnlockCode(scooterId: number) {
    const now = new Date();
    await this.codes.delete({ expiresAt: LessThan(now) });
    const unlockCode = randomInt(100_000, 1_000_000).toString();
    const expiresAt = new Date(now.getTime() + UNLOCK_CODE_TTL_MS);
    await this.codes.save(
      this.codes.create({
        scooterId,
        codeHash: hash(`${scooterId}:${unlockCode}`),
        expiresAt,
      }),
    );

    return {
      scooterId,
      unlockCode,
      expiresAt: expiresAt.toISOString(),
    };
  }

  async releaseExpiredReservations() {
    await this.scooters.update(
      { status: 'reserved', reservedUntil: LessThan(new Date()) },
      { status: 'available', reservedByUserId: null, reservedUntil: null },
    );
  }
}

export function estimateRangeKm(batteryPercent: number): number {
  return Math.round(batteryPercent * 0.45 * 10) / 10;
}

export function toScooterResponse(
  scooter: Scooter,
  currentUserId: string | null,
) {
  return {
    id: scooter.id,
    name: scooter.name,
    serialNumber: scooter.serialNumber,
    model: scooter.model,
    latitude: scooter.latitude,
    longitude: scooter.longitude,
    batteryPercent: scooter.batteryPercent,
    estimatedRangeKm: estimateRangeKm(scooter.batteryPercent),
    status: scooter.status,
    unlockFee: scooter.unlockFee,
    pricePerMinute: scooter.pricePerMinute,
    reservedUntil: scooter.reservedUntil,
    reservedByMe:
      currentUserId !== null &&
      scooter.status === 'reserved' &&
      scooter.reservedByUserId === currentUserId,
    createdAt: scooter.createdAt,
  };
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
