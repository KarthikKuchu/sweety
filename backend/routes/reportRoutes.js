const express = require("express");

const {
    getDailyReport,
    getMonthToDateReport,
    getMonthlyReport
} = require("../controllers/reportController");

const authenticateUser = require(
    "../middleware/authMiddleware"
);

const router = express.Router();

router.get("/daily", authenticateUser, getDailyReport);

router.get(
    "/month-to-date",
    authenticateUser,
    getMonthToDateReport
);

router.get(
    "/monthly",
    authenticateUser,
    getMonthlyReport
);

module.exports = router;