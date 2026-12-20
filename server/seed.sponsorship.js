/**
 * seed.sponsorship.js
 * Idempotent demo data for the Campus Connect sponsorship module. Run AFTER seed.js
 * (it reuses the seeded student and restaurant owners). Safe to run repeatedly.
 * Phase A: verifier, colleges, organiser profiles, sponsor budgets.
 * Events, proposals, agreements and DEMO_SAMPLE metrics are added in later phases.
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./db');

const DEMO_PASSWORD = 'password123';

const COLLEGES = [
  { key: 'coep', name: 'College of Engineering Pune', city: 'Pune', location: 'Shivajinagar', verified: true },
  { key: 'iitb', name: 'IIT Bombay', city: 'Mumbai', location: 'Powai', verified: true },
  { key: 'nitk', name: 'NIT Karnataka', city: 'Surathkal', location: 'NH 66', verified: false },
];

// student@campus.com already exists (seed.js); the other two are created here.
const ORGANISERS = [
  { email: 'student@campus.com', name: 'Aarav Sharma', college: 'coep', club: 'Cultural Committee', bio: 'We run Mind Spark, the annual cultural fest.' },
  { email: 'ananya@campus.com', name: 'Ananya Iyer', college: 'iitb', club: 'Tech Club', bio: 'Hackathons and robotics workshops.' },
  { email: 'kabir@campus.com', name: 'Kabir Singh', college: 'nitk', club: 'Sports Council', bio: 'Inter-college football and athletics.' },
];

// Varied budgets so discovery has small, mid and large sponsors.
const SPONSORS = [
  { owner: 'owner1@campus.com', min: 20000, max: 80000, categories: ['Fest', 'Cultural'], cities: ['Pune', 'Mumbai'], objectives: ['AWARENESS', 'SALES'], about: 'Big on fests: we bring a live biryani counter.' },
  { owner: 'owner2@campus.com', min: 5000, max: 20000, categories: ['Tech', 'Workshop'], cities: ['Pune'], objectives: ['ACQUISITION', 'REPEAT'], about: 'Breakfast partner for hackathons.' },
  { owner: 'owner3@campus.com', min: 3000, max: 15000, categories: ['Cultural', 'Fest'], cities: ['Mumbai', 'Pune'], objectives: ['ACQUISITION'], about: 'Momos for every late-night rehearsal.' },
  { owner: 'owner4@campus.com', min: 8000, max: 30000, categories: ['Sports', 'Fest'], cities: ['Surathkal', 'Pune'], objectives: ['SALES', 'AWARENESS'], about: 'Pizza for the whole squad.' },
  { owner: 'owner5@campus.com', min: 1000, max: 5000, categories: ['Workshop', 'Tech', 'Cultural'], cities: ['Pune'], objectives: ['ACQUISITION', 'REPEAT'], about: 'Small cafe, big on students. Coupons and chai.' },
];

const SPONSORSHIP_TABLES =
  'notifications, reviews, campaign_metrics, campaigns, deliverable_evidence, deliverables, agreements, ' +
  'offer_versions, proposals, sponsorship_packages, event_evidence, events, sponsor_profiles, ' +
  'organiser_profiles, colleges';

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(`TRUNCATE TABLE ${SPONSORSHIP_TABLES} RESTART IDENTITY CASCADE`);

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const upsertUser = async (name, email, role) => {
      const result = await client.query(
        `INSERT INTO users (name, email, phone, password_hash, role)
         VALUES ($1, $2, '9000000000', $3, $4)
         ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role
         RETURNING id`,
        [name, email, passwordHash, role]
      );
      return result.rows[0].id;
    };

    const verifierId = await upsertUser('Swiggy Reviewer', 'verifier@campus.com', 'verifier');

    const collegeIds = {};
    for (const c of COLLEGES) {
      const result = await client.query(
        `INSERT INTO colleges (name, city, location, verification_status, verified_by, verified_at)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [c.name, c.city, c.location, c.verified ? 'VERIFIED' : 'PENDING',
          c.verified ? verifierId : null, c.verified ? new Date() : null]
      );
      collegeIds[c.key] = result.rows[0].id;
    }

    for (const o of ORGANISERS) {
      const userId = await upsertUser(o.name, o.email, 'customer');
      await client.query(
        'INSERT INTO organiser_profiles (user_id, college_id, club_name, bio) VALUES ($1, $2, $3, $4)',
        [userId, collegeIds[o.college], o.club, o.bio]
      );
    }

    for (const s of SPONSORS) {
      const result = await client.query(
        `INSERT INTO sponsor_profiles
           (restaurant_id, budget_min, budget_max, preferred_categories, preferred_cities, objectives, about)
         SELECT r.id, $2, $3, $4, $5, $6, $7
         FROM restaurants r JOIN users u ON u.id = r.owner_id WHERE u.email = $1`,
        [s.owner, s.min, s.max, s.categories, s.cities, s.objectives, s.about]
      );
      if (result.rowCount !== 1) throw new Error(`Restaurant for ${s.owner} not found. Run seed.js first.`);
    }

    await client.query('COMMIT');

    console.log('\nSponsorship demo data seeded!\n');
    console.log('--- Campus Connect logins (password for all: password123) ---');
    console.log('Verifier          : verifier@campus.com');
    ORGANISERS.forEach((o) => console.log(`Student organiser : ${o.email}  (${o.club})`));
    console.log('Small sponsor     : owner5@campus.com  (Chai & Chill, Rs 1,000-5,000)');
    console.log('Large sponsor     : owner1@campus.com  (Biryani Junction, Rs 20,000-80,000)');
    console.log('--------------------------------------------------------------\n');
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '42P01') {
      console.error('Sponsorship tables missing. Run sponsorship.sql first (psql -f sponsorship.sql).');
    } else {
      console.error('Sponsorship seed failed:', err);
    }
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
