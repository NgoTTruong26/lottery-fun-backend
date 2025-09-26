import { Controller, Get } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
@Controller('health')
export class AppController {
  @Public()
  @Get()
  getHello(): string {
    return 'Hello World!';
  }
}
