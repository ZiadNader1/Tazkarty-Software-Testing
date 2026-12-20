/**
 * Executable Given-When-Then scenarios for FR-4.7 (jest-cucumber).
 *
 * These drive the rule directly (backend/src/utils/seatLimit.js). The HTTP-level
 * version of the same scenarios lives in seat-limit-http.steps.mjs.attempt and is
 * kept, not run, for the reason recorded in docs/TDD.md.
 */
import { defineFeature, loadFeature } from 'jest-cucumber';
import { exceedsSeatLimit, SEAT_LIMIT_MESSAGE, MAX_SEATS_PER_BOOKING } from '../../backend/src/utils/seatLimit.js';

const feature = loadFeature('./bdd/features/seat-limit-rule.feature');

const seats = (n) => Array.from({ length: n }, (_, i) => `seat-${i + 1}`);

defineFeature(feature, (test) => {
  test('Ten seats are within the limit', ({ given, when, then }) => {
    given('the seat limit rule', () => {
      expect(MAX_SEATS_PER_BOOKING).toBe(10);
    });
    when(/^a request asks to hold (\d+) seats?$/, (count) => {
      test.verdict = exceedsSeatLimit(seats(Number(count)));
    });
    then('the request is within the limit', () => {
      expect(test.verdict).toBe(false);
    });
  });

  test('Eleven seats are over the limit', ({ given, when, then, and }) => {
    given('the seat limit rule', () => {
      expect(MAX_SEATS_PER_BOOKING).toBe(10);
    });
    when(/^a request asks to hold (\d+) seats?$/, (count) => {
      test.verdict = exceedsSeatLimit(seats(Number(count)));
    });
    then('the request is over the limit', () => {
      expect(test.verdict).toBe(true);
    });
    and('the refusal names the ten-seat limit', () => {
      expect(SEAT_LIMIT_MESSAGE).toMatch(/at most 10 seats/);
    });
  });

  test('The boundary is the same for one seat and for a missing array', ({ given, when, then, and }) => {
    given('the seat limit rule', () => {
      expect(MAX_SEATS_PER_BOOKING).toBe(10);
    });
    when(/^a request asks to hold (\d+) seats?$/, (count) => {
      test.verdict = exceedsSeatLimit(seats(Number(count)));
    });
    then('the request is within the limit', () => {
      expect(test.verdict).toBe(false);
    });
    and('a request with no seat array is within the limit', () => {
      expect(exceedsSeatLimit(undefined)).toBe(false);
      expect(exceedsSeatLimit([])).toBe(false);
    });
  });
});
