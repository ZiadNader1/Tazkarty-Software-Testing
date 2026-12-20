/**
 * HTTP helpers shared by the integration, system and acceptance suites.
 *
 * `makeUserToken` creates the user document directly and signs a token, so a
 * suite that needs twenty authenticated requests does not spend the login
 * rate-limit budget (5 attempts per IP per 15 minutes, FR-1.7). Only the tests
 * that verify login itself go through POST /api/users/login.
 */
import request from 'supertest';
import jwt from 'jsonwebtoken';

import { createApp } from './app.mjs';
import { createUser, createAdmin } from './fixtures.mjs';

export function app() {
  return createApp();
}

export function tokenFor(user) {
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

export async function makeUserToken({ email, role = 'user' } = {}) {
  const user = role === 'admin'
    ? await createAdmin({ email: email || `admin_${Date.now()}@example.com` })
    : await createUser({ email: email || `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@example.com` });
  return { token: tokenFor(user), user };
}

/** Registers and logs in through the public API (uses the login rate limiter). */
export async function registerAndLogin(server, { email, password = 'secret123', name = 'Test User' } = {}) {
  const mail = email || `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}@example.com`;
  await request(server).post('/api/users/register').send({ name, email: mail, password }).expect(201);
  const login = await request(server).post('/api/users/login').send({ email: mail, password }).expect(200);
  return { token: login.body.token, email: mail, userId: login.body.user.id };
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });
