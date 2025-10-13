import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { PoolType } from 'src/common/enums/pool-type.enum';

export class RequestPoolTypeDto {
  @ApiProperty({ required: true })
  @IsNotEmpty()
  pool_type: PoolType;
}
