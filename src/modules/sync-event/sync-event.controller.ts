import { Controller, Get } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { SyncEventService } from './sync-event.service';

@Controller('sync-event')
export class SyncEventController {
  constructor(private readonly syncEventService: SyncEventService) {}

  @Public()
  @Get()
  startSyncCrawlEvent() {
    return this.syncEventService.startSyncCrawlEvent();
  }
}
