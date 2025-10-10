import { ApiProperty } from '@nestjs/swagger';
import { BaseListDto } from 'src/common/dto/base-list.dto';
import { PoolType } from 'src/common/enums/pool-type.enum';

export class GetActiveTicketsListDto extends BaseListDto {
  @ApiProperty({ required: true })
  pool_type: PoolType;
}
