export const MAX_RIDE_SECONDS = 5 * 60;

export function getBillableRideMinutes(durationSeconds: unknown): number {
  if (
    typeof durationSeconds !== 'number' ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    throw new RangeError('Safar davomiyligi musbat son bo‘lishi kerak');
  }

  return Math.max(
    1,
    Math.ceil(Math.min(durationSeconds, MAX_RIDE_SECONDS) / 60),
  );
}

export function calculateRideTotal(
  unlockFee: number,
  pricePerMinute: number,
  billableMinutes: unknown,
): number {
  if (
    !Number.isSafeInteger(unlockFee) ||
    unlockFee < 0 ||
    !Number.isSafeInteger(pricePerMinute) ||
    pricePerMinute < 0
  ) {
    throw new RangeError('Safar tarifi noto‘g‘ri');
  }
  if (
    typeof billableMinutes !== 'number' ||
    !Number.isSafeInteger(billableMinutes) ||
    billableMinutes <= 0
  ) {
    throw new RangeError('Safar daqiqasi musbat butun son bo‘lishi kerak');
  }

  return unlockFee + billableMinutes * pricePerMinute;
}
