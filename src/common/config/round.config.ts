import { EVERY_1D_MS, EVERY_30D_MS, EVERY_7D_MS } from '../constants';

export const roundConfig = {
  0: {
    label: 'DAILY',
    durationMs: EVERY_1D_MS, // 1 day
  },
  1: {
    label: 'WEEKLY',
    durationMs: EVERY_7D_MS, // 7 days
  },
  2: {
    label: 'MONTHLY',
    durationMs: EVERY_30D_MS, // 30 days
  },
};
