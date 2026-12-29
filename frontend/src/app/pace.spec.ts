import { dayOfYear, daysInYear, paceStatus, todayIso, yearElapsed } from './pace';

describe('pace', () => {
  it('counts days, including leap years', () => {
    expect(daysInYear(2027)).toBe(365);
    expect(daysInYear(2028)).toBe(366);
    expect(dayOfYear('2027-01-01')).toBe(1);
    expect(dayOfYear('2028-12-31')).toBe(366);
  });

  it('uses the local date', () => {
    expect(todayIso(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });

  it('clamps years that are over or not started', () => {
    expect(yearElapsed(2026, '2027-03-01')).toBe(1);
    expect(yearElapsed(2028, '2027-03-01')).toBe(0);
  });

  it('compares progress with a steady pace', () => {
    const status = (progress: number, today: string) =>
      paceStatus(progress, 365, 'km', 2027, today);
    expect(status(100, '2027-04-10')).toBe('On pace');
    expect(status(110, '2027-04-10')).toBe('10 km ahead of pace');
    expect(status(90, '2027-04-10')).toBe('10 km behind pace');
    expect(status(365, '2027-04-10')).toBe('Reached');
    expect(status(0, '2026-12-29')).toBe('Not started');
    expect(status(300, '2028-01-01')).toBe('65 km short');
  });
});
