/**
 * FR-4.7 - a booking holds at most ten seats.
 * One definition of the rule, so every path that holds seats reads the same
 * limit and the same message.
 */
export const MAX_SEATS_PER_BOOKING = 10;

export const SEAT_LIMIT_MESSAGE = `A booking can hold at most ${MAX_SEATS_PER_BOOKING} seats`;

export const exceedsSeatLimit = (seatIds) =>
  Array.isArray(seatIds) && seatIds.length > MAX_SEATS_PER_BOOKING;
