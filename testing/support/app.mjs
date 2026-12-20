/**
 * Builds the Express application used by the integration, system and
 * acceptance suites.
 *
 * It mirrors backend/server.js exactly (same middleware order, same route
 * table) but leaves out three things that only make sense for a long-running
 * process:
 *   - httpServer.listen()   (tests bind an ephemeral port themselves)
 *   - initializeSocket()    (Socket.IO is verified separately in the BDD suite
 *                            through the notification documents it writes)
 *   - node-cron             (releaseExpiredLocks() below performs the same
 *                            update the cron job performs, so FR-3.5 can be
 *                            asserted deterministically instead of waiting)
 */
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import userRoutes from '../../backend/src/routes/userRoutes.js';
import adminRoutes from '../../backend/src/routes/adminRoutes.js';
import venueRoutes from '../../backend/src/routes/venueRoutes.js';
import hallRoutes from '../../backend/src/routes/hallRoutes.js';
import seatRoutes from '../../backend/src/routes/seatRoutes.js';
import bookingRoutes from '../../backend/src/routes/ticketRoutes.js';
import eventCategoryRoutes from '../../backend/src/routes/eventCategoryRoutes.js';
import promoCodeRoutes from '../../backend/src/routes/promoCodeRoutes.js';
import showRoutes from '../../backend/src/routes/showRoutes.js';
import seatCategoryRoutes from '../../backend/src/routes/seatCategoryRoutes.js';
import reviewRoutes from '../../backend/src/routes/reviewRoutes.js';
import paymentRoutes from '../../backend/src/routes/paymentRoutes.js';
import notificationRoutes from '../../backend/src/routes/notificationRoutes.js';
import searchHistoryRoutes from '../../backend/src/routes/searchHistoryRoutes.js';
import aiConversationRoutes from '../../backend/src/routes/aiConversationRoutes.js';
import recommendationRoutes from '../../backend/src/routes/recommendationRoutes.js';
import seatLockRoutes from '../../backend/src/routes/seatLockRoutes.js';
import analyticsRoutes from '../../backend/src/routes/analyticsRoutes.js';
import eventRoutes from '../../backend/src/routes/eventRoutes.js';
import stadiumRoutes from '../../backend/src/routes/stadiumRoutes.js';
import trainRoutes from '../../backend/src/routes/trainRoutes.js';

import { errorHandler, notFound } from '../../backend/src/middleware/errorHandler.js';
import Seat from '../../backend/src/models/Seat.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));

  // Webhook must be registered before express.json(), as in server.js.
  app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.get('/', (req, res) => {
    res.json({ message: '🎟️ Tazkarty API is running', version: '2.0.0' });
  });

  app.use('/api/users', userRoutes);
  app.use('/api/admins', adminRoutes);
  app.use('/api/venues', venueRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/halls', hallRoutes);
  app.use('/api/seats', seatRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/event-categories', eventCategoryRoutes);
  app.use('/api/promocodes', promoCodeRoutes);
  app.use('/api/shows', showRoutes);
  app.use('/api/seat-categories', seatCategoryRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/search-history', searchHistoryRoutes);
  app.use('/api/ai-conversation', aiConversationRoutes);
  app.use('/api/recommendations', recommendationRoutes);
  app.use('/api/seat-lock', seatLockRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/stadiums', stadiumRoutes);
  app.use('/api/trains', trainRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

/** Same statement as the node-cron job in backend/server.js (FR-3.5). */
export async function releaseExpiredLocks(now = new Date()) {
  return Seat.updateMany(
    { status: 'locked', locked_until: { $lt: now } },
    { $set: { status: 'available', locked_by: null, locked_until: null } }
  );
}

export async function dropDatabase() {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
  }
}
