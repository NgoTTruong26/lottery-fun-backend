import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional } from 'class-validator';
import { BaseListDto } from 'src/common/dto/base-list.dto';
import { PoolType } from 'src/common/enums/pool-type.enum';

export class CreatedTicketsListDto extends BaseListDto {
  @ApiProperty({ required: true })
  pool_type: PoolType;

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  has_winner?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Date)
  @Transform(({ value }) => {
    if (!value) return value;
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return date;
  })
  @IsDate()
  start_date?: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @Transform(({ value }) => {
    if (!value) return value;
    const date = new Date(value);
    date.setHours(23, 59, 59, 999);
    return date;
  })
  end_date?: Date;
}
