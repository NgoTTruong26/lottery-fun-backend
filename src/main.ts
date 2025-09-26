import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import setupSwagger from './common/helpers/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin) return callback(null, true);

      if (origin === 'http://127.0.0.1:5222') {
        return callback(null, true); // explicitly allow 5222
      }

      return callback(null, true); // allow everything else (*)
    },
    credentials: true,
  });

  if (process.env.NODE_ENV === 'development') setupSwagger(app);
  await app.listen(process.env.PORT ?? 3000);
  console.log(`Server running on http://127.0.0.1:${process.env.PORT ?? 3000}`);
}
bootstrap();
