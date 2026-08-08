const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    // Extract token from 'Authorization: Bearer <TOKEN>' header 
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No authentication token provided.',
        });
    }

    try {
        // Verify token using your secret key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('decoded >>> ', decoded)
        // Attach user information to request object
        req.user = decoded;
        console.log('req.user >>> ', req.user)
        // Pass control to the next middleware or controller
        next();
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Invalid or expired token.',
        });
    }
};

module.exports = authenticateToken;