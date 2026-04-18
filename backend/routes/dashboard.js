const express  = require('express');
const router   = express.Router();
const { getStats, getAgentPerformance } = require('../controllers/dashboardController');
const { protect }   = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.get('/stats',             getStats);
router.get('/agent-performance', roleCheck('admin', 'manager'), getAgentPerformance);

module.exports = router;
