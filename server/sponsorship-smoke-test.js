/**
 * sponsorship-smoke-test.js
 * End-to-end API checks for the Campus Connect sponsorship module, including
 * role/ownership access rules. Needs a database prepared with schema.sql,
 * sponsorship.sql, seed.js and seed.sponsorship.js. Cleans up the rows it creates.
 *
 * Usage: node sponsorship-smoke-test.js (part of npm test)
 */

require('dotenv').config();
const assert = require('node:assert/strict');
const express = require('express');
const db = require('./db');
const { authRouter } = require('./auth');
const sponsorshipRouter = require('./sponsorship');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  app.use('/api', sponsorshipRouter);
  return app;
}

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function runTests() {
  const server = await new Promise((resolve) => {
    const s = createApp().listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  /** Calls the API and returns { status, body }. */
  async function api(method, path, token, body) {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  }
  const login = async (email) => (await api('POST', '/auth/login', null, { email, password: 'password123' })).body.token;

  let tempUserId = null;
  let tempCollegeId = null;

  try {
    // 1. Verifier cannot be self-registered
    const badReg = await api('POST', '/auth/register', null, {
      name: 'Sneaky', email: `ci_verifier_${Date.now()}@campus.com`, password: 'password123', role: 'verifier',
    });
    assert.equal(badReg.status, 400, 'Self-registering as verifier must fail');

    // 2. New organiser onboarding
    const reg = await api('POST', '/auth/register', null, {
      name: 'CI Organiser', email: `ci_org_${Date.now()}@campus.com`, password: 'password123',
    });
    assert.equal(reg.status, 201);
    tempUserId = reg.body.user.id;
    const org = reg.body.token;

    assert.equal((await api('GET', '/sponsorship/me', org)).body.organiserProfile, null);
    const eventBody = {
      name: 'CI Coding Night', category: 'Tech', city: 'Pune', eventDate: inDays(30),
      expectedFootfall: 100, fundingNeeded: 3000, description: 'CI test event',
    };
    assert.equal((await api('POST', '/events', org, eventBody)).status, 400, 'Event needs a profile first');

    const college = await api('POST', '/colleges', org, { name: 'CI Test College', city: 'Pune' });
    assert.equal(college.status, 201);
    assert.equal(college.body.verification_status, 'PENDING');
    tempCollegeId = college.body.id;
    assert.equal((await api('POST', '/sponsorship/organiser-profile', org, { collegeId: tempCollegeId, clubName: 'CI Club' })).status, 200);

    // 3. Event create / submit rules
    assert.equal((await api('POST', '/events', org, { ...eventBody, eventDate: '2020-01-01' })).status, 400, 'Past date rejected');
    assert.equal((await api('POST', '/events', org, { ...eventBody, fundingNeeded: -5 })).status, 400, 'Negative funding rejected');
    const created = await api('POST', '/events', org, eventBody);
    assert.equal(created.status, 201);
    assert.equal(created.body.status, 'DRAFT');
    const eventId = created.body.id;

    assert.equal((await api('POST', `/events/${eventId}/submit`, org)).status, 400, 'Submit needs evidence');
    assert.equal((await api('POST', `/events/${eventId}/evidence`, org, { type: 'PHOTO', url: 'javascript:alert(1)' })).status, 400);
    assert.equal((await api('POST', `/events/${eventId}/evidence`, org, { type: 'COLLEGE_PROOF', url: 'https://example.org/proof' })).status, 201);
    const submitted = await api('POST', `/events/${eventId}/submit`, org);
    assert.equal(submitted.body.status, 'PENDING_VERIFICATION');
    assert.equal((await api('PUT', `/events/${eventId}`, org, eventBody)).status, 400, 'Pending events are locked');

    // 4. Access control before verification
    const student = await login('student@campus.com');
    const smallCafe = await login('owner5@campus.com'); // Chai & Chill, ₹1,000-5,000
    const bigSponsor = await login('owner1@campus.com'); // Biryani Junction, ₹20,000-80,000
    const verifier = await login('verifier@campus.com');

    assert.equal((await api('GET', `/events/${eventId}`, student)).status, 404, 'Other organisers cannot see a pending event');
    assert.equal((await api('PUT', `/events/${eventId}`, student, eventBody)).status, 404, 'Other organisers cannot edit it');
    assert.equal((await api('GET', `/events/${eventId}`, smallCafe)).status, 404, 'Restaurants cannot see unverified events');
    assert.equal((await api('GET', '/verification/queue', student)).status, 403, 'Only verifiers see the queue');
    assert.equal((await api('GET', '/events', student)).status, 403, 'Marketplace is for restaurants');

    // 5. Verification
    const queue = await api('GET', '/verification/queue', verifier);
    assert.ok(queue.body.events.some((e) => e.id === eventId && e.evidence.length === 1));
    assert.equal((await api('POST', `/events/${eventId}/verify`, verifier, { approve: true })).status, 400, 'College must be verified first');
    assert.equal((await api('POST', `/events/${eventId}/verify`, verifier, { approve: false })).status, 400, 'Rejection needs a note');
    assert.equal((await api('POST', `/colleges/${tempCollegeId}/verify`, verifier, { approve: true })).status, 200);
    const verified = await api('POST', `/events/${eventId}/verify`, verifier, { approve: true, verifiedRegistrations: 90 });
    assert.equal(verified.body.status, 'VERIFIED');
    const note = await db.query('SELECT title FROM notifications WHERE user_id = $1', [tempUserId]);
    assert.ok(note.rows.some((n) => n.title.includes('verified')), 'Organiser is notified');

    // 6. Discovery and budget fit
    const smallList = await api('GET', '/events', smallCafe);
    const mine = smallList.body.events.find((e) => e.id === eventId);
    assert.ok(mine, 'A ₹1k-5k sponsor sees the ₹3,000 event');
    assert.ok(mine.match.score > 0 && mine.match.reasons.some((r) => r.startsWith('Fits')));
    assert.ok(smallList.body.events.every((e) => e.fits_budget), '"Fits my budget" is on by default');
    assert.ok(smallList.body.events.length >= 2, 'Small sponsors still have viable options');

    assert.ok(!(await api('GET', '/events', bigSponsor)).body.events.some((e) => e.id === eventId), 'Out-of-range event hidden by default');
    assert.ok((await api('GET', '/events?fitsBudget=false', bigSponsor)).body.events.some((e) => e.id === eventId));

    const detail = await api('GET', `/events/${eventId}`, smallCafe);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.verified_registrations, 90);
    assert.equal(detail.body.expected_footfall, 100, 'Estimate and verified count are kept apart');
    assert.equal((await api('GET', `/events/${eventId}/evidence`, smallCafe)).body.length, 0, 'Unreviewed evidence hidden from sponsors');
    assert.equal((await api('GET', `/events/${eventId}/evidence`, org)).body.length, 1);

    // 7. Sponsor discovery for students
    const sponsors = await api('GET', `/sponsors?eventId=${eventId}&budgetFits=true`, org);
    assert.equal(sponsors.status, 200);
    assert.ok(sponsors.body.some((s) => s.name === 'Chai & Chill'));
    assert.ok(sponsors.body.every((s) => s.fits_budget));
    assert.equal((await api('GET', `/sponsors?eventId=${eventId}`, student)).status, 404, 'Cannot score against others\' events');

    // 8. Sponsor profile rules
    assert.equal((await api('PUT', '/sponsorship/sponsor-profile', org, { budgetMin: 0, budgetMax: 1 })).status, 403);
    assert.equal((await api('PUT', '/sponsorship/sponsor-profile', smallCafe, { budgetMin: 5000, budgetMax: 1000 })).status, 400);

    console.log('All sponsorship API smoke tests passed!');
  } finally {
    if (tempUserId) {
      await db.query('DELETE FROM events WHERE organiser_id = $1', [tempUserId]);
      await db.query('DELETE FROM users WHERE id = $1', [tempUserId]);
    }
    if (tempCollegeId) await db.query('DELETE FROM colleges WHERE id = $1', [tempCollegeId]);
    await db.pool.end();
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Sponsorship smoke test failed:', err);
  process.exit(1);
});
