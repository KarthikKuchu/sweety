const pool = require("../config/db");

const addReading = async (req, res) => {
    try {
        // 1. Retrieve authenticated user ID
        const userId = req.userId;

        // 2. Retrieve request body
        const { reading_date, slot, glucose } = req.body || {};

        // 3. Validate required fields
        if (!reading_date || !slot || glucose == null) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // 4. Validate glucose value
        if (
            !Number.isInteger(glucose) ||
            glucose < 40 ||
            glucose > 600
        ) {
            return res.status(400).json({
                message: "Glucose must be a whole number between 40 and 600"
            });
        }

        // 5. Validate slot
        const validSlots = [
            "Morning (fasting)",
            "After breakfast",
            "After lunch",
            "After dinner"
        ];

        if (!validSlots.includes(slot)) {
            return res.status(400).json({
                message: "Invalid reading slot"
            });
        }

        // 6. Validate date
        if (
            typeof reading_date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)
        ) {
            return res.status(400).json({
                message: "Date must be in YYYY-MM-DD format"
            });
        }

        const selectedDate = new Date(reading_date);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate.toISOString().slice(0, 10) !== reading_date
        ) {
            return res.status(400).json({
                message: "Invalid date"
            });
        }

        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());

        if (reading_date > today) {
            return res.status(400).json({
                message: "Future dates are not allowed"
            });
        }

        // 7. Insert reading into PostgreSQL
        const result = await pool.query(
            `INSERT INTO readings
            (user_id, reading_date, slot, glucose)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [userId, reading_date, slot, glucose]
        );

        // 8. Send success response
        return res.status(201).json({
            message: "Reading added successfully",
            reading: result.rows[0]
        });

    } catch (error) {

        // 9. Handle duplicate readings
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Reading already exists for this date and slot"
            });
        }

        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const getReadings = async (req, res) => {
    try {
        // 1. Retrieve authenticated user ID
        const userId = req.userId;

        // 2. Retrieve user's readings
        const result = await pool.query(
            `SELECT * FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC, id DESC`,
            [userId]
        );

        // 3. Send response
        return res.status(200).json({
            message: "Readings retrieved successfully",
            readings: result.rows
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const getReadingById = async (req, res) => {
    try {
        // 1. Retrieve user ID from middleware
        const userId = req.userId;

        // 2. Retrieve reading ID from URL
        const { id } = req.params;

        // 3. Validate reading ID
        const readingId = Number(id);

        if (
            !Number.isInteger(readingId) ||
            readingId <= 0 ||
            readingId > 2147483647
        ) {
            return res.status(400).json({
                message: "Invalid reading ID"
            });
        }

        // 4. Retrieve reading from PostgreSQL
        const result = await pool.query(
            `SELECT * FROM readings
             WHERE id = $1 AND user_id = $2`,
            [readingId, userId]
        );

        // 5. Check whether reading exists
        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found"
            });
        }

        // 6. Send response
        return res.status(200).json({
            message: "Reading retrieved successfully",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const updateReading = async (req, res) => {
    try {
        // 1. Retrieve user ID and reading ID
        const userId = req.userId;
        const readingId = Number(req.params.id);

        // 2. Validate reading ID
        if (
            !Number.isInteger(readingId) ||
            readingId <= 0 ||
            readingId > 2147483647
        ) {
            return res.status(400).json({
                message: "Invalid reading ID"
            });
        }

        // 3. Retrieve updated values
        const { reading_date, slot, glucose } = req.body || {};

        // 4. Validate required fields
        if (!reading_date || !slot || glucose == null) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // 5. Validate glucose
        if (
            !Number.isInteger(glucose) ||
            glucose < 40 ||
            glucose > 600
        ) {
            return res.status(400).json({
                message: "Glucose must be a whole number between 40 and 600"
            });
        }

        // 6. Validate slot
        const validSlots = [
            "Morning (fasting)",
            "After breakfast",
            "After lunch",
            "After dinner"
        ];

        if (!validSlots.includes(slot)) {
            return res.status(400).json({
                message: "Invalid reading slot"
            });
        }

        // 7. Validate date
        if (
            typeof reading_date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)
        ) {
            return res.status(400).json({
                message: "Date must be in YYYY-MM-DD format"
            });
        }

        const selectedDate = new Date(reading_date);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate.toISOString().slice(0, 10) !== reading_date
        ) {
            return res.status(400).json({
                message: "Invalid date"
            });
        }

        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());

        if (reading_date > today) {
            return res.status(400).json({
                message: "Future dates are not allowed"
            });
        }

        // 8. Update reading in PostgreSQL
        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 slot = $2,
                 glucose = $3
             WHERE id = $4 AND user_id = $5
             RETURNING *`,
            [reading_date, slot, glucose, readingId, userId]
        );

        // 9. Check whether reading exists
        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found"
            });
        }

        // 10. Send success response
        return res.status(200).json({
            message: "Reading updated successfully",
            reading: result.rows[0]
        });

    } catch (error) {

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Reading already exists for this date and slot"
            });
        }

        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const deleteReading = async (req, res) => {
    try {
        // 1. Retrieve user ID and reading ID
        const userId = req.userId;
        const readingId = Number(req.params.id);

        // 2. Validate reading ID
        if (
            !Number.isInteger(readingId) ||
            readingId <= 0 ||
            readingId > 2147483647
        ) {
            return res.status(400).json({
                message: "Invalid reading ID"
            });
        }

        // 3. Delete reading from PostgreSQL
        const result = await pool.query(
            `DELETE FROM readings
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [readingId, userId]
        );

        // 4. Check whether reading exists
        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found"
            });
        }

        // 5. Send success response
        return res.status(200).json({
            message: "Reading deleted successfully"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = { addReading,
    getReadings,getReadingById,
    updateReading,deleteReading
 };