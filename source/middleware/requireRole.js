// auth middleware'inden SONRA kullanılır: router.post('/x', auth, requireRole('club'), ...)
module.exports = function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this.' });
    }
    next();
  };
};
