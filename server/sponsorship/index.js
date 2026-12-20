/**
 * sponsorship/index.js
 * Combines the Campus Connect sponsorship routers; mounted at /api in index.js.
 */

const express = require('express');

const router = express.Router();
router.use(require('./profiles'));
router.use(require('./events').router);
router.use(require('./verification'));
router.use(require('./proposals'));
router.use(require('./notifications'));
router.use(require('./roi').router);

module.exports = router;
