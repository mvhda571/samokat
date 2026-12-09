import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/jwt-auth.provider.js';
import { ScooterPolicy } from '../scooters/scooter.policy.js';
import {
  endRideSchema,
  rideIdParamSchema,
  startRideSchema,
  type EndRide,
  type StartRide,
} from './ride.schemas.js';
import { RidesService } from './rides.service.js';

const rideSwaggerProperties = {
  id: { type: 'integer' },
  userId: { type: 'string' },
  scooterId: { type: 'integer' },
  scooterName: { type: 'string' },
  scooterSerialNumber: { type: 'string' },
  scooterModel: { type: 'string' },
  status: { type: 'string', enum: ['active', 'completed'] },
  startedAt: { type: 'string', format: 'date-time' },
  endedAt: { type: 'string', format: 'date-time', nullable: true },
  startLat: { type: 'number' },
  startLng: { type: 'number' },
  endLat: { type: 'number', nullable: true },
  endLng: { type: 'number', nullable: true },
  distanceKm: { type: 'number' },
  durationSeconds: { type: 'integer' },
  unlockFee: { type: 'integer' },
  pricePerMinute: { type: 'integer' },
  totalCost: { type: 'integer' },
  mockCardLastFour: { type: 'string', nullable: true, example: '4242' },
};

@ApiTags('Rides')
@ApiBearerAuth()
@Controller('rides')
export class RidesController {
  constructor(private readonly rides: RidesService) {}

  @Post('start')
  @Can(ScooterPolicy, 'use')
  @ApiOperation({
    summary: 'Mock karta bilan 5 daqiqagacha samokat safari boshlash',
    description:
      'Faqat demo Visa 4242424242424242 va PIN 1234 qabul qilinadi. Haqiqiy to‘lov bo‘lmaydi; karta raqamining oxirgi 4 raqami saqlanadi.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['scooterId', 'mockCardNumber', 'mockCardPin'],
      properties: {
        scooterId: { type: 'integer', example: 1 },
        mockCardNumber: {
          type: 'string',
          minLength: 16,
          maxLength: 16,
          example: '4242424242424242',
          description: 'Faqat test uchun; DB’da oxirgi 4 raqamigina saqlanadi.',
        },
        mockCardPin: {
          type: 'string',
          minLength: 4,
          maxLength: 4,
          example: '1234',
        },
        unlockCode: { type: 'string', example: '482731' },
      },
    },
  })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      properties: rideSwaggerProperties,
    },
  })
  start(
    @CurrentUser() user: AuthUser,
    @Body({ schema: startRideSchema }) body: StartRide,
  ) {
    return this.rides.startRide(user, body);
  }

  @Get('active')
  @Can.Anyone()
  @ApiOperation({ summary: 'Joriy faol safarni olish' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        ride: {
          type: 'object',
          nullable: true,
          properties: rideSwaggerProperties,
        },
      },
    },
  })
  active(@CurrentUser() user: AuthUser) {
    return this.rides.getActiveRide(user);
  }

  @Get()
  @Can.Anyone()
  @ApiOperation({ summary: 'Foydalanuvchining safarlar tarixi' })
  @ApiOkResponse({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: rideSwaggerProperties,
      },
    },
  })
  history(@CurrentUser() user: AuthUser) {
    return this.rides.getHistory(user);
  }

  @Post(':id/end')
  @Can(ScooterPolicy, 'use')
  @HttpCode(200)
  @ApiOperation({ summary: 'Faol safarni yakunlash va to‘lovni hisoblash' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        latitude: { type: 'number', example: 41.3145 },
        longitude: { type: 'number', example: 69.2832 },
      },
    },
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        ride: { type: 'object', properties: rideSwaggerProperties },
        walletBalance: { type: 'integer' },
      },
    },
  })
  end(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: rideIdParamSchema }) id: number,
    @Body({ schema: endRideSchema }) body: EndRide,
  ) {
    return this.rides.endRide(user, id, body);
  }
}
