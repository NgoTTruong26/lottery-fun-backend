import basicAuth from 'express-basic-auth';

import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export default (app: INestApplication) => {
  const swaggerUsername: string | undefined = process.env.SWAGGER_USERNAME;
  const swaggerPassword: string | undefined = process.env.SWAGGER_PASSWORD;
  const swaggerName: string | undefined = process.env.SWAGGER_NAME;
  const swaggerDescription: string | undefined =
    process.env.SWAGGER_DESCRIPTION;
  const swaggerVersion: string | undefined = process.env.SWAGGER_VERSION;
  const swaggerUrl: string | undefined = process.env.SWAGGER_URL;

  if (
    !swaggerUsername ||
    !swaggerPassword ||
    !swaggerName ||
    !swaggerDescription ||
    !swaggerVersion ||
    !swaggerUrl
  ) {
    return;
  }

  app.use(
    process.env.SWAGGER_URL,
    basicAuth({
      challenge: true,
      users: {
        [swaggerUsername]: swaggerPassword,
      },
    }),
  );

  const options = new DocumentBuilder()
    .setTitle(swaggerName)
    .setDescription(swaggerDescription)
    .setVersion(swaggerVersion)
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, options);
  SwaggerModule.setup(swaggerUrl, app, document, {
    customJs: '/public/custom-sg.js',
    swaggerOptions: {
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      persistAuthorization: true,
    },
  });
};
