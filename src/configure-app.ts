import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { TENANT_HEADER } from './shared/tenancy/tenant-context';

export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:3001').split(','),
    allowedHeaders: ['content-type', TENANT_HEADER],
  });

  const config = new DocumentBuilder()
    .setTitle('Keyloop Service Booking API')
    .setDescription(
      `Multi-tenant service appointment booking. Every route except /tenants requires the ` +
        `\`${TENANT_HEADER}\` header.`,
    )
    .setVersion('0.1.0')
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: 'docs/json',
  });
}
