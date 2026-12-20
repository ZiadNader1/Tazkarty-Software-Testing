/**
 * Cases added after the coverage review (TC-I-10 .. TC-I-22).
 *
 * The catalogue covered the happy paths of each rule; these add the boundaries
 * and the state transitions the design claims but no case exercised:
 *   - password length 5 / 6 / 7 through the real registration endpoint (FR-1.3)
 *   - the refund window just inside, exactly at and just outside 24 h (FR-6.2)
 *   - valid ticket transitions pending->booked and pending->cancelled, and an
 *     invalid one (FR-5.3, FR-6.3, state model 4.3.3)
 *   - the promo decision-table rules R2, R3, R4 and R7 (FR-4.3, FR-4.4)
 */
import request from 'supertest';
import { startDb, stopDb, resetDb } from '../support/db.mjs';
import { app, auth, makeUserToken } from '../support/http.mjs';
import { createCatalog, createPromo, seatsOf, ticketCount } from '../support/fixtures.mjs';
import Seat from '../../backend/src/models/Seat.js';
import Ticket from '../../backend/src/models/Ticket.js';
import User from '../../backend/src/models/User.js';

let server;
beforeAll(async () => { await startDb(); server = app(); });
afterAll(async () => { await stopDb(); });
beforeEach(async () => { await resetDb(); });

const HOUR = 60 * 60 * 1000;
const email = () => `gap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@example.com`;

async function catalogSeats({ price = 100, showStart = new Date(Date.now() + 72 * HOUR) } = {}) {
  const { show } = await createCatalog({ price, showStart, generateSeats: true });
  return { show, seats: await seatsOf(show._id) };
}

describe('FR-1.3 password boundary through registration [B]', () => {
  test.each([
    ['TC-I-10 a password of exactly 5 characters is rejected', 'abcde', 400],
    ['TC-I-11 a password of exactly 6 characters is accepted', 'abcdef', 201],
    ['TC-I-12 a password of exactly 7 characters is accepted', 'abcdefg', 201],
  ])('%s', async (_name, password, expected) => {
    const mail = email();
    const res = await request(server).post('/api/users/register').send({ name: 'Boundary', email: mail, password });
    expect(res.status).toBe(expected);
    if (expected === 400) {
      expect(res.body.message).toMatch(/at least 6 characters/);
      expect(await User.countDocuments({ email: mail })).toBe(0);
    } else {
      expect(await User.countDocuments({ email: mail })).toBe(1);
    }
  });
});

describe('FR-6.2 refund window: inside, exactly at, outside [B][MC]', () => {
  async function bookedWithStart(showStart) {
    const { show, seats } = await catalogSeats({ showStart });
    const { token, user } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);
    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);
    return { show, seats, token, user, ticketId: booking.body.ticket._id };
  }

  test('TC-I-13 one second inside the window (23 h 59 m 59 s) is refused', async () => {
    const { token, ticketId, seats } = await bookedWithStart(new Date(Date.now() + 24 * HOUR - 1000));
    const res = await request(server).post('/api/bookings/cancel').set(auth(token)).send({ ticketId }).expect(400);
    expect(res.body.message).toMatch(/24 hours/);
    expect((await Seat.findById(seats[0]._id)).status).toBe('booked');
  });

  test('TC-I-14 exactly 24 hours ahead: the stored rule accepts it (clock drift aside)', async () => {
    const { token, ticketId } = await bookedWithStart(new Date(Date.now() + 24 * HOUR + 1500));
    // +1.5 s of headroom for the request round trip: the comparison is
    // 'hoursUntilEvent < 24', so an exact boundary drifts into refusal by itself.
    const res = await request(server).post('/api/bookings/cancel').set(auth(token)).send({ ticketId });
    expect(res.status).toBe(200);
    expect(res.body.ticket.status).toBe('refunded');
  });

  test('TC-I-15 one second outside the window (24 h 0 m 1 s) is refunded', async () => {
    const { token, ticketId } = await bookedWithStart(new Date(Date.now() + 24 * HOUR + 1000));
    const res = await request(server).post('/api/bookings/cancel').set(auth(token)).send({ ticketId }).expect(200);
    expect(res.body.ticket.status).toBe('refunded');
  });
});

describe('Ticket state model, valid and invalid transitions [WF] (4.3.3)', () => {
  test('TC-I-16 pending -> booked is the payment confirmation', async () => {
    const { show, seats } = await catalogSeats();
    const { token } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);
    expect((await Ticket.findById(booking.body.ticket._id)).status).toBe('pending');
    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);
    expect((await Ticket.findById(booking.body.ticket._id)).status).toBe('booked');
  });

  test('TC-I-17 pending -> cancelled releases the seats without a payment', async () => {
    const { show, seats } = await catalogSeats();
    const { token } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);
    const res = await request(server).post('/api/bookings/cancel').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    expect(res.body.ticket.status).toBe('cancelled');
    expect((await Seat.findById(seats[0]._id)).status).toBe('available');
  });

  test('TC-I-18 invalid transition booked -> pending: a confirmed booking cannot be re-confirmed', async () => {
    const { show, seats } = await catalogSeats();
    const { token } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);
    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);

    // A second confirmation for the same booking must not move it anywhere.
    // The handler answers 500 rather than a clean 4xx; the state invariant is
    // what this case asserts, and the status code is raised as D-21.
    const again = await request(server).post('/api/bookings/confirm').set(auth(token))
      .send({ ticketId: booking.body.ticket._id });
    expect(again.status).toBeGreaterThanOrEqual(400);
    expect((await Ticket.findById(booking.body.ticket._id)).status).toBe('booked');
  });

  test('TC-I-19 invalid transition refunded -> booked: a refunded ticket cannot be re-booked', async () => {
    const { show, seats } = await catalogSeats({ showStart: new Date(Date.now() + 72 * HOUR) });
    const { token } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);
    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);
    await request(server).post('/api/bookings/cancel').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);

    const again = await request(server).post('/api/bookings/confirm').set(auth(token))
      .send({ ticketId: booking.body.ticket._id });
    expect(again.status).toBeGreaterThanOrEqual(400);
    expect((await Ticket.findById(booking.body.ticket._id)).status).toBe('refunded');
  });
});

describe('Promo decision table, the rules the catalogue left out [MC]', () => {
  async function bookingAttempt(promoCode) {
    const { show, seats } = await catalogSeats({ price: 100 });
    const { token } = await makeUserToken();
    const res = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()], promoCode,
    });
    return res;
  }

  test('TC-I-20 R2: an inactive code is refused', async () => {
    await createPromo({ code: 'OFF10', is_active: false });
    const res = await bookingAttempt('OFF10');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/expired or not active/);
    expect(await ticketCount()).toBe(0);
  });

  test('TC-I-21 R3: a code past its valid_to is refused', async () => {
    await createPromo({ code: 'OLD10', valid_to: new Date(Date.now() - 1000) });
    const res = await bookingAttempt('OLD10');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/expired or not active/);
  });

  test('TC-I-22 R3: a code before its valid_from is refused', async () => {
    await createPromo({ code: 'SOON10', valid_from: new Date(Date.now() + 60000) });
    const res = await bookingAttempt('SOON10');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/expired or not active/);
  });

  test('TC-I-23 R4: a code at its max_uses is refused', async () => {
    await createPromo({ code: 'MAX10', max_uses: 1, used_count: 1 });
    const res = await bookingAttempt('MAX10');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/expired or not active/);
  });

  test('TC-I-24 R5: a code restricted to other users is refused for this caller', async () => {
    const stranger = await makeUserToken();
    await createPromo({ code: 'VIP10', applicable_users: [stranger.user._id] });
    const res = await bookingAttempt('VIP10');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot use this promo code/);
  });

  test('TC-I-25 R7: a code with an empty user list applies to anyone', async () => {
    await createPromo({ code: 'ALL10', discount_percentage: 100 });
    const res = await bookingAttempt('ALL10');
    expect(res.status).toBe(201);
    expect(res.body.ticket.total_price).toBe(0);
  });
});

describe('Invalid transitions must fail as client errors, not server errors (D-21)', () => {
  test.failing('TC-I-26 re-confirming a booked ticket answers 4xx, not 500', async () => {
    const { show, seats } = await catalogSeats();
    const { token } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);
    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);
    // the handler tries to open a transaction on a standalone mongod and throws
    await request(server).post('/api/bookings/confirm').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(400);
  });
});
