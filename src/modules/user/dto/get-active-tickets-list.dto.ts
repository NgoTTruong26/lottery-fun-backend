import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { BaseListDto } from 'src/common/dto/base-list.dto';
import { PoolType } from 'src/common/enums/pool-type.enum';

export class GetActiveTicketsListDto extends BaseListDto {
  @ApiProperty({ required: true })
  @IsNotEmpty()
  pool_type: PoolType;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  round_id: number;
}
