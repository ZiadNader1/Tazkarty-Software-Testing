/**
 * CSC411-TC-01 acceptance cases TC-A-01 .. TC-A-03.
 * Written as Given-When-Then at the level of what a visitor observes.
 */
import { startDb, stopDb, resetDb } from '../support/db.mjs';
import { createApp, releaseExpiredLocks } from '../support/app.mjs';
import { makeUserToken } from '../support/http.mjs';
import { createCatalog, seatsOf } from '../support/fixtures.mjs';
import Seat from '../../backend/src/models/Seat.js';
import Payment from '../../backend/src/models/Payment.js';

let server, base;
beforeAll(async () => {
  await startDb();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
  await new Promise((r) => server.close(r));
  await stopDb();
});
beforeEach(async () => { await resetDb(); });

const post = (path, body, token) => fetch(`${base}/api${path}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body),
}).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
const get = (path, token) => fetch(`${base}/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  .then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

test('TC-A-01 Given two free adjacent seats, when a visitor registers, selects both and pays, then a QR ticket is in My bookings and nobody else can take the seats', async () => {
  const { show } = await createCatalog({ price: 150, generateSeats: true });
  const seats = await seatsOf(show._id);
  const ids = [seats[0]._id.toString(), seats[1]._id.toString()];

  // when: a new visitor registers and signs in
  const email = `visitor_${Date.now()}@example.com`;
  const registered = await post('/users/register', { name: 'Visitor', email, password: 'secret123' });
  expect(registered.status).toBe(201);
  const login = await post('/users/login', { email, password: 'secret123' });
  expect(login.status).toBe(200);
  const token = login.body.token;

  // and selects both seats and pays
  const booking = await post('/bookings', { show_id: show._id.toString(), seatIds: ids }, token);
  expect(booking.status).toBe(201);
  const session = await post('/payments/create-session', { ticketId: booking.body.ticket._id }, token);
  const confirmed = await post('/payments/confirm', { paymentIntentId: session.body.payment.transaction_id }, token);
  expect(confirmed.status).toBe(200);

  // then the visitor sees a QR ticket in My bookings
  const mine = await get('/bookings/mine', token);
  const ticket = mine.body.tickets.find((t) => t._id === booking.body.ticket._id);
  expect(ticket.status).toBe('booked');
  expect(ticket.isPaid).toBe(true);
  expect(ticket.qr_code_url).toMatch(/^data:image\/png;base64,/);

  // and the seats are no longer offered to anyone else
  const other = await makeUserToken();
  const view = await get(`/bookings/available/${show._id}`, other.token);
  const statuses = view.body.seats.filter((s) => ids.includes(s._id)).map((s) => s.status);
  expect(statuses).toEqual(['booked', 'booked']);
  const attempt = await post('/bookings', { show_id: show._id.toString(), seatIds: [ids[0]] }, other.token);
  expect(attempt.status).toBe(400);
});

test('TC-A-02 Given a visitor who left the payment page, when five minutes pass, then the seats are offered again and no charge exists', async () => {
  const { show } = await createCatalog({ price: 100, generateSeats: true });
  const seats = await seatsOf(show._id);
  const { token, user } = await makeUserToken();
  const ids = [seats[0]._id.toString()];

  // given: the visitor selected a seat and abandoned checkout
  const booking = await post('/bookings', { show_id: show._id.toString(), seatIds: ids }, token);
  expect(booking.status).toBe(201);

  // when: five minutes pass (the hold is set to have expired, then the cron query runs)
  await Seat.updateMany({ _id: { $in: seats.slice(0, 1).map((s) => s._id) } }, { $set: { locked_until: new Date(Date.now() - 1000) } });
  await releaseExpiredLocks();

  // then the seats are offered again to other visitors
  const other = await makeUserToken();
  const view = await get(`/bookings/available/${show._id}`, other.token);
  const seat = view.body.seats.find((s) => s._id === ids[0]);
  expect(seat.status).toBe('available');
  const take = await post('/bookings', { show_id: show._id.toString(), seatIds: ids }, other.token);
  expect(take.status).toBe(201);

  // and no payment for the abandoned booking ever reached a paid state
  const abandoned = await Payment.find({ user_id: user._id });
  expect(abandoned.every((p) => p.status !== 'paid')).toBe(true);
});

test('TC-A-03 Given a paid booking more than 24 h away it refunds on cancel; inside 24 h the system refuses and names the rule', async () => {
  const HOUR = 60 * 60 * 1000;
  const far = await createCatalog({ price: 100, showStart: new Date(Date.now() + 72 * HOUR), generateSeats: true });
  const farSeats = await seatsOf(far.show._id);
  const { token } = await makeUserToken();

  const booking = await post('/bookings', { show_id: far.show._id.toString(), seatIds: [farSeats[0]._id.toString()] }, token);
  const session = await post('/payments/create-session', { ticketId: booking.body.ticket._id }, token);
  await post('/payments/confirm', { paymentIntentId: session.body.payment.transaction_id }, token);

  // when the visitor cancels, then the booking is refunded and the seat returns to sale
  const cancel = await post('/bookings/cancel', { ticketId: booking.body.ticket._id }, token);
  expect(cancel.status).toBe(200);
  expect(cancel.body.ticket.status).toBe('refunded');
  const released = await Seat.findById(farSeats[0]._id);
  expect(released.status).toBe('available');

  // and given a booking inside 24 hours, the system refuses and explains why
  const near = await createCatalog({ price: 100, showStart: new Date(Date.now() + 23 * HOUR), generateSeats: true });
  const nearSeats = await seatsOf(near.show._id);
  const b2 = await post('/bookings', { show_id: near.show._id.toString(), seatIds: [nearSeats[0]._id.toString()] }, token);
  const s2 = await post('/payments/create-session', { ticketId: b2.body.ticket._id }, token);
  await post('/payments/confirm', { paymentIntentId: s2.body.payment.transaction_id }, token);
  const refused = await post('/bookings/cancel', { ticketId: b2.body.ticket._id }, token);
  expect(refused.status).toBe(400);
  expect(refused.body.message).toMatch(/24 hours/);
});
