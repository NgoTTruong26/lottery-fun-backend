import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { LogService } from 'src/modules/log/log.service';

@Catch()
export class ExceptionHandler implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logService: LogService,
  ) {}

  catch(exception: any, host: ArgumentsHost) {
    const { httpAdapter } = this.httpAdapterHost;

    const ctx = host.switchToHttp();

    const httpStatus =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    if (httpStatus === Number(HttpStatus.INTERNAL_SERVER_ERROR)) {
      this.logService.logError(exception, 'INTERNAL SERVER ERROR API');
    }

    httpAdapter.reply(
      ctx.getResponse(),
      {
        status: httpStatus,
        message:
          httpStatus === Number(HttpStatus.INTERNAL_SERVER_ERROR)
            ? 'Internal server error'
            : exception.message,
        error: exception.response?.message,
      },
      httpStatus,
    );
  }
}
