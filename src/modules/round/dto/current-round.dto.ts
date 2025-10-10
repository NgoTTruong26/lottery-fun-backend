import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { PoolType } from 'src/common/enums/pool-type.enum';

export class CurrentRoundDto {
  @ApiProperty({ required: false })
  @IsNotEmpty()
  pool_type: PoolType;
}
