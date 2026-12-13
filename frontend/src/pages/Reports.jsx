import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import {
    BarChart,
    Bar,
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
    formatReadingDate
} from "../utils/dateUtils";


// 1. CALCULATE REPORT PERIOD

function getReportPeriod(date, reportType) {

    // Daily report

    if (reportType === "daily") {

        return {
            startDate: date,
            endDate: date
        };
    }


    // Month-to-date report

    if (reportType === "month-to-date") {

        return {
            startDate: `${date.slice(0, 7)}-01`,
            endDate: date
        };
    }


    // Previous calendar month report

    const [year, month] = date.split("-").map(Number);

    const startDate = new Date(
        Date.UTC(year, month - 2, 1)
    ).toISOString().slice(0, 10);

    const endDate = new Date(
        Date.UTC(year, month - 1, 0)
    ).toISOString().slice(0, 10);

    return {
        startDate,
        endDate
    };
}


// 2. READING SLOTS

const slots = [
    "Morning (fasting)",
    "After breakfast",
    "After lunch",
    "After dinner"
];

const slotLabels = {
    "Morning (fasting)": "Morning",
    "After breakfast": "Breakfast",
    "After lunch": "Lunch",
    "After dinner": "Dinner"
};

const reportTitles = {
    daily: "Daily Report",
    "month-to-date": "Month-to-date Report",
    monthly: "Previous Month Report"
};


// 3. REPORT COMPONENT

function Reports() {

    const today = getTodayDate();

    const [selectedDate, setSelectedDate] = useState(today);

    const [reportType, setReportType] = useState("daily");

    const [report, setReport] = useState(null);

    const [readings, setReadings] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const navigate = useNavigate();


    const { startDate, endDate } = getReportPeriod(
        selectedDate,
        reportType
    );


    // 4. FETCH REPORT DATA

    useEffect(() => {

        const controller = new AbortController();

        const fetchReport = async () => {

            setLoading(true);
            setError("");
            setReport(null);
            setReadings([]);

            try {

                const token = localStorage.getItem("token");

                if (!token) {

                    navigate("/login", { replace: true });

                    return;
                }

                const options = {

                    headers: {
                        Authorization: `Bearer ${token}`
                    },

                    signal: controller.signal
                };


                // Fetch report and readings simultaneously

                const [reportResponse, readingsResponse] =
                    await Promise.all([

                        fetch(
                            `${API_URL}/reports/${reportType}?date=${selectedDate}`,
                            options
                        ),

                        fetch(
                            `${API_URL}/readings`,
                            options
                        )

                    ]);


                if (controller.signal.aborted) {
                    return;
                }


                // Check authentication

                if (
                    reportResponse.status === 401 ||
                    readingsResponse.status === 401
                ) {

                    localStorage.removeItem("token");

                    navigate("/login", { replace: true });

                    return;
                }


                // Convert responses into JSON

                const reportData =
                    await reportResponse.json();

                const readingsData =
                    await readingsResponse.json();


                // Validate report response

                if (!reportResponse.ok) {

                    throw new Error(
                        reportData.message ||
                        "Failed to fetch report"
                    );
                }


                // Validate readings response

                if (!readingsResponse.ok) {

                    throw new Error(
                        readingsData.message ||
                        "Failed to fetch readings"
                    );
                }


                const allReadings = Array.isArray(readingsData)
                    ? readingsData
                    : readingsData.readings;

                if (!Array.isArray(allReadings)) {

                    throw new Error(
                        "Unexpected readings response"
                    );
                }

                if (
                    !reportData.report ||
                    reportData.report.reading_count == null
                ) {

                    throw new Error(
                        "Unexpected report response"
                    );
                }


                // Filter readings based on report period

                const filteredReadings = allReadings.filter(
                    (reading) => {

                        const date = formatReadingDate(
                            reading.reading_date
                        );

                        return (
                            date >= startDate &&
                            date <= endDate
                        );
                    }
                );


                if (controller.signal.aborted) {
                    return;
                }


                setReport(reportData.report);

                setReadings(filteredReadings);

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

        fetchReport();

        return () => controller.abort();

    }, [
        selectedDate,
        reportType,
        startDate,
        endDate,
        navigate
    ]);


    // 5. DAILY CHART DATA

    const dailyChartData = useMemo(() => {

        return slots.map((slot) => {

            const reading = readings.find(
                (item) => item.slot === slot
            );

            return {

                slot,

                glucose: reading
                    ? Number(reading.glucose)
                    : null
            };
        });

    }, [readings]);


    // 6. MONTHLY AND MONTH-TO-DATE CHART DATA

    const monthlyChartData = useMemo(() => {

        const groupedReadings = {};


        // Group readings based on date

        readings.forEach((reading) => {

            const date = formatReadingDate(
                reading.reading_date
            );

            if (!date) {
                return;
            }

            if (!groupedReadings[date]) {

                groupedReadings[date] = {
                    total: 0,
                    count: 0
                };
            }

            groupedReadings[date].total += Number(
                reading.glucose
            );

            groupedReadings[date].count += 1;
        });


        // Generate chart data for every date

        const chartData = [];

        const currentDate = new Date(
            `${startDate}T00:00:00Z`
        );

        const lastDate = new Date(
            `${endDate}T00:00:00Z`
        );

        while (currentDate <= lastDate) {

            const date = currentDate
                .toISOString()
                .slice(0, 10);

            const item = groupedReadings[date];

            chartData.push({

                date,

                average: item

                    ? Number(
                        (item.total / item.count).toFixed(1)
                    )

                    : null
            });

            currentDate.setUTCDate(
                currentDate.getUTCDate() + 1
            );
        }

        return chartData;

    }, [readings, startDate, endDate]);


    // 7. USER INTERFACE

    return (

        <div className="reports-page">

            <h1>Glucose Reports</h1>

            <p>Track your blood glucose trends.</p>


            {/* REPORT TABS */}

            <div className="report-tabs">

                <button
                    type="button"
                    className={
                        reportType === "daily"
                            ? "active"
                            : ""
                    }
                    onClick={() =>
                        setReportType("daily")
                    }
                >
                    Daily
                </button>


                <button
                    type="button"
                    className={
                        reportType === "month-to-date"
                            ? "active"
                            : ""
                    }
                    onClick={() =>
                        setReportType("month-to-date")
                    }
                >
                    Month-to-date
                </button>


                <button
                    type="button"
                    className={
                        reportType === "monthly"
                            ? "active"
                            : ""
                    }
                    onClick={() =>
                        setReportType("monthly")
                    }
                >
                    Monthly
                </button>

            </div>


            {/* DATE SELECTION */}

            <div className="report-controls">

                <h2>{reportTitles[reportType]}</h2>

                <label htmlFor="reportDate">
                    Select Date
                </label>

                <input
                    id="reportDate"
                    type="date"
                    value={selectedDate}
                    max={today}
                    onChange={(e) => {

                        if (
                            e.target.value &&
                            e.target.value <= today
                        ) {

                            setSelectedDate(e.target.value);
                        }
                    }}
                />

                <p>

                    Report Period:{" "}

                    {startDate === endDate

                        ? startDate

                        : `${startDate} to ${endDate}`}

                </p>


                {reportType === "monthly" && (

                    <p>
                        Showing the previous calendar month
                        relative to the selected date.
                    </p>

                )}

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <p role="alert" className="error">
                    {error}
                </p>

            )}


            {/* REPORT CONTENT */}

            {loading ? (

                <p>Loading report...</p>

            ) : !error &&
                report &&
                Number(report.reading_count) > 0 ? (

                <>

                    {/* STATISTICS CARDS */}

                    <div className="report-cards">

                        <div className="report-card">

                            <h3>Average Glucose</h3>

                            <h2>
                                {Number(
                                    report.average
                                ).toFixed(1)}
                            </h2>

                            <p>mg/dL</p>

                        </div>


                        <div className="report-card">

                            <h3>Highest Glucose</h3>

                            <h2>{report.highest}</h2>

                            <p>mg/dL</p>

                        </div>


                        <div className="report-card">

                            <h3>Lowest Glucose</h3>

                            <h2>{report.lowest}</h2>

                            <p>mg/dL</p>

                        </div>


                        <div className="report-card">

                            <h3>Total Readings</h3>

                            <h2>

                                {report.reading_count}

                                {reportType === "daily"
                                    ? " / 4"
                                    : ""}

                            </h2>

                            <p>Recorded</p>

                        </div>

                    </div>


                    {/* REPORT CHART */}

                    <div className="chart-container">

                        <h2>

                            {reportType === "daily"

                                ? "Daily Glucose Levels"

                                : "Daily Average Glucose Trend"}

                        </h2>

                        <p className="chart-unit">
                            Glucose (mg/dL)
                        </p>


                        <div className="chart-wrapper">

                            <ResponsiveContainer
                                width="100%"
                                height="100%"
                                minWidth={0}
                                debounce={100}
                            >

                                {reportType === "daily" ? (

                                    // DAILY BAR CHART

                                    <BarChart
                                        data={dailyChartData}
                                        margin={{
                                            top: 15,
                                            right: 20,
                                            left: 5,
                                            bottom: 20
                                        }}
                                    >

                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                        />

                                        <XAxis
                                            dataKey="slot"
                                            tick={{ fontSize: 11 }}
                                            interval={0}
                                            tickFormatter={(slot) =>
                                                slotLabels[slot] || slot
                                            }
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
                                                "Glucose"
                                            ]}
                                        />

                                        <Bar
                                            dataKey="glucose"
                                            fill="#0f766e"
                                            radius={[6, 6, 0, 0]}
                                            maxBarSize={70}
                                            isAnimationActive={false}
                                        />

                                    </BarChart>

                                ) : (

                                    // MONTHLY LINE CHART

                                    <LineChart
                                        data={monthlyChartData}
                                        margin={{
                                            top: 15,
                                            right: 25,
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
                                                date.slice(8, 10)
                                            }
                                            tick={{ fontSize: 12 }}
                                            minTickGap={12}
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
                                            labelFormatter={(date) =>
                                                `Date: ${date}`
                                            }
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

                                )}

                            </ResponsiveContainer>

                        </div>

                    </div>


                    {/* DAILY READING DETAILS */}

                    {reportType === "daily" && (

                        <div className="reading-history">

                            <h2>Daily Reading Details</h2>

                            <div className="table-wrapper">

                                <table>

                                    <thead>

                                        <tr>

                                            <th>Reading Slot</th>

                                            <th>
                                                Glucose (mg/dL)
                                            </th>

                                        </tr>

                                    </thead>

                                    <tbody>

                                        {dailyChartData.map((item) => (

                                            <tr key={item.slot}>

                                                <td>
                                                    {item.slot}
                                                </td>

                                                <td>

                                                    {item.glucose === null

                                                        ? "Not recorded"

                                                        : item.glucose}

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            </div>

                        </div>

                    )}

                </>

            ) : !error ? (

                <div className="empty-report">

                    <h3>No readings found</h3>

                    <p>

                        No glucose readings are available
                        for the selected period.

                    </p>

                </div>

            ) : null}

        </div>
    );
}

export default Reports;