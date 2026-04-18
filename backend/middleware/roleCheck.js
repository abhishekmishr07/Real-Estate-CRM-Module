/**
 * Role-based access control middleware factory.
 * Usage: roleCheck('admin', 'manager')
 */
const roleCheck = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. This action requires role: ${allowedRoles.join(' or ')}`
      });
    }
    next();
  };
};

module.exports = { roleCheck };
