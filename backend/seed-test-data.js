/**
 * seed-test-data.js
 * -----------------
 * Adds the data the other seed scripts leave out: one hall per venue (with a
 * visual seat map config), one future show per event, the seat documents for
 * each show, and one promo code. Safe to re-run: it wipes and rebuilds only the
 * Hall / Show / Seat / PromoCode collections.
 *
 * Usage:  node seed-test-data.js
 * Requires MONGO_URI in the environment (or in backend/.env).
 */
import mongoose from "mongoose";
import "dotenv/config";
import Venue from "./src/models/Venue.js";
import Event from "./src/models/Event.js";
import Hall from "./src/models/Hall.js";
import Show from "./src/models/Show.js";
import Seat from "./src/models/Seat.js";
import PromoCode from "./src/models/PromoCode.js";

const ROWS = 8;
const COLS = 12;
const SPACING = 36;

const rowLabel = (i) => String.fromCharCode(65 + i); // A, B, C ...

/** Build a seat map config the Angular canvas renderer understands. */
function buildSeatMapConfig() {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const label = rowLabel(r);
    const seats = [];
    for (let c = 1; c <= COLS; c++) {
      seats.push({
        id: `${label}${c}`,
        label: `${label}${c}`,
        x: (c - 1) * SPACING,
        y: 0,
        type: r === 0 ? "vip" : "standard",
        status: "available",
      });
    }
    rows.push({
      id: `row-${label}`,
      label,
      seats,
      position: { x: 0, y: r * SPACING },
      radius: 0,
      startAngle: 0,
      endAngle: 0,
      seatCount: COLS,
      rowType: "linear",
      spacing: SPACING,
    });
  }

  return {
    version: 1,
    width: (COLS - 1) * SPACING + 60,
    height: ROWS * SPACING + 140,
    stage: {
      label: "STAGE",
      position: { x: 0, y: 0 },
      dimensions: { width: (COLS - 1) * SPACING, height: 50 },
      type: "rectangle",
    },
    sections: [
      {
        id: "sec-main",
        label: "Stalls",
        position: { x: 20, y: 80 },
        dimensions: { width: (COLS - 1) * SPACING + 30, height: ROWS * SPACING },
        rows,
        type: "assigned",
      },
    ],
  };
}

/** Create the Seat documents for one show from its hall's config. */
async function createSeatsForShow(show, hall) {
  const existing = await Seat.countDocuments({ show_id: show._id });
  if (existing > 0) return existing;

  const docs = [];
  const config = hall.seat_map_config;

  if (config && Array.isArray(config.sections)) {
    for (const section of config.sections) {
      for (const row of section.rows || []) {
        for (const seat of row.seats || []) {
          docs.push({
            show_id: show._id,
            seat_config_id: seat.id,
            row: (row.position?.y ?? 0) / SPACING + 1,
            row_label: row.label,
            column: (seat.x ?? 0) / SPACING + 1,
            seat_label: seat.label,
            status: "available",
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
          row_label: rowLabel(r - 1),
          column: c,
          seat_label: `${rowLabel(r - 1)}${c}`,
          status: "available",
        });
      }
    }
  }

  if (docs.length) await Seat.insertMany(docs);
  return docs.length;
}

const run = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI is not set. Add it to backend/.env or export it.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  const venues = await Venue.find({});
  const events = await Event.find({});
  if (!venues.length || !events.length) {
    console.error("No venues/events found. Run `node seed-data.js` first.");
    process.exit(1);
  }

  await Hall.deleteMany({});
  await Show.deleteMany({});
  await Seat.deleteMany({});
  await PromoCode.deleteMany({ code: "TEST10" });
  console.log("Cleared halls, shows, seats");

  const seatMapConfig = buildSeatMapConfig();

  // One hall per venue
  const hallByVenue = {};
  for (const venue of venues) {
    const hall = await Hall.create({
      venue_id: venue._id,
      name: `${venue.name} - Main Hall`,
      total_rows: ROWS,
      total_columns: COLS,
      capacity: ROWS * COLS,
      seat_map_config: seatMapConfig,
      description: "Seeded test hall",
    });
    hallByVenue[venue._id.toString()] = hall;
  }
  console.log(`Seeded ${Object.keys(hallByVenue).length} halls`);

  // One show per event, starting 7 days from now at 20:00
  const start = new Date();
  start.setDate(start.getDate() + 7);
  start.setHours(20, 0, 0, 0);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

  let showCount = 0;
  let seatCount = 0;
  for (const event of events) {
    const venueId = event.venue_id?.toString();
    const hall = venueId ? hallByVenue[venueId] : Object.values(hallByVenue)[0];
    if (!hall) continue;

    const show = await Show.create({
      event_id: event._id,
      hall_id: hall._id,
      start_time: start,
      end_time: end,
      price: 250,
      total_seats: ROWS * COLS,
      available_seats: ROWS * COLS,
      is_active: true,
      poster_url: event.poster_url,
    });

    seatCount += await createSeatsForShow(show, hall);
    showCount++;
  }
  console.log(`Seeded ${showCount} shows and ${seatCount} seats`);

  await PromoCode.create({
    code: "TEST10",
    discount_percentage: 10,
    max_uses: 1000,
    valid_to: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    is_active: true,
  });
  console.log("Seeded promo code TEST10 (10% off)");

  await mongoose.disconnect();
  console.log("Done.");
};

run().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
