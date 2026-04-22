export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;

export const formatILS = (n: number) => '₪' + Number(n).toLocaleString('he-IL');

export const formatCountdown = (ms: number) => {
  if (ms <= 0) return 'פג תוקף';
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / HOUR);
  const m = Math.floor((ms % HOUR) / 60000);
  if (d >= 1) return `${d} ${d === 1 ? 'יום' : 'ימים'} ${h} שעות`;
  if (h >= 1) return `${h} שעות ${m} דק׳`;
  return `${m} דק׳`;
};

export const relativeTime = (t: Date | number) => {
  const ms = Date.now() - new Date(t).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'עכשיו';
  if (m < 60) return `לפני ${m} דק׳`;
  const h = Math.floor(m / 60);
  if (h < 24) return `לפני ${h} שעות`;
  const d = Math.floor(h / 24);
  return `לפני ${d} ימים`;
};

export const LAST_CHANCE_HOURS = 6;
export const LAST_CHANCE_SPOTS = 3;

/** Urgency rule: <6h remaining OR <3 spots left. */
export const isUrgent = (opts: { expiresAt: Date | number; currentUnits: number; targetUnits: number }) => {
  const msLeft = new Date(opts.expiresAt).getTime() - Date.now();
  const spotsLeft = opts.targetUnits - opts.currentUnits;
  return msLeft < LAST_CHANCE_HOURS * HOUR || spotsLeft < LAST_CHANCE_SPOTS;
};
