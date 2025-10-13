import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { ReferralType } from 'src/common/enums/referral-type.enum';

export class ClaimReferralDto {
  @ApiProperty({ required: true })
  @IsNotEmpty()
  referral_type: ReferralType;
}
