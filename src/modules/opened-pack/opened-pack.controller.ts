import { Controller, Get } from '@nestjs/common';
import { OpenedPackService } from './opened-pack.service';
import { Public } from 'src/common/decorators/set-metadata.decorator';

@Controller('opened-pack')
export class OpenedPackController {
  constructor(private readonly openedPackService: OpenedPackService) {}

  // @Public()
  // @Get()
  // syncOpenedPackEvent() {
  //   return this.openedPackService.startSyncOpenedPackEvent();
  // }
}
