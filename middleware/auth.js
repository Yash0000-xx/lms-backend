const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Access Denied.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret_key_change_me');
    req.user = verified; 
    next();
  } catch (error) {
    res.status(400).json({ message: 'Invalid Token.' });
  }
};

const authorizeRole = (allowedRoles) => {
  return (req, res, next) => {
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    if (req.user && roles.includes(req.user.role)) {
      next();
    } else {
      res.status(403).json({ message: 'Access Denied.' });
    }
  };
};

// --- DIAGNOSTIC LOGS ---
console.log("DIAGNOSTIC: authorizeRole is type:", typeof authorizeRole);

module.exports = { verifyToken, authorizeRole };