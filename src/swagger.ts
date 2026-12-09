import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication) {
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Samokat Go API')
      .setDescription(
        [
          'Samokat Go sayti uchun API: xarita va skuterlar, akkaunt va hamyon, QR skanerlash, bron hamda safarlar.',
          '',
          '- Sayt: http://localhost:5173',
          '- Swagger UI: http://localhost:3000/docs',
          '- OpenAPI JSON: http://localhost:3000/docs-json',
          '',
          'Himoyalangan amallar uchun /auth/login yoki /auth/register javobidagi accessToken’ni Authorize oynasiga kiriting.',
        ].join('\n'),
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('docs', app, document);
  return document;
}
