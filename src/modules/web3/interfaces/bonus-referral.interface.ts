import { ReferralType } from 'src/common/enums/referral-type.enum';

export interface IBonusReferral {
  referralType: ReferralType;
  address: string;
}
