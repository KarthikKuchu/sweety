const jwt = require("jsonwebtoken");

const authenticateUser = (req, res, next) => {

    // 1. Retrieve authorization header
    const authHeader = req.headers.authorization;

    // 2. Validate authorization header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token required"
        });
    }

    // 3. Extract JWT token
    const token = authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Access denied. Token required"
        });
    }

    try {

        // 4. Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        // 5. Attach user ID to request
        req.userId = decoded.userId;

        // 6. Continue to controller
        next();

    } catch (error) {

        // 7. Handle invalid or expired token
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = authenticateUser;