const express = require("express");

const {
    addReading,
    getReadings,
    getReadingById,
    updateReading,
    deleteReading
} = require("../controllers/readingController");

const authenticateUser = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", authenticateUser, addReading);

router.get("/", authenticateUser, getReadings);

router.get("/:id", authenticateUser, getReadingById);

router.put("/:id", authenticateUser, updateReading);

router.delete("/:id", authenticateUser, deleteReading);

module.exports = router;