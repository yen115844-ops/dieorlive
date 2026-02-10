const admin = require('../config/firebase');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split('Bearer ')[1];
    
    let user = null;
    let tokenId = null;

    // Thử verify JWT token của backend trước
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      tokenId = decoded.tokenId;
      
      // Kiểm tra session có còn active không
      const session = await Session.findByTokenId(tokenId);
      if (!session) {
        return res.status(401).json({ error: 'Session expired or logged out' });
      }
      
      // Cập nhật last_used_at
      await Session.updateLastUsed(tokenId);
      
      user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(401).json({ error: 'User not found' });
      }
      
      req.user = user;
      req.tokenId = tokenId;
      req.isBackendToken = true;
      return next();
    } catch (jwtError) {
      // JWT không hợp lệ, thử Firebase token
    }

    // Verify Firebase token (cho login lần đầu)
    let decodedToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(token);
    } catch (firebaseError) {
      console.error('Firebase token verification failed:', firebaseError);
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Get or create user in database
    user = await User.findByFirebaseUid(decodedToken.uid);
    
    if (!user) {
      // Create new user
      user = await User.create({
        firebase_uid: decodedToken.uid,
        email: decodedToken.email,
        full_name: decodedToken.name || null,
      });
    }

    req.user = user;
    req.firebaseUser = decodedToken;
    req.isFirebaseToken = true;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

module.exports = authMiddleware;
