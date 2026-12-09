import { calculateRideTotal, getBillableRideMinutes } from './ride-pricing.js';

describe('mock-card ride pricing', () => {
  it.each([0, -1, '1', Number.NaN])(
    'rejects invalid ride duration %s',
    (duration) => {
      expect(() => getBillableRideMinutes(duration)).toThrow(RangeError);
    },
  );

  it.each([0, -1, '1'])('rejects invalid billable minutes %s', (minutes) => {
    expect(() => calculateRideTotal(2_000, 700, minutes)).toThrow(RangeError);
  });

  it('charges one minute at the boundary and caps a ride at five minutes', () => {
    expect(calculateRideTotal(2_000, 700, getBillableRideMinutes(1))).toBe(
      2_700,
    );
    expect(getBillableRideMinutes(16 * 60)).toBe(5);
    expect(calculateRideTotal(2_000, 700, getBillableRideMinutes(16 * 60))).toBe(
      5_500,
    );
  });
});
