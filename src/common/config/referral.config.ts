import {
  NUM_REFERRALS_ALL_BONUS,
  NUM_REFERRALS_COMMON_BONUS,
  NUM_REFERRALS_RARE_BONUS,
} from '../constants';

export const referralConfig = {
  0: {
    threshold: NUM_REFERRALS_COMMON_BONUS,
    flag: 'is_common_bonus',
    is_claimed: 'is_claimed_common',
    clamied_tx: 'claimed_common_tx',
  },
  1: {
    threshold: NUM_REFERRALS_RARE_BONUS,
    flag: 'is_rare_bonus',
    is_claimed: 'is_claimed_rare',
    clamied_tx: 'claimed_rare_tx',
  },
  2: {
    threshold: NUM_REFERRALS_ALL_BONUS,
    flag: 'is_all_bonus',
    is_claimed: 'is_claimed_all',
    clamied_tx: 'claimed_all_tx',
  },
};
