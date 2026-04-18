const express  = require('express');
const router   = express.Router();
const { getProperties, createProperty, getProperty, updateProperty, deleteProperty, getRecommendations } = require('../controllers/propertyController');
const { protect }   = require('../middleware/auth');
const { roleCheck } = require('../middleware/roleCheck');

router.use(protect);

router.get('/recommendations', getRecommendations);

router.route('/')
  .get(getProperties)
  .post(createProperty);

router.route('/:id')
  .get(getProperty)
  .put(updateProperty)
  .delete(roleCheck('admin', 'manager'), deleteProperty);

module.exports = router;
