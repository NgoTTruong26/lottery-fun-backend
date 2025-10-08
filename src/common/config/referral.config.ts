import {
  NUM_REFERRALS_ALL_BONUS,
  NUM_REFERRALS_COMMON_BONUS,
  NUM_REFERRALS_RARE_BONUS,
} from '../constants';

export const referralConfig = {
  0: {
    threshold: NUM_REFERRALS_COMMON_BONUS,
    flag: 'is_common_bonus',
  },
  1: {
    threshold: NUM_REFERRALS_RARE_BONUS,
    flag: 'is_rare_bonus',
  },
  2: {
    threshold: NUM_REFERRALS_ALL_BONUS,
    flag: 'is_all_bonus',
  },
};
