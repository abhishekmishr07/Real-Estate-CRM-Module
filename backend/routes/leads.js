const express  = require('express');
const router   = express.Router();
const { getLeads, createLead, getLead, updateLead, deleteLead, assignLead } = require('../controllers/leadController');
const { protect }      = require('../middleware/auth');
const { roleCheck }    = require('../middleware/roleCheck');
const { validateLead } = require('../middleware/validateLead');

router.use(protect);

router.route('/')
  .get(getLeads)
  .post(validateLead, createLead);

router.route('/:id')
  .get(getLead)
  .put(validateLead, updateLead)
  .delete(roleCheck('admin', 'manager'), deleteLead);

router.put('/:id/assign', roleCheck('admin', 'manager'), assignLead);

module.exports = router;
