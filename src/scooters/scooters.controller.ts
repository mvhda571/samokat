import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/jwt-auth.provider.js';
import {
  createScooterSchema,
  mapQuerySchema,
  scanByCodeSchema,
  scanQrSchema,
  scooterIdParamSchema,
  unlockScooterSchema,
  type CreateScooter,
  type MapQuery,
  type ScanByCode,
  type ScanQr,
  type UnlockScooter,
} from './scooter.schemas.js';
import { ScootersService } from './scooters.service.js';
import { ScooterPolicy } from './scooter.policy.js';

const scooterSwaggerProperties = {
  id: { type: 'integer' },
  name: { type: 'string' },
  serialNumber: { type: 'string' },
  model: { type: 'string' },
  latitude: { type: 'number' },
  longitude: { type: 'number' },
  batteryPercent: { type: 'integer' },
  estimatedRangeKm: { type: 'number' },
  status: {
    type: 'string',
    enum: ['available', 'reserved', 'in_use', 'maintenance'],
  },
  unlockFee: { type: 'integer' },
  pricePerMinute: { type: 'integer' },
  reservedUntil: { type: 'string', format: 'date-time', nullable: true },
  reservedByMe: { type: 'boolean' },
  createdAt: { type: 'string', format: 'date-time' },
};

@ApiTags('Scooters')
@Controller('scooters')
export class ScootersController {
  constructor(private readonly scooters: ScootersService) {}

  @Post()
  @Can(ScooterPolicy, 'administer')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Samokat yaratish va QR kodini olish (201)' })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      properties: {
        ...scooterSwaggerProperties,
        qrToken: { type: 'string' },
        qrCode: { type: 'string', format: 'data-url' },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'serialNumber'],
      properties: {
        name: { type: 'string', example: 'Samokat A-1' },
        serialNumber: { type: 'string', example: 'SC-0001' },
        model: { type: 'string', example: 'Ninebot Max G2' },
        latitude: { type: 'number', example: 41.3111 },
        longitude: { type: 'number', example: 69.2797 },
        batteryPercent: { type: 'integer', example: 92 },
        unlockFee: { type: 'integer', example: 2000 },
        pricePerMinute: { type: 'integer', example: 700 },
      },
    },
  })
  create(@Body({ schema: createScooterSchema }) body: CreateScooter) {
    return this.scooters.create(body);
  }

  @Get()
  @Can(ScooterPolicy, 'administer')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Samokatlar ro‘yxati (admin)' })
  @ApiOkResponse({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: scooterSwaggerProperties,
      },
    },
  })
  list() {
    return this.scooters.list();
  }

  @Get('map')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({
    summary: 'Xarita uchun samokatlar ro‘yxati (koordinata, batareya, status)',
  })
  @ApiQuery({ name: 'minBattery', required: false, type: Number })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['available', 'reserved', 'in_use', 'maintenance'],
  })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  @ApiOkResponse({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ...scooterSwaggerProperties,
          distanceMeters: { type: 'integer', nullable: true },
        },
      },
    },
  })
  listForMap(
    @Query({ schema: mapQuerySchema }) query: MapQuery,
    @CurrentUser() user: AuthUser | null,
  ) {
    return this.scooters.listForMap(query, user?.id ?? null);
  }

  @Post('scan')
  @Can(ScooterPolicy, 'use')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'QR tokenni skanerlash va 60 soniyalik kod olish' })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      properties: {
        scooterId: { type: 'integer' },
        unlockCode: { type: 'string', example: '482731' },
        expiresAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['qrToken'],
      properties: {
        qrToken: { type: 'string' },
      },
    },
  })
  scan(@Body({ schema: scanQrSchema }) body: ScanQr) {
    return this.scooters.scan(body);
  }

  @Post('scan-code')
  @Can(ScooterPolicy, 'use')
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Serial raqam, ID yoki QR token orqali skanerlash va 60 soniyalik kod olish',
  })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      properties: {
        scooterId: { type: 'integer' },
        scooterName: { type: 'string' },
        serialNumber: { type: 'string' },
        unlockCode: { type: 'string', example: '482731' },
        expiresAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['code'],
      properties: {
        code: { type: 'string', example: 'SC-1001' },
      },
    },
  })
  scanByCode(
    @Body({ schema: scanByCodeSchema }) body: ScanByCode,
    @CurrentUser() user: AuthUser,
  ) {
    return this.scooters.scanByCode(body, user.id);
  }

  @Post('unlock')
  @Can(ScooterPolicy, 'use')
  @ApiBearerAuth()
  @HttpCode(200)
  @ApiOperation({ summary: 'Vaqtinchalik kodni bir marta ishlatish' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        scooterId: { type: 'integer' },
        authorized: { type: 'boolean', example: true },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['scooterId', 'unlockCode'],
      properties: {
        scooterId: { type: 'integer', example: 1 },
        unlockCode: { type: 'string', example: '482731' },
      },
    },
  })
  unlock(@Body({ schema: unlockScooterSchema }) body: UnlockScooter) {
    return this.scooters.unlock(body);
  }

  @Get(':id')
  @Authenticate({ optional: true })
  @Can.Anyone()
  @ApiOperation({ summary: 'Bitta samokat haqida batafsil ma‘lumot' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: scooterSwaggerProperties,
    },
  })
  getOne(
    @Param('id', { schema: scooterIdParamSchema }) id: number,
    @CurrentUser() user: AuthUser | null,
  ) {
    return this.scooters.getById(id, user?.id ?? null);
  }

  @Post(':id/reserve')
  @Can(ScooterPolicy, 'use')
  @ApiBearerAuth()
  @HttpCode(200)
  @ApiOperation({ summary: 'Samokatni 10 daqiqaga bron qilish' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: scooterSwaggerProperties,
    },
  })
  reserve(
    @Param('id', { schema: scooterIdParamSchema }) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.scooters.reserve(id, user.id);
  }

  @Post(':id/cancel-reserve')
  @Can(ScooterPolicy, 'use')
  @ApiBearerAuth()
  @HttpCode(200)
  @ApiOperation({ summary: 'Samokat bronini bekor qilish' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: scooterSwaggerProperties,
    },
  })
  cancelReserve(
    @Param('id', { schema: scooterIdParamSchema }) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.scooters.cancelReserve(id, user.id);
  }
}
