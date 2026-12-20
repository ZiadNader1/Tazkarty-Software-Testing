/**
 * CSC411-TC-01 component cases TC-C-01 .. TC-C-12.
 * Each test name starts with the catalogue ID so the run output can be joined
 * to the traceability matrix without guessing.
 */
import { startDb, stopDb, resetDb } from '../support/db.mjs';
import PromoCode from '../../backend/src/models/PromoCode.js';
import { isValidPhone, isStrongPassword } from '../../backend/src/utils/validators.js';
import { validateNoOverlaps, validateUniqueIds } from '../.tsbuild/seat-validation.mjs';
import { seatMapConfig } from '../support/fixtures.mjs';

beforeAll(async () => { await startDb(); });
afterAll(async () => { await stopDb(); });
beforeEach(async () => { await resetDb(); });

const yesterday = () => new Date(Date.now() - 24 * 60 * 60 * 1000);
const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000);

async function basePromo(overrides = {}) {
  return PromoCode.create({
    code: 'BASE10',
    discount_percentage: 10,
    max_uses: 100,
    used_count: 0,
    valid_from: yesterday(),
    valid_to: tomorrow(),
    is_active: true,
    ...overrides,
  });
}

describe('Decision table R1-R7 (FR-4.3, FR-4.4)', () => {
  test('TC-C-01 R6: active, inside window, under max_uses -> isValid true', async () => {
    const promo = await basePromo();
    expect(promo.isValid()).toBe(true);
  });

  test('TC-C-02 R2: is_active false -> isValid false', async () => {
    const promo = await basePromo({ is_active: false });
    expect(promo.isValid()).toBe(false);
  });

  test('TC-C-03 R3: valid_to one hour ago -> isValid false', async () => {
    const promo = await basePromo({ valid_to: new Date(Date.now() - 60 * 60 * 1000) });
    expect(promo.isValid()).toBe(false);
  });

  test('TC-C-04 R4 boundary: used_count 100 with max_uses 100 -> isValid false', async () => {
    const promo = await basePromo({ used_count: 100, max_uses: 100 });
    expect(promo.isValid()).toBe(false);
  });

  test('TC-C-05 empty applicable_users -> canBeUsedBy any caller is true', async () => {
    const promo = await basePromo({ applicable_users: [] });
    expect(promo.canBeUsedBy('65f000000000000000000001')).toBe(true);
  });

  test('TC-C-06 applicable_users contains the caller -> true', async () => {
    const caller = '65f000000000000000000002';
    const promo = await basePromo({ applicable_users: [caller] });
    expect(promo.canBeUsedBy(caller)).toBe(true);
  });

  test('TC-C-07 R5: applicable_users contains only another user -> false', async () => {
    const promo = await basePromo({ applicable_users: ['65f000000000000000000003'] });
    expect(promo.canBeUsedBy('65f000000000000000000004')).toBe(false);
  });
});

describe('Client seat-map validation, white-box W2 (FR-3.2)', () => {
  test('TC-C-08 two seats 200 units apart in one row -> isValid true, no issues', () => {
    const config = seatMapConfig();
    const row = config.sections[0].rows[0];
    row.seats = [
      { id: 'A1', label: 'A1', x: 0, y: 0, type: 'standard', status: 'available' },
      { id: 'A2', label: 'A2', x: 200, y: 0, type: 'standard', status: 'available' },
    ];
    row.seatCount = 2;
    const result = validateNoOverlaps(config);
    expect(result.isValid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  test('TC-C-09 two sections sharing an id -> isValid false with a Duplicate ID issue', () => {
    const config = seatMapConfig();
    const section = config.sections[0];
    config.sections = [section, { ...section, label: 'Balcony', position: { x: 300, y: 60 } }];
    const result = validateUniqueIds(config);
    expect(result.isValid).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.issues.some((i) => /Duplicate ID/i.test(i.message))).toBe(true);
  });
});

describe('Hold countdown (FR-3.3)', () => {
  // The countdown lives in the Angular BookingService (signals). The Jest
  // environment has no Angular runtime, and the client already carries a Vitest
  // setup, so this case is recorded as blocked in the results table instead of
  // being silently dropped.
  test.skip('TC-C-10 lockExpiresAt null -> 0, +120 s -> about 120, -30 s -> 0', () => {});
});

describe('Bounded inputs in validators.js (FR-1.1, FR-1.3; finding D-08)', () => {
  test('TC-C-11 isValidPhone: 01012345678 true, 0101234567 false, 02012345678 false, "" false', () => {
    expect(isValidPhone('01012345678')).toBe(true);
    expect(isValidPhone('0101234567')).toBe(false);
    expect(isValidPhone('02012345678')).toBe(false);
    expect(isValidPhone('')).toBe(false);
  });

  test('TC-C-12 isStrongPassword: Abcdef12 true, Abcdef1 false, abcdef12 false', () => {
    expect(isStrongPassword('Abcdef12')).toBe(true);
    expect(isStrongPassword('Abcdef1')).toBe(false);
    expect(isStrongPassword('abcdef12')).toBe(false);
  });
});
