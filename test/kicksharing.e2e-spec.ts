import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupSwagger } from '../src/swagger.js';

describe('Kicksharing API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    setupSwagger(app);
    await app.init();
  });

  it('publishes the website features in Swagger without requiring auth for the public map', async () => {
    const ui = await request(app.getHttpServer()).get('/docs').expect(200);
    const docs = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    expect(ui.headers['content-type']).toContain('text/html');
    expect(docs.body.info.title).toBe('Samokat Go API');
    expect(docs.body.info.description).toContain('http://localhost:5173');
    expect(docs.body.paths).toEqual(
      expect.objectContaining({
        '/auth/login': expect.any(Object),
        '/auth/wallet/topup': expect.any(Object),
        '/scooters/map': expect.any(Object),
        '/scooters/{id}/reserve': expect.any(Object),
        '/rides/start': expect.any(Object),
        '/rides/{id}/end': expect.any(Object),
      }),
    );
    expect(docs.body.paths['/scooters/map'].get.security).toBeUndefined();
    expect(docs.body.paths['/scooters/{id}/reserve'].post.security).toEqual([
      { bearer: [] },
    ]);
  });

  it('supports public map, wallet, reserve, scan-code, start/end ride, and history', async () => {
    const mapRes = await request(app.getHttpServer())
      .get('/scooters/map?lat=41.3111&lng=69.2797')
      .expect(200);
    expect(Array.isArray(mapRes.body)).toBe(true);
    expect(mapRes.body.length).toBeGreaterThanOrEqual(230);
    expect(
      mapRes.body.filter((s: { serialNumber: string }) => {
        const serial = Number(s.serialNumber.replace('SC-', ''));
        return serial >= 1145 && serial <= 1244;
      }),
    ).toHaveLength(100);
    const firstScooter = mapRes.body[0];
    expect(firstScooter.latitude).toEqual(expect.any(Number));
    expect(firstScooter.longitude).toEqual(expect.any(Number));
    expect(firstScooter.batteryPercent).toEqual(expect.any(Number));
    expect(firstScooter.estimatedRangeKm).toEqual(expect.any(Number));

    const highBattery = await request(app.getHttpServer())
      .get('/scooters/map?minBattery=80')
      .expect(200);
    expect(
      highBattery.body.every(
        (s: { batteryPercent: number }) => s.batteryPercent >= 80,
      ),
    ).toBe(true);

    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'kick@example.test',
        password: 'kick-rider-password-32-bytes',
        fullName: 'Sardorbek',
      })
      .expect(201);
    const token = reg.body.accessToken as string;
    expect(reg.body.walletBalance).toBe(5000);

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(me.body.fullName).toBe('Sardorbek');
    expect(me.body.walletBalance).toBe(5000);

    const invalidCardTopup = await request(app.getHttpServer())
      .post('/auth/wallet/topup')
      .set('Authorization', `Bearer ${token}`)
      .send({
        amount: 15000,
        mockCardNumber: '4000000000000002',
        mockCardPin: '1234',
      })
      .expect(400);
    expect(invalidCardTopup.body.message).toBe('Karta ma’lumotlari noto‘g‘ri');

    await request(app.getHttpServer())
      .post('/auth/wallet/topup')
      .set('Authorization', `Bearer ${token}`)
      .send({
        amount: 15000,
        mockCardNumber: '4242424242424242',
        mockCardPin: '9999',
      })
      .expect(400);

    const topup = await request(app.getHttpServer())
      .post('/auth/wallet/topup')
      .set('Authorization', `Bearer ${token}`)
      .send({
        amount: 15000,
        mockCardNumber: '4242424242424242',
        mockCardPin: '1234',
      })
      .expect(200);
    expect(topup.body.walletBalance).toBe(20000);

    await request(app.getHttpServer())
      .post(`/scooters/${firstScooter.id}/reserve`)
      .expect(401);

    await request(app.getHttpServer())
      .post('/rides/start')
      .set('Authorization', `Bearer ${token}`)
      .send({ scooterId: firstScooter.id, mockCardNumber: '123' })
      .expect(400);

    const reserved = await request(app.getHttpServer())
      .post(`/scooters/${firstScooter.id}/reserve`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(reserved.body.status).toBe('reserved');
    expect(reserved.body.reservedByMe).toBe(true);

    const cancelled = await request(app.getHttpServer())
      .post(`/scooters/${firstScooter.id}/cancel-reserve`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(cancelled.body.status).toBe('available');

    const scanned = await request(app.getHttpServer())
      .post('/scooters/scan-code')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: firstScooter.serialNumber })
      .expect(201);
    expect(scanned.body.unlockCode).toMatch(/^\d{6}$/);

    await request(app.getHttpServer())
      .post('/rides/start')
      .set('Authorization', `Bearer ${token}`)
      .send({
        scooterId: firstScooter.id,
        mockCardNumber: '4000000000000002',
        mockCardPin: '1234',
        unlockCode: scanned.body.unlockCode,
      })
      .expect(400);

    const started = await request(app.getHttpServer())
      .post('/rides/start')
      .set('Authorization', `Bearer ${token}`)
      .send({
        scooterId: firstScooter.id,
        mockCardNumber: '4242424242424242',
        mockCardPin: '1234',
        unlockCode: scanned.body.unlockCode,
      })
      .expect(201);
    expect(started.body.status).toBe('active');
    expect(started.body.mockCardLastFour).toBe('4242');

    const active = await request(app.getHttpServer())
      .get('/rides/active')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(active.body.ride.id).toBe(started.body.id);

    const ended = await request(app.getHttpServer())
      .post(`/rides/${started.body.id}/end`)
      .set('Authorization', `Bearer ${token}`)
      .send({ latitude: 41.314, longitude: 69.282 })
      .expect(200);
    expect(ended.body.ride.status).toBe('completed');
    expect(ended.body.ride.mockCardLastFour).toBe('4242');
    expect(ended.body.ride.totalCost).toBeGreaterThanOrEqual(
      firstScooter.unlockFee,
    );
    expect(ended.body.walletBalance).toBe(20000 - ended.body.ride.totalCost);

    const history = await request(app.getHttpServer())
      .get('/rides')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(history.body).toHaveLength(1);
    expect(history.body[0].id).toBe(started.body.id);
    console.info(
      `Mock top-up test passed: API returned ${topup.body.walletBalance} UZS; invalid card and PIN were rejected.`,
    );
  });

  afterAll(async () => {
    await app.close();
  });
});
