const pool = require("../config/db");

const getDailyReport = async (req, res) => {
    try {
        // 1. Retrieve authenticated user ID
        const userId = req.userId;

        // 2. Retrieve selected date
        const { date } = req.query;

        // 3. Validate date format
        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return res.status(400).json({
                message: "Valid date is required (YYYY-MM-DD)"
            });
        }

        const selectedDate = new Date(date);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate.toISOString().slice(0, 10) !== date ||
            date.startsWith("0000")
        ) {
            return res.status(400).json({
                message: "Invalid date"
            });
        }

        // 4. Calculate report statistics
        const result = await pool.query(
            `SELECT
                MAX(glucose) AS highest,
                MIN(glucose) AS lowest,
                ROUND(AVG(glucose), 1)::float AS average,
                COUNT(*)::integer AS reading_count
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2`,
            [userId, date]
        );

        const report = result.rows[0];

        // 5. Handle empty report
        if (report.reading_count === 0) {
            return res.status(200).json({
                message: "No readings available for this date",
                date: date,
                report: report
            });
        }

        // 6. Send report
        return res.status(200).json({
            message: "Daily report generated successfully",
            date: date,
            report: report
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const getMonthToDateReport = async (req, res) => {
    try {
        // 1. Retrieve user ID and selected date
        const userId = req.userId;
        const { date } = req.query;

        // 2. Validate date format
        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return res.status(400).json({
                message: "Valid date is required (YYYY-MM-DD)"
            });
        }

        const selectedDate = new Date(date);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate.toISOString().slice(0, 10) !== date ||
            date.startsWith("0000")
        ) {
            return res.status(400).json({
                message: "Invalid date"
            });
        }

        // 3. Calculate first day of selected month
        const startDate = date.slice(0, 7) + "-01";

        // 4. Generate report
        const result = await pool.query(
            `SELECT
                MAX(glucose) AS highest,
                MIN(glucose) AS lowest,
                ROUND(AVG(glucose), 1)::float AS average,
                COUNT(*)::integer AS reading_count
             FROM readings
             WHERE user_id = $1
             AND reading_date BETWEEN $2 AND $3`,
            [userId, startDate, date]
        );

        const report = result.rows[0];

        // 5. Send response
        return res.status(200).json({
            message: report.reading_count === 0
                ? "No readings available for this period"
                : "Month-to-date report generated successfully",
            startDate: startDate,
            endDate: date,
            report: report
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

const getMonthlyReport = async (req, res) => {
    try {
        // 1. Retrieve user ID and selected date
        const userId = req.userId;
        const { date } = req.query;

        // 2. Validate date format
        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
            return res.status(400).json({
                message: "Valid date is required (YYYY-MM-DD)"
            });
        }

        const selectedDate = new Date(date);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate.toISOString().slice(0, 10) !== date ||
            date < "0100-02-01"
        ) {
            return res.status(400).json({
                message: "Invalid or unsupported date"
            });
        }

        // 3. Retrieve year and month
        const year = selectedDate.getUTCFullYear();
        const month = selectedDate.getUTCMonth();

        // 4. Calculate previous month's first day
        const startDate = new Date(
            Date.UTC(year, month - 1, 1)
        ).toISOString().slice(0, 10);

        // 5. Calculate previous month's last day
        const endDate = new Date(
            Date.UTC(year, month, 0)
        ).toISOString().slice(0, 10);

        // 6. Generate monthly report
        const result = await pool.query(
            `SELECT
                MAX(glucose) AS highest,
                MIN(glucose) AS lowest,
                ROUND(AVG(glucose), 1)::float AS average,
                COUNT(*)::integer AS reading_count
             FROM readings
             WHERE user_id = $1
             AND reading_date BETWEEN $2 AND $3`,
            [userId, startDate, endDate]
        );

        const report = result.rows[0];

        // 7. Send response
        return res.status(200).json({
            message: report.reading_count === 0
                ? "No readings available for this period"
                : "Monthly report generated successfully",
            startDate: startDate,
            endDate: endDate,
            report: report
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = { getDailyReport
    ,getMonthToDateReport,getMonthlyReport
 };