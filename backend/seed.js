const bcrypt = require("bcrypt");
const pool = require("./config/db");

const email = "demo@example.com";
const password = "SweetyDemo@123"; // Public demo password: local use only.

async function seed() {
    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const passwordHash = await bcrypt.hash(password, 10);
        await client.query(
            `INSERT INTO users (name, email, password_hash)
             VALUES ($1, $2, $3)
             ON CONFLICT (email) DO NOTHING`,
            ["Sweety Demo", email, passwordHash]
        );

        const { rows: [user] } = await client.query(
            "SELECT id, password_hash FROM users WHERE email = $1",
            [email]
        );

        if (!(await bcrypt.compare(password, user.password_hash))) {
            throw new Error("The demo email is already used by another account.");
        }

        await client.query(
            `INSERT INTO readings (user_id, reading_date, slot, glucose)
             VALUES
                 ($1, CURRENT_DATE, 'Morning (fasting)', 100),
                 ($1, CURRENT_DATE, 'After breakfast', 120),
                 ($1, (date_trunc('month', CURRENT_DATE) - INTERVAL '1 day')::date,
                  'After lunch', 110)
             ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
            [user.id]
        );

        await client.query("COMMIT");
        console.log("Demo account ready:", email);
    } catch (error) {
        if (client) await client.query("ROLLBACK");
        console.error("Seed failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (client) client.release();
        await pool.end();
    }
}

seed();