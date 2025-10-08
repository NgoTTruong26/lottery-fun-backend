import { ApiProperty } from '@nestjs/swagger';
import { BaseListDto } from 'src/common/dto/base-list.dto';
import { PoolType } from 'src/common/enums/pool-type.enum';

export class RoundListDto extends BaseListDto {
  @ApiProperty({ required: false })
  pool_type: PoolType;
}
