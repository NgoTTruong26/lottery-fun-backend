// Compute next round_finish_at in UTC:
// - DAY: 15:00 UTC every day;
// - WEEK: 18:00 UTC every Monday;
// - MONTH: 21:00 UTC on the 1st;

import { roundConfig } from 'src/common/config/round.config';
import { PoolType } from 'src/common/enums/pool-type.enum';

// - MONTH: 21:00 UTC on the 1st; if passed for this month, next month.
export function calcNextRoundFinishAtUtil(
  pType: PoolType,
  now = new Date(),
): Date {
  const hour = roundConfig[pType].hourToStart; // 15, 18, 21
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const date = now.getUTCDate();
  const day = now.getUTCDay(); // 0=Sun..6=Sat
  const nowMs = now.getTime();

  if (pType === PoolType.DAY) {
    const baseMs = Date.UTC(year, month, date, hour, 0, 0, 0);
    return new Date(baseMs > nowMs ? baseMs : baseMs + 24 * 60 * 60 * 1000);
  }

  if (pType === PoolType.WEEK) {
    const daysUntilMonday = (1 - day + 7) % 7; // 0..6
    const targetMs = Date.UTC(
      year,
      month,
      date + daysUntilMonday,
      hour,
      0,
      0,
      0,
    );
    if (daysUntilMonday === 0 && targetMs <= nowMs) {
      return new Date(targetMs + 7 * 24 * 60 * 60 * 1000);
    }
    return new Date(targetMs);
  }

  // PoolType.MONTH
  const firstThisMonthMs = Date.UTC(year, month, 1, hour, 0, 0, 0);
  if (firstThisMonthMs > nowMs) {
    return new Date(firstThisMonthMs);
  }
  const firstNextMonthMs = Date.UTC(year, month + 1, 1, hour, 0, 0, 0);
  return new Date(firstNextMonthMs);
}
