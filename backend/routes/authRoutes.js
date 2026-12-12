const express = require("express");

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

const authenticateUser = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);

router.post("/login", loginUser);

// Temporary route to test authentication
router.get("/test", authenticateUser);

module.exports = router;