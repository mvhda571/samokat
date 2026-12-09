import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import {
  registerSchema,
  signInSchema,
  topUpWalletSchema,
  type Register,
  type SignIn,
  type TopUpWallet,
} from './auth.schemas.js';
import type { AuthUser } from './jwt-auth.provider.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Email va parol bilan JWT token olish' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        email: { type: 'string', format: 'email' },
        accessToken: { type: 'string' },
        expiresIn: { type: 'number', example: 900 },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', format: 'password' },
      },
    },
  })
  login(@Body({ schema: signInSchema }) body: SignIn) {
    return this.auth.login(body);
  }

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'User akkaunti yaratish va JWT token olish' })
  @ApiCreatedResponse({
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email' },
        fullName: { type: 'string', nullable: true },
        walletBalance: { type: 'number', example: 5000 },
        accessToken: { type: 'string' },
        expiresIn: { type: 'number', example: 900 },
      },
    },
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 12, format: 'password' },
        fullName: { type: 'string', example: 'Azizbek Karimov' },
      },
    },
  })
  register(@Body({ schema: registerSchema }) body: Register) {
    return this.auth.register(body);
  }

  @Get('me')
  @Can.Anyone()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Joriy foydalanuvchi profili va hamyon balansi' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        email: { type: 'string', format: 'email' },
        fullName: { type: 'string', nullable: true },
        role: { type: 'string', enum: ['admin', 'user'] },
        walletBalance: { type: 'number', example: 5000 },
        createdAt: { type: 'string', format: 'date-time', nullable: true },
      },
    },
  })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.getProfile(user);
  }

  @Post('wallet/topup')
  @Can.Anyone()
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Mock Visa orqali test balansini to‘ldirish (UZS)',
    description:
      'Test Visa: 4242424242424242, PIN: 1234. Boshqa karta ma’lumoti qabul qilinmaydi; haqiqiy to‘lov yo‘q.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['amount', 'mockCardNumber', 'mockCardPin'],
      properties: {
        amount: { type: 'integer', example: 15000, minimum: 1000 },
        mockCardNumber: {
          type: 'string',
          minLength: 16,
          maxLength: 16,
          example: '4242424242424242',
        },
        mockCardPin: {
          type: 'string',
          minLength: 4,
          maxLength: 4,
          example: '1234',
        },
      },
    },
  })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        walletBalance: { type: 'number', example: 20000 },
      },
    },
  })
  topUp(
    @CurrentUser() user: AuthUser,
    @Body({ schema: topUpWalletSchema }) body: TopUpWallet,
  ) {
    return this.auth.topUpWallet(user, body);
  }
}
