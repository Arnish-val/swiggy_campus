/**
 * sponsorship/index.js
 * Combines the Campus Connect sponsorship routers; mounted at /api in index.js.
 */

const express = require('express');

const router = express.Router();
router.use(require('./profiles'));

module.exports = router;
