const jwt = require("jsonwebtoken");

function getJwtSecret() {
    return process.env.JWT_SECRET || "jncfp_express_dev_jwt_secret";
}

function parseCookies(cookieHeader = "") {
    return cookieHeader.split(";").reduce((acc, part) => {
        const index = part.indexOf("=");
        if (index === -1) return acc;
        const key = part.slice(0, index).trim();
        const value = decodeURIComponent(part.slice(index + 1).trim());
        acc[key] = value;
        return acc;
    }, {});
}

function extractToken(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }

    const cookies = parseCookies(req.headers.cookie);
    return cookies.token || null;
}

function requireAuth(req, res, next) {
    const token = extractToken(req);
    if (!token) {
        return res.status(401).json({ message: "Authentication required. Please log in." });
    }

    try {
        req.user = jwt.verify(token, getJwtSecret());
        next();
    } catch (error) {
        return res.status(401).json({ message: "Session expired or invalid token. Please log in again." });
    }
}

function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Authentication required." });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message: "Access denied. Insufficient permissions." });
        }

        next();
    };
}

module.exports = {
    getJwtSecret,
    requireAuth,
    requireRole
};
