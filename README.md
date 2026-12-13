# Sweety: Blood Glucose Tracker

Sweety is a full-stack web app for recording blood glucose readings and viewing reports. It was built for the Kenpath Junior Full Stack Developer take-home assessment.

## Features

- Register and log in. Passwords are hashed with bcrypt, and the API uses JWT authentication.
- Add, view, edit, and delete your own readings.
- Record up to four readings per day: Morning (fasting), After breakfast, After lunch, and After dinner. The app accepts whole numbers from 40 to 600 mg/dL and rejects future dates and duplicate slots.
- View Daily, Month-to-date, and Monthly reports with the highest, lowest, average, and reading count. Daily shows the selected date, Month-to-date covers the first day of that month through the selected date, and Monthly covers the entire previous calendar month.

## Tech Stack

React, Vite, React Router, Recharts, Node.js, Express, and PostgreSQL.

## Local Setup

Install Git, Node.js 24 with npm, and PostgreSQL.

```bash
git clone https://github.com/KarthikKuchu/sweety.git
cd sweety
```

### 1. Set up PostgreSQL

Create a PostgreSQL database named `sweety`. In pgAdmin, open the Query Tool for that database and run the contents of `database/schema.sql`.

### 2. Start the backend

Create `backend/.env` with the settings below. Replace the example database credentials and JWT secret with your own local values. Do not commit this file.

```dotenv
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sweety
DB_USER=your_database_username
DB_PASSWORD=your_database_password
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
```

From the repository root:

```bash
cd backend
npm install
npm start
```

Open http://localhost:5000/ to check that the API is running.

### 3. Start the frontend

Create `frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

In a second terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints, usually http://localhost:5173/.

## Demo Data and Testing

Register a fictional account in the app. For a quick check, add two readings on the same past date, in different slots, with values of 100 and 120 mg/dL. Refresh and confirm both persist. If these are the only readings on that date, the Daily report should show a count of 2, a low of 100, a high of 120, and an average of 110.0.

- Try adding another reading for the same date and slot. The app should reject it.
- Edit one reading, then delete it. Confirm both changes persist after a refresh.
- Try a future date and a value outside the allowed range. Both should be rejected.
- Log in with a second fictional account and confirm it cannot see the first account’s readings or reports.
- From `backend/`, run `node test-db.js` to check database connectivity. This command is not an automated test suite.

## Notes

- Report periods use the date selected in the app. For example, selecting October 15 gives October 15 for Daily, October 1–15 for Month-to-date, and September 1–30 for Monthly.
- Use fictional data for development and screenshots.
- With more time, I would add automated integration tests for report date boundaries, duplicate-slot validation, and account isolation.