/**
 * CSC411-TC-01 integration cases TC-I-01 .. TC-I-09.
 * Real Express routes against real MongoDB documents (mongodb-memory-server).
 */
import request from 'supertest';
import { startDb, stopDb, resetDb } from '../support/db.mjs';
import { app, auth, makeUserToken } from '../support/http.mjs';
import { createCatalog, createPromo, seatsOf, ticketCount } from '../support/fixtures.mjs';
import Seat from '../../backend/src/models/Seat.js';
import Ticket from '../../backend/src/models/Ticket.js';
import Payment from '../../backend/src/models/Payment.js';
import Notification from '../../backend/src/models/Notification.js';
import PromoCode from '../../backend/src/models/PromoCode.js';
import User from '../../backend/src/models/User.js';

let server;
beforeAll(async () => { await startDb(); server = app(); });
afterAll(async () => { await stopDb(); });
beforeEach(async () => { await resetDb(); });

const HOUR = 60 * 60 * 1000;
const email = () => `u_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@example.com`;

async function catalogWithSeats({ price = 100, showStart = new Date(Date.now() + 72 * HOUR) } = {}) {
  const { show } = await createCatalog({ price, showStart, generateSeats: true });
  const seats = await seatsOf(show._id);
  return { show, seats };
}

describe('TC-I-01 registration duplicate (FR-1.2)', () => {
  test('TC-I-01 POST /api/users/register twice with the same email: second is 400, one user stored', async () => {
    const mail = email();
    await request(server).post('/api/users/register').send({ name: 'A', email: mail, password: 'secret123' }).expect(201);
    const second = await request(server).post('/api/users/register').send({ name: 'B', email: mail, password: 'secret123' }).expect(400);
    expect(second.body.message).toMatch(/Email already exists/);
    expect(await User.countDocuments({ email: mail })).toBe(1);
  });
});

describe('TC-I-02 booking creation, state S1 and data assertions (FR-3.3, FR-4.1)', () => {
  test('TC-I-02 POST /api/bookings locks two seats for 5 minutes and stores a 200 pending booking', async () => {
    const { show, seats } = await catalogWithSeats({ price: 100 });
    const { token, user } = await makeUserToken();
    const before = Date.now();
    const res = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(),
      seatIds: [seats[0]._id.toString(), seats[1]._id.toString()],
    }).expect(201);

    expect(res.body.ticket.status).toBe('pending');
    expect(res.body.ticket.price_per_seat).toBe(100);
    expect(res.body.ticket.total_price).toBe(200);
    expect(res.body.payment.status).toBe('pending');
    expect(res.body.payment.amount).toBe(200);

    const locked = await Seat.find({ _id: { $in: [seats[0]._id, seats[1]._id] } });
    expect(locked.every((s) => s.status === 'locked')).toBe(true);
    expect(locked.every((s) => String(s.locked_by) === String(user._id))).toBe(true);
    const minutes = (new Date(locked[0].locked_until).getTime() - before) / 60000;
    expect(minutes).toBeGreaterThan(4.5);
    expect(minutes).toBeLessThan(5.5);
  });
});

describe('TC-I-03 failure path of the lock (FR-3.4)', () => {
  test('TC-I-03 one seat already booked: 400 naming it, the other seat is not left locked, no ticket', async () => {
    const { show, seats } = await catalogWithSeats();
    const { token, user } = await makeUserToken();
    await Seat.updateOne({ _id: seats[1]._id }, { $set: { status: 'booked' } });

    const res = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(),
      seatIds: [seats[0]._id.toString(), seats[1]._id.toString()],
    }).expect(400);

    expect(res.body.message).toContain(seats[1]._id.toString());
    const first = await Seat.findById(seats[0]._id);
    expect(first.status).toBe('available');
    expect(String(first.locked_by || '') === String(user._id)).toBe(false);
    expect(await ticketCount()).toBe(0);
  });
});

describe('TC-I-04 promo decision table R1 and R6 (FR-4.2, FR-4.5)', () => {
  test('TC-I-04 SAVE20, save20 succeed at 80 percent of gross; NOPE20 returns 400 and creates no ticket', async () => {
    await createPromo({ code: 'SAVE20', discount_percentage: 20 });
    const { show, seats } = await catalogWithSeats({ price: 100 });
    const { token } = await makeUserToken();

    const upper = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()], promoCode: 'SAVE20',
    }).expect(201);
    expect(upper.body.ticket.total_price).toBe(80);

    const lower = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[1]._id.toString()], promoCode: 'save20',
    }).expect(201);
    expect(lower.body.ticket.total_price).toBe(80);

    const before = await ticketCount();
    const bad = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[2]._id.toString()], promoCode: 'NOPE20',
    }).expect(400);
    expect(bad.body.message).toMatch(/Invalid promo code/);
    expect(await ticketCount()).toBe(before);
  });
});

describe('TC-I-05 payment confirmation (FR-5.3)', () => {
  test('TC-I-05 create-session then confirm: seats booked, ticket paid with QR, payment paid, notification, used_count +1', async () => {
    const promo = await createPromo({ code: 'CNT20', discount_percentage: 20 });
    const { show, seats } = await catalogWithSeats({ price: 100 });
    const { token, user } = await makeUserToken();

    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()], promoCode: 'CNT20',
    }).expect(201);
    expect((await PromoCode.findById(promo._id)).used_count).toBe(0);

    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    const confirmed = await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);

    expect(confirmed.body.ticket.status).toBe('booked');
    expect(confirmed.body.ticket.isPaid).toBe(true);
    expect(confirmed.body.qr_code_url).toMatch(/^data:image\/png;base64,/);

    const seat = await Seat.findById(seats[0]._id);
    expect(seat.status).toBe('booked');
    expect(seat.locked_by).toBeNull();
    expect(seat.locked_until).toBeNull();

    const payment = await Payment.findOne({ ticket_id: booking.body.ticket._id });
    expect(payment.status).toBe('paid');
    expect(await Notification.countDocuments({ user_id: user._id })).toBe(1);
    expect((await PromoCode.findById(promo._id)).used_count).toBe(1);
  });
});

describe('TC-I-06 / TC-I-07 refund window boundaries (FR-6.2)', () => {
  async function booked({ hoursAhead }) {
    const { show, seats } = await catalogWithSeats({ price: 100, showStart: new Date(Date.now() + hoursAhead * HOUR) });
    const { token, user } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(token)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString(), seats[1]._id.toString()],
    }).expect(201);
    const session = await request(server).post('/api/payments/create-session').set(auth(token))
      .send({ ticketId: booking.body.ticket._id }).expect(200);
    await request(server).post('/api/payments/confirm').set(auth(token))
      .send({ paymentIntentId: session.body.payment.transaction_id }).expect(200);
    return { show, seats, token, user, ticketId: booking.body.ticket._id };
  }

  test('TC-I-06 show starts 24 h + 2 s ahead: cancel refunds, seats released, notification stored', async () => {
    const { show, seats, token, user, ticketId } = await booked({ hoursAhead: 24 + 2 / 3600 });
    const res = await request(server).post('/api/bookings/cancel').set(auth(token)).send({ ticketId }).expect(200);
    expect(res.body.ticket.status).toBe('refunded');
    const released = await Seat.find({ _id: { $in: [seats[0]._id, seats[1]._id] } });
    expect(released.every((s) => s.status === 'available' && s.locked_by === null && s.locked_until === null)).toBe(true);
    expect(await Notification.countDocuments({ user_id: user._id, title: /Cancelled/ })).toBe(1);
    expect(show._id).toBeTruthy();
  });

  test('TC-I-07 show starts 24 h - 2 s ahead: cancel is refused with the 24-hour message, nothing changes', async () => {
    const { seats, token, ticketId } = await booked({ hoursAhead: 24 - 2 / 3600 });
    const res = await request(server).post('/api/bookings/cancel').set(auth(token)).send({ ticketId }).expect(400);
    expect(res.body.message).toMatch(/Refunds are only allowed at least 24 hours before the event\./);
    expect((await Ticket.findById(ticketId)).status).toBe('booked');
    const still = await Seat.find({ _id: { $in: [seats[0]._id, seats[1]._id] } });
    expect(still.every((s) => s.status === 'booked')).toBe(true);
  });
});

describe('TC-I-08 malformed search pattern (FR-2.2, from SA-02)', () => {
  // Expected per the catalogue: 400 with a validation message, no server error.
  // The code passes the string straight into a RegExp, so it answers 500.
  test.failing('TC-I-08 GET /api/events?search=( returns 400 instead of a server error', async () => {
    await catalogWithSeats();
    await request(server).get('/api/events?search=(').expect(400);
  });
});

describe('TC-I-09 booking read access control (FR-5.5)', () => {
  test('TC-I-09 user_a reading user_b\'s booking gets 404 with no booking data', async () => {
    const { show, seats } = await catalogWithSeats();
    const { token: tokenB } = await makeUserToken();
    const booking = await request(server).post('/api/bookings').set(auth(tokenB)).send({
      show_id: show._id.toString(), seatIds: [seats[0]._id.toString()],
    }).expect(201);

    const { token: tokenA } = await makeUserToken();
    const res = await request(server).get(`/api/bookings/${booking.body.ticket._id}`).set(auth(tokenA)).expect(404);
    expect(res.body.ticket).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain(booking.body.ticket._id);
  });
});
