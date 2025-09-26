import { IsNumber, IsNumberString, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class BaseListDto {
  @ApiProperty({ default: '1' })
  @IsNumberString()
  @IsOptional()
  @Transform(({ value }) => value || '1')
  pageNumber: string = '1';

  @ApiProperty({ default: '10' })
  @IsNumberString()
  @IsOptional()
  @Transform(({ value }) => value || '10')
  pageSize: string = '10';
}

export class PaginationDtoAndSortDto extends BaseListDto {
  @ApiProperty({ required: false })
  @IsOptional()
  sortBy?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  sortType?: 1 | -1;
}
