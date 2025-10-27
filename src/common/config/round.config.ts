import { EVERY_1D_MS, EVERY_30D_MS, EVERY_7D_MS } from '../constants';

export const roundConfig = {
  0: {
    label: 'DAILY',
    durationMs: EVERY_1D_MS, // 1 day
    hourToStart: 15, // 3 PM UTC
  },
  1: {
    label: 'WEEKLY',
    durationMs: EVERY_7D_MS, // 7 days
    hourToStart: 18, // 6 PM UTC
  },
  2: {
    label: 'MONTHLY',
    durationMs: EVERY_30D_MS, // 30 days
    hourToStart: 21, // 9 PM UTC
  },
};
