/**
 * CSC411-TC-01 system cases TC-S-01 .. TC-S-06.
 *
 * These run against a real HTTP listener (app.listen on an ephemeral port) with
 * real fetch calls, real routing, real MongoDB documents and the real payment
 * stub - the whole deployed stack minus the browser. The browser-level steps
 * named in the catalogue (clicking the seat map, the confirmation page) were
 * exercised by hand against the running client and are not captured as
 * screenshots in this repository; the automated cases below run at HTTP level
 * and assert the same journeys through the public API.
 */
import { startDb, stopDb, resetDb } from '../support/db.mjs';
import { createApp, releaseExpiredLocks } from '../support/app.mjs';
import { makeUserToken } from '../support/http.mjs';
import { createCatalog, seatsOf } from '../support/fixtures.mjs';
import Seat from '../../backend/src/models/Seat.js';
import Event from '../../backend/src/models/Event.js';
import EventCategory from '../../backend/src/models/EventCategory.js';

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

const api = (path, opts = {}) => fetch(`${base}/api${path}`, opts);
const json = (path, opts) => api(path, opts).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
const post = (path, body, token) => json(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify(body),
});
const get = (path, token) => json(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
const HOUR = 60 * 60 * 1000;

async function catalogSeats({ price = 100, showStart = new Date(Date.now() + 72 * HOUR) } = {}) {
  const { show, event, category, venue } = await createCatalog({ price, showStart, generateSeats: true, eventTitle: 'Omar Khairat Live' });
  const seats = await seatsOf(show._id);
  return { show, event, category, venue, seats };
}

async function payFlow(token, showId, seatIds) {
  const booking = await post('/bookings', { show_id: showId, seatIds }, token);
  const session = await post('/payments/create-session', { ticketId: booking.body.ticket._id }, token);
  const confirmed = await post('/payments/confirm', { paymentIntentId: session.body.payment.transaction_id }, token);
  return { booking, session, confirmed };
}

test('TC-S-01 discovery: search, category and team filters agree with the API', async () => {
  const { event } = await catalogSeats();
  const sports = await EventCategory.create({ name: 'Sports', slug: 'sports' });
  await Event.create({
    title: 'Ahly vs Zamalek', description: 'The derby', category_id: sports._id,
    venue_id: event.venue_id, type: 'sports', duration_minutes: 90, release_date: new Date(),
    is_active: true, home_team: 'Ahly', away_team: 'Zamalek',
  });

  const search = await get('/events?search=Khairat');
  expect(search.status).toBe(200);
  expect(search.body.data.map((e) => e.title)).toEqual(['Omar Khairat Live']);
  expect(search.body.meta.total).toBe(1);

  const byCategory = await get(`/events?category=${sports._id}`);
  expect(byCategory.body.data.map((e) => e.title)).toEqual(['Ahly vs Zamalek']);

  const byTeam = await get('/events?team=Zamalek');
  expect(byTeam.body.data.map((e) => e.title)).toEqual(['Ahly vs Zamalek']);

  // the count the list screen renders equals the count the API reports
  const all = await get('/events');
  expect(all.body.meta.total).toBe(all.body.data.length);
});

test('TC-S-02 three seats selected: checkout total is three seats and a second client sees them locked', async () => {
  const { show, seats } = await catalogSeats({ price: 100 });
  const { token: a } = await makeUserToken();
  const { token: b } = await makeUserToken();
  const ids = seats.slice(0, 3).map((s) => s._id.toString());

  const booking = await post('/bookings', { show_id: show._id.toString(), seatIds: ids }, a);
  expect(booking.status).toBe(201);
  expect(booking.body.ticket.seats.length).toBe(3);
  expect(booking.body.ticket.total_price).toBe(300);
  const seconds = (new Date(booking.body.lock_expires_at).getTime() - Date.now()) / 1000;
  expect(seconds).toBeGreaterThan(250); // countdown running

  const view = await get(`/bookings/available/${show._id}`, b);
  expect(view.body.locked).toBe(3);
  expect(view.body.available).toBe(seats.length - 3);
});

test('TC-S-03 expiring the hold releases the seats for another user', async () => {
  const { show, seats } = await catalogSeats({ price: 100 });
  const { token: a } = await makeUserToken();
  const { token: b } = await makeUserToken();
  const seatId = seats[0]._id;

  await post('/bookings', { show_id: show._id.toString(), seatIds: [seatId.toString()] }, a);
  await Seat.updateOne({ _id: seatId }, { $set: { locked_until: new Date(Date.now() - 1000) } });
  await releaseExpiredLocks();

  const view = await get(`/bookings/available/${show._id}`, b);
  const seat = view.body.seats.find((s) => s._id === seatId.toString());
  expect(seat.status).toBe('available');

  const second = await post('/bookings', { show_id: show._id.toString(), seatIds: [seatId.toString()] }, b);
  expect(second.status).toBe(201);
});

test('TC-S-04 checkout completes: QR ticket, booked in My bookings, seat gone for a second user', async () => {
  const { show, seats } = await catalogSeats({ price: 100 });
  const { token: a } = await makeUserToken();
  const { token: b } = await makeUserToken();
  const ids = [seats[0]._id.toString(), seats[1]._id.toString()];

  const { confirmed } = await payFlow(a, show._id.toString(), ids);
  expect(confirmed.status).toBe(200);
  expect(confirmed.body.qr_code_url).toMatch(/^data:image\/png;base64,/);

  const mine = await get('/bookings/mine', a);
  expect(mine.body.count).toBe(1);
  expect(mine.body.tickets[0].status).toBe('booked');
  expect(mine.body.tickets[0].isPaid).toBe(true);

  const view = await get(`/bookings/available/${show._id}`, b);
  expect(view.body.booked).toBe(2);
  const attempt = await post('/bookings', { show_id: show._id.toString(), seatIds: [ids[0]] }, b);
  expect(attempt.status).toBe(400);
});

test('TC-S-05 concurrency: two clients racing for one seat, exactly one wins', async () => {
  const { show, seats } = await catalogSeats({ price: 100 });
  const { token: a } = await makeUserToken();
  const { token: b } = await makeUserToken();
  const seatId = seats[0]._id.toString();

  const [ra, rb] = await Promise.all([
    post('/bookings', { show_id: show._id.toString(), seatIds: [seatId] }, a),
    post('/bookings', { show_id: show._id.toString(), seatIds: [seatId] }, b),
  ]);

  const statuses = [ra.status, rb.status].sort();
  expect(statuses).toEqual([201, 400]);
  const seat = await Seat.findById(seatId);
  expect(seat.status).toBe('locked');
  const winner = ra.status === 201 ? ra : rb;
  expect(String(seat.locked_by)).toBe(String(winner.body.ticket.user_id));
});

test('TC-S-06 cancellation from My bookings refunds and returns the seats to sale', async () => {
  const { show, seats } = await catalogSeats({ price: 100, showStart: new Date(Date.now() + 3 * 24 * HOUR) });
  const { token: a } = await makeUserToken();
  const { token: b } = await makeUserToken();
  const ids = [seats[0]._id.toString(), seats[1]._id.toString()];

  const { booking } = await payFlow(a, show._id.toString(), ids);
  const cancel = await post('/bookings/cancel', { ticketId: booking.body.ticket._id }, a);
  expect(cancel.status).toBe(200);
  expect(cancel.body.ticket.status).toBe('refunded');

  const view = await get(`/bookings/available/${show._id}`, b);
  expect(view.body.available).toBe(seats.length);
  const again = await post('/bookings', { show_id: show._id.toString(), seatIds: [ids[0]] }, b);
  expect(again.status).toBe(201);
});
