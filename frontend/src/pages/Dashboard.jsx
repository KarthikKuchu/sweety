import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

import API_URL from "../services/api";

import {
    getTodayDate,
    formatDate,
    formatReadingDate
} from "../utils/dateUtils";

function Dashboard() {

    const [readings, setReadings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const today = getTodayDate();


    // 1. FETCH ALL READINGS

    useEffect(() => {

        const controller = new AbortController();

        const fetchReadings = async () => {

            try {

                const token = localStorage.getItem("token");

                if (!token) {
                    navigate("/login", { replace: true });
                    return;
                }

                const response = await fetch(
                    `${API_URL}/readings`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        },
                        signal: controller.signal
                    }
                );

                if (response.status === 401) {

                    localStorage.removeItem("token");

                    navigate("/login", { replace: true });

                    return;
                }

                const data = await response.json();

                if (!response.ok) {

                    throw new Error(
                        data.message || "Failed to fetch readings"
                    );
                }

                const result = Array.isArray(data)
                    ? data
                    : data.readings;

                if (!Array.isArray(result)) {

                    throw new Error(
                        "Unexpected readings response"
                    );
                }

                if (!controller.signal.aborted) {

                    setReadings(result);
                }

            } catch (error) {

                if (!controller.signal.aborted) {

                    setError(error.message);
                }

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);
                }
            }
        };

        fetchReadings();

        return () => controller.abort();

    }, [navigate]);


    // 2. GET TODAY'S READINGS

    const todayReadings = readings.filter(
        (reading) =>
            formatReadingDate(reading.reading_date) === today
    );


    // 3. CALCULATE TODAY'S AVERAGE

    const todayAverage = todayReadings.length > 0

        ? (
            todayReadings.reduce(
                (total, reading) =>
                    total + Number(reading.glucose),
                0
            ) / todayReadings.length
        ).toFixed(1)

        : "—";


    // 4. SORT READINGS

    const slotOrder = {
        "Morning (fasting)": 1,
        "After breakfast": 2,
        "After lunch": 3,
        "After dinner": 4
    };

    const sortedReadings = [...readings].sort((a, b) => {

        const dateComparison = formatReadingDate(
            b.reading_date
        ).localeCompare(
            formatReadingDate(a.reading_date)
        );

        if (dateComparison !== 0) {
            return dateComparison;
        }

        return (
            (slotOrder[b.slot] || 0) -
            (slotOrder[a.slot] || 0)
        );
    });


    // 5. LATEST AND RECENT READINGS

    const latestReading = sortedReadings[0];

    const recentReadings = sortedReadings.slice(0, 5);


    // 6. LAST SEVEN DAYS CHART DATA

    const chartData = [];

    for (let i = 6; i >= 0; i--) {

        const date = new Date();

        date.setDate(date.getDate() - i);

        const formattedDate = formatDate(date);

        const dayReadings = readings.filter(
            (reading) =>
                formatReadingDate(
                    reading.reading_date
                ) === formattedDate
        );

        const average = dayReadings.length > 0

            ? Number((
                dayReadings.reduce(
                    (total, reading) =>
                        total + Number(reading.glucose),
                    0
                ) / dayReadings.length
            ).toFixed(1))

            : null;

        chartData.push({
            date: formattedDate,
            average
        });
    }


    // 7. DASHBOARD USER INTERFACE

    return (

        <div className="dashboard-page">

            {/* WELCOME SECTION */}

            <div className="dashboard-welcome">

                <h1>Welcome to Sweety!</h1>

                <p>
                    Monitor your glucose levels,
                    one reading at a time.
                </p>

                <span>
                    {new Date().toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    })}
                </span>

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <p role="alert" className="error">
                    {error}
                </p>

            )}


            {/* DASHBOARD CONTENT */}

            {loading ? (

                <p>Loading dashboard...</p>

            ) : !error && (

                <>

                    <h2>Today's Overview</h2>


                    {/* STATISTICS CARDS */}

                    <div className="dashboard-stats">

                        <div className="stat-card">

                            <h3>Latest Reading</h3>

                            <h2>
                                {latestReading
                                    ? latestReading.glucose
                                    : "—"}
                            </h2>

                            <p>mg/dL</p>

                            {latestReading && (

                                <small>

                                    {formatReadingDate(
                                        latestReading.reading_date
                                    )}

                                    {" · "}

                                    {latestReading.slot}

                                </small>

                            )}

                        </div>


                        <div className="stat-card">

                            <h3>Today's Average</h3>

                            <h2>{todayAverage}</h2>

                            <p>mg/dL</p>

                        </div>


                        <div className="stat-card">

                            <h3>Today's Readings</h3>

                            <h2>
                                {todayReadings.length} / 4
                            </h2>

                            <p>Recorded</p>

                        </div>


                        <div className="stat-card">

                            <h3>Total Readings</h3>

                            <h2>{readings.length}</h2>

                            <p>All time</p>

                        </div>

                    </div>


                    {/* SEVEN DAY GLUCOSE CHART */}

                    <div className="chart-container dashboard-chart">

                        <h2>
                            Last 7 Days — Average Glucose
                        </h2>

                        <p className="chart-unit">
                            Glucose (mg/dL)
                        </p>

                        {chartData.some(
                            (item) => item.average !== null
                        ) ? (

                            <div className="chart-wrapper">

                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                    minWidth={0}
                                    debounce={100}
                                >

                                    <LineChart
                                        data={chartData}
                                        margin={{
                                            top: 15,
                                            right: 20,
                                            left: 5,
                                            bottom: 15
                                        }}
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                        />

                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={(date) =>
                                                date.slice(5)
                                            }
                                            tick={{ fontSize: 12 }}
                                            padding={{
                                                left: 10,
                                                right: 10
                                            }}
                                        />

                                        <YAxis
                                            width={45}
                                            domain={[0, "auto"]}
                                            tick={{ fontSize: 12 }}
                                        />

                                        <Tooltip
                                            isAnimationActive={false}
                                            formatter={(value) => [
                                                `${value} mg/dL`,
                                                "Average Glucose"
                                            ]}
                                        />

                                        <Line
                                            type="linear"
                                            dataKey="average"
                                            stroke="#0f766e"
                                            strokeWidth={3}
                                            dot={{
                                                r: 5,
                                                strokeWidth: 2,
                                                fill: "#ffffff"
                                            }}
                                            activeDot={{ r: 7 }}
                                            connectNulls={false}
                                            isAnimationActive={false}
                                        />

                                    </LineChart>

                                </ResponsiveContainer>

                            </div>

                        ) : (

                            <p className="dashboard-empty">

                                No readings recorded in the
                                last seven days.

                            </p>

                        )}

                    </div>

                </>

            )}


            {/* QUICK ACTIONS */}

            <div className="quick-actions">

                <Link
                    to="/readings"
                    className="quick-action primary-action"
                >

                    <h2>+ Add Reading</h2>

                    <p>
                        Record and manage your glucose levels.
                    </p>

                </Link>


                <Link
                    to="/reports"
                    className="quick-action"
                >

                    <h2>View Reports</h2>

                    <p>
                        Explore your glucose trends and statistics.
                    </p>

                </Link>

            </div>


            {/* RECENT READINGS */}

            {!loading && !error && (

                <div className="reading-history">

                    <div className="recent-header">

                        <h2>Recent Readings</h2>

                        <Link to="/readings">
                            View All
                        </Link>

                    </div>


                    {recentReadings.length === 0 ? (

                        <p>
                            No readings yet.
                            Add your first glucose reading.
                        </p>

                    ) : (

                        <div className="table-wrapper">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Date</th>
                                        <th>Slot</th>
                                        <th>Glucose (mg/dL)</th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {recentReadings.map((reading) => (

                                        <tr
                                            key={
                                                reading.reading_id ??
                                                reading.id
                                            }
                                        >

                                            <td>
                                                {formatReadingDate(
                                                    reading.reading_date
                                                )}
                                            </td>

                                            <td>
                                                {reading.slot}
                                            </td>

                                            <td>
                                                {reading.glucose}
                                            </td>

                                        </tr>

                                    ))}

                                </tbody>

                            </table>

                        </div>

                    )}

                </div>

            )}

        </div>
    );
}

export default Dashboard;