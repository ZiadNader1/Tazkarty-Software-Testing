/**
 * Deterministic fixtures for the Tazkarty SUT.
 *
 * The hall geometry is fixed (4 rows x 5 columns, plus a seat-map config), so
 * the seats the API generates lazily on the first availability call are always
 * the same. FR-3.2 covers both generation paths: `seatMapConfig: true` uses the
 * configured layout, `seatMapConfig: false` uses total_rows x total_columns.
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import User from '../../backend/src/models/User.js';
import Venue from '../../backend/src/models/Venue.js';
import EventCategory from '../../backend/src/models/EventCategory.js';
import Event from '../../backend/src/models/Event.js';
import Hall from '../../backend/src/models/Hall.js';
import Show from '../../backend/src/models/Show.js';
import Seat from '../../backend/src/models/Seat.js';
import PromoCode from '../../backend/src/models/PromoCode.js';
import Ticket from '../../backend/src/models/Ticket.js';
import Payment from '../../backend/src/models/Payment.js';

export const ROWS = 4;
export const COLS = 5;
export const SEATS = ROWS * COLS; // 20

export const PASSWORD = 'secret123';

export function seatMapConfig() {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const label = String.fromCharCode(65 + r);
    const seats = [];
    for (let c = 1; c <= COLS; c++) {
      seats.push({ id: `${label}${c}`, label: `${label}${c}`, x: (c - 1) * 36, y: 0, type: 'standard', status: 'available' });
    }
    rows.push({
      id: `row-${label}`,
      label,
      seats,
      position: { x: 0, y: r * 36 },
      radius: 0,
      startAngle: 0,
      endAngle: 0,
      seatCount: COLS,
      rowType: 'linear',
      spacing: 36,
    });
  }
  return {
    version: 1,
    width: 220,
    height: 200,
    stage: { label: 'STAGE', position: { x: 0, y: 0 }, dimensions: { width: 180, height: 40 }, type: 'rectangle' },
    sections: [
      {
        id: 'sec-main',
        label: 'Stalls',
        position: { x: 20, y: 60 },
        dimensions: { width: 200, height: 160 },
        rows,
        type: 'assigned',
      },
    ],
  };
}

export async function createUser({ email = 'user@example.com', name = 'Test User', role = 'user', password = PASSWORD } = {}) {
  const hash = await bcrypt.hash(password, 4); // low cost: fixtures only
  return User.create({ name, email, password: hash, role, isEmailVerified: true });
}

export async function createAdmin({ email = 'admin@example.com' } = {}) {
  return createUser({ email, name: 'Admin User', role: 'admin' });
}

/**
 * Builds the catalog chain the booking module depends on:
 * venue -> category -> event -> hall -> show.
 */
export async function createCatalog({
  showStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  price = 250,
  withSeatMap = true,
  eventTitle = 'Omar Khairat Live',
  eventType = 'concert',
  isActive = true,
  generateSeats = false,
} = {}) {
  const venue = await Venue.create({
    name: `Cairo Opera House ${Math.random().toString(36).slice(2, 7)}`,
    location: 'Zamalek, Cairo',
    city: 'Cairo',
    capacity: 1200,
    is_active: true,
  });

  const category = await EventCategory.create({
    name: `Music ${Math.random().toString(36).slice(2, 7)}`,
    slug: `music-${Math.random().toString(36).slice(2, 7)}`,
  });

  const event = await Event.create({
    title: eventTitle,
    description: 'A magical night with the legendary composer.',
    category_id: category._id,
    venue_id: venue._id,
    type: eventType,
    duration_minutes: 120,
    release_date: showStart,
    is_active: isActive,
  });

  const hall = await Hall.create({
    venue_id: venue._id,
    name: 'Main Hall',
    total_rows: ROWS,
    total_columns: COLS,
    capacity: SEATS,
    seat_map_config: withSeatMap ? seatMapConfig() : undefined,
  });

  const show = await Show.create({
    event_id: event._id,
    hall_id: hall._id,
    start_time: showStart,
    end_time: new Date(showStart.getTime() + 2 * 60 * 60 * 1000),
    price,
    total_seats: SEATS,
    available_seats: SEATS,
    is_active: true,
  });

  if (generateSeats) {
    await generateSeatsForShow(show, hall);
  }

  return { venue, category, event, hall, show };
}

/** Mirrors the lazy generation in bookingController.getAvailableSeats. */
export async function generateSeatsForShow(show, hall) {
  const docs = [];
  const config = hall.seat_map_config;
  if (config && Array.isArray(config.sections)) {
    for (const section of config.sections) {
      for (const row of section.rows || []) {
        for (const seat of row.seats || []) {
          docs.push({
            show_id: show._id,
            seat_config_id: seat.id,
            row: (row.position?.y ?? 0) / 36 + 1,
            row_label: row.label,
            column: (seat.x ?? 0) / 36 + 1,
            seat_label: seat.label,
            status: 'available',
          });
        }
      }
    }
  } else {
    for (let r = 1; r <= hall.total_rows; r++) {
      for (let c = 1; c <= hall.total_columns; c++) {
        docs.push({
          show_id: show._id,
          row: r,
          row_label: String.fromCharCode(64 + r),
          column: c,
          seat_label: String(c),
          status: 'available',
        });
      }
    }
  }
  return Seat.insertMany(docs);
}

export async function createPromo(overrides = {}) {
  return PromoCode.create({
    code: 'TEST10',
    discount_percentage: 10,
    max_uses: 100,
    valid_to: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    is_active: true,
    ...overrides,
  });
}

/** Reads back the seat documents for a show, in row/column order. */
export async function seatsOf(showId) {
  return Seat.find({ show_id: showId }).sort({ row: 1, column: 1 });
}

export async function ticketCount() {
  return Ticket.countDocuments({});
}

export async function paymentCount() {
  return Payment.countDocuments({});
}

export function objectId() {
  return new mongoose.Types.ObjectId();
}
