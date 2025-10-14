import { Controller, Get, Query } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { OpenedPackService } from './opened-pack.service';

@Public()
@Controller('opened-pack')
export class OpenedPackController {
  constructor(private readonly openedPackService: OpenedPackService) {}

  @Get('info')
  info() {
    return this.openedPackService.info();
  }
}
