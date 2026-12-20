/**
 * TDD cycle tests for FR-4.7 - a booking holds at most ten seats.
 * This file grows one case per cycle; each commit adds only what its cycle needs.
 */
import request from 'supertest';
import { startDb, stopDb, resetDb } from '../support/db.mjs';
import { app, auth, makeUserToken } from '../support/http.mjs';
import { createCatalog, generateSeatsForShow, seatsOf, ticketCount } from '../support/fixtures.mjs';
import Seat from '../../backend/src/models/Seat.js';
import Hall from '../../backend/src/models/Hall.js';

let server;
beforeAll(async () => { await startDb(); server = app(); });
afterAll(async () => { await stopDb(); });
beforeEach(async () => { await resetDb(); });

/** A show with exactly twelve free seats, so the eleven-seat case has something to ask for. */
async function showWith12Seats() {
  const { show } = await createCatalog({ price: 100, generateSeats: false });
  const hall = await Hall.findById(show.hall_id);
  hall.total_rows = 3;
  hall.total_columns = 4;
  hall.seat_map_config = undefined;
  await hall.save();
  await generateSeatsForShow(show, hall);
  return { show, seats: await seatsOf(show._id) };
}

test('TC-TDD-01 eleven seats are refused with the ten-seat limit message and nothing is held', async () => {
  const { show, seats } = await showWith12Seats();
  const { token, user } = await makeUserToken();
  const ids = seats.slice(0, 11).map((s) => s._id.toString());
  expect(ids.length).toBe(11);

  const res = await request(server).post('/api/bookings').set(auth(token))
    .send({ show_id: show._id.toString(), seatIds: ids });

  expect(res.status).toBe(400);
  expect(res.body.message).toMatch(/10 seats/);

  const locked = await Seat.find({ locked_by: user._id });
  expect(locked.length).toBe(0);
  expect(await ticketCount()).toBe(0);
});

test('TC-TDD-02 exactly ten seats are accepted (boundary)', async () => {
  const { show, seats } = await showWith12Seats();
  const { token } = await makeUserToken();
  const ids = seats.slice(0, 10).map((s) => s._id.toString());

  const res = await request(server).post('/api/bookings').set(auth(token))
    .send({ show_id: show._id.toString(), seatIds: ids });

  expect(res.status).toBe(201);
  expect(res.body.ticket.seats.length).toBe(10);
  expect(res.body.ticket.total_price).toBe(1000);
});

test('TC-TDD-03 the parallel seat-hold endpoint refuses eleven seats too', async () => {
  const { show, seats } = await showWith12Seats();
  const { token, user } = await makeUserToken();
  const ids = seats.slice(0, 11).map((s) => s._id.toString());

  const res = await request(server).post('/api/seat-lock/lock').set(auth(token)).send({ seatIds: ids });

  expect(res.status).toBe(400);
  expect(res.body.message).toMatch(/10 seats/);
  const held = await Seat.find({ locked_by: user._id });
  expect(held.length).toBe(0);
  expect(show._id).toBeTruthy();
});
