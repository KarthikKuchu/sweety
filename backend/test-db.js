const pool = require("./config/db");

async function testConnection() {
    try {
        const result = await pool.query("SELECT 1 AS test");

        console.log("PostgreSQL connected successfully!");
        console.log(result.rows);

    } catch (error) {
        console.error("Database connection failed:", error.message);

    } finally {
        await pool.end();
    }
}

testConnection();