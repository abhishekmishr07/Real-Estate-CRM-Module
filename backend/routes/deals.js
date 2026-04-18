const express  = require('express');
const router   = express.Router();
const { getDeals, createDeal, getDeal, updateDeal, deleteDeal } = require('../controllers/dealController');
const { protect }   = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.route('/')
  .get(getDeals)
  .post(createDeal);

router.route('/:id')
  .get(getDeal)
  .put(updateDeal)
  .delete(roleCheck('admin', 'manager'), deleteDeal);

module.exports = router;
