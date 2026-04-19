/**
 * Lead Validation Middleware
 * Validates lead data before database operations
 */

const validateLead = (req, res, next) => {
  const { name, phone, email, budget, status, source, preferences } = req.body;

  const errors = [];

  // Required fields
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('Lead name is required and must be a non-empty string');
  }

  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    errors.push('Phone number is required and must be a non-empty string');
  }

  // Optional fields validation
  if (email && typeof email === 'string' && email.trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      errors.push('Invalid email format');
    }
  }

  if (budget !== undefined && budget !== null && budget !== '') {
    const budgetNum = Number(budget);
    if (isNaN(budgetNum) || budgetNum < 0) {
      errors.push('Budget must be a non-negative number');
    }
  }

  if (status && !['New', 'Contacted', 'Qualified', 'Closed', 'Lost'].includes(status)) {
    errors.push('Invalid lead status');
  }

  if (source && !['manual', 'website', 'referral', 'social', 'api', 'other'].includes(source)) {
    errors.push('Invalid lead source');
  }

  // Preferences validation
  if (preferences) {
    if (preferences.propertyType && !['apartment', 'villa', 'plot', 'commercial', 'penthouse', 'any'].includes(preferences.propertyType)) {
      errors.push('Invalid property type preference');
    }

    if (preferences.minSize !== undefined && preferences.minSize !== null && preferences.minSize !== '') {
      const minSizeNum = Number(preferences.minSize);
      if (isNaN(minSizeNum) || minSizeNum < 0) {
        errors.push('Property min size must be a non-negative number');
      }
    }

    if (preferences.maxSize !== undefined && preferences.maxSize !== null && preferences.maxSize !== '') {
      const maxSizeNum = Number(preferences.maxSize);
      if (isNaN(maxSizeNum) || maxSizeNum < 0) {
        errors.push('Property max size must be a non-negative number');
      }
    }
  }

  // Return validation errors
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize and normalize data
  req.body.name = name.trim();
  req.body.phone = phone.trim();
  if (email) req.body.email = email.trim().toLowerCase();
  if (budget !== undefined && budget !== null && budget !== '') {
    req.body.budget = Number(budget);
  }

  next();
};

module.exports = { validateLead };
