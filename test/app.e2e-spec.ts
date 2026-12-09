import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  it('authenticates, creates a scooter with a QR code, and redeems one-time scan codes', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      })
      .expect(200);
    accessToken = login.body.accessToken;
    expect(accessToken).toEqual(expect.any(String));

    const registration = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'rider@example.test',
        password: 'rider-password-with-32-bytes',
      })
      .expect(201);
    expect(registration.body.email).toBe('rider@example.test');
    expect(registration.body.accessToken).toEqual(expect.any(String));

    const riderLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'rider@example.test',
        password: 'rider-password-with-32-bytes',
      })
      .expect(200);
    const riderToken = riderLogin.body.accessToken as string;

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'rider@example.test',
        password: 'rider-password-with-32-bytes',
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/scooters')
      .send({ name: 'Test scooter', serialNumber: 'TEST-001' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/scooters')
      .set('Authorization', `Bearer ${riderToken}`)
      .send({ name: 'Unauthorized scooter', serialNumber: 'TEST-002' })
      .expect(403);

    const create = await request(app.getHttpServer())
      .post('/scooters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Test scooter', serialNumber: 'TEST-001' })
      .expect(201);
    expect(create.body.qrCode).toMatch(/^data:image\/png;base64,/);
    expect(create.body.qrToken).toEqual(expect.any(String));

    const scan = await request(app.getHttpServer())
      .post('/scooters/scan')
      .set('Authorization', `Bearer ${riderToken}`)
      .send({ qrToken: create.body.qrToken })
      .expect(201);
    expect(scan.body.unlockCode).toMatch(/^\d{6}$/);

    await request(app.getHttpServer())
      .post('/scooters/unlock')
      .set('Authorization', `Bearer ${riderToken}`)
      .send({
        scooterId: create.body.id,
        unlockCode: scan.body.unlockCode,
      })
      .expect(200, { scooterId: create.body.id, authorized: true });

    await request(app.getHttpServer())
      .post('/scooters/unlock')
      .set('Authorization', `Bearer ${riderToken}`)
      .send({
        scooterId: create.body.id,
        unlockCode: scan.body.unlockCode,
      })
      .expect(401);

    await request(app.getHttpServer())
      .post('/scooters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: '', serialNumber: '' })
      .expect(400);

    await request(app.getHttpServer()).get('/').expect(200, 'Hello World!');
  });

  afterAll(async () => {
    await app.close();
  });
});
