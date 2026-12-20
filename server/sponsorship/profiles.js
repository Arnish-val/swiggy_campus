/**
 * sponsorship/profiles.js
 * Onboarding endpoints: public module config and the caller's sponsorship profile.
 * (Profile create/update and colleges arrive in Phase B.)
 */

const express = require('express');
const db = require('../db');
const config = require('../config/sponsorship');
const { requireAuth } = require('../auth');

const router = express.Router();

// GET /api/sponsorship/config — enums and helper text, so the client never hardcodes them
router.get('/sponsorship/config', (req, res) => {
  const { MATCH_WEIGHTS, MATCH_BUDGET_TOLERANCE, MATCH_LARGE_AUDIENCE, ...publicConfig } = config;
  return res.json(publicConfig);
});

/**
 * GET /api/sponsorship/me
 * customer   -> { role, organiserProfile: {...college} | null }
 * restaurant -> { role, restaurant, sponsorProfile | null }
 * verifier   -> { role }
 */
router.get('/sponsorship/me', requireAuth, async (req, res) => {
  try {
    const { id, role } = req.user;

    if (role === 'customer') {
      const result = await db.query(
        `SELECT op.club_name, op.bio, c.id AS college_id, c.name AS college_name, c.city,
                c.verification_status AS college_status
         FROM organiser_profiles op JOIN colleges c ON c.id = op.college_id
         WHERE op.user_id = $1`,
        [id]
      );
      return res.json({ role, organiserProfile: result.rows[0] || null });
    }

    if (role === 'restaurant') {
      const result = await db.query(
        `SELECT r.id, r.name, r.location, sp.budget_min, sp.budget_max, sp.preferred_categories,
                sp.preferred_cities, sp.objectives, sp.open_to_sponsorship, sp.about,
                sp.restaurant_id IS NOT NULL AS has_profile
         FROM restaurants r LEFT JOIN sponsor_profiles sp ON sp.restaurant_id = r.id
         WHERE r.owner_id = $1 LIMIT 1`,
        [id]
      );
      const row = result.rows[0];
      if (!row) return res.json({ role, restaurant: null, sponsorProfile: null });
      const { has_profile, budget_min, budget_max, preferred_categories, preferred_cities,
        objectives, open_to_sponsorship, about, ...restaurant } = row;
      return res.json({
        role,
        restaurant,
        sponsorProfile: has_profile
          ? { budget_min, budget_max, preferred_categories, preferred_cities, objectives, open_to_sponsorship, about }
          : null,
      });
    }

    return res.json({ role });
  } catch (err) {
    console.error('Sponsorship me error:', err);
    return res.status(500).json({ error: 'Failed to load sponsorship profile' });
  }
});

module.exports = router;
