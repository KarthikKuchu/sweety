import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import ReadingForm from "../components/ReadingForm";
import API_URL from "../services/api";
import { formatReadingDate } from "../utils/dateUtils";

function Readings() {

    const [readings, setReadings] = useState([]);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(true);

    const [editingReading, setEditingReading] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const navigate = useNavigate();


    // 1. FETCH ALL READINGS

    const fetchReadings = useCallback(async () => {

        setLoading(true);
        setError("");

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
                    }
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
                throw new Error("Unexpected readings response");
            }

            setReadings(result);

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);
        }

    }, [navigate]);


    // 2. FETCH READINGS WHEN PAGE OPENS

    useEffect(() => {

        fetchReadings();

    }, [fetchReadings]);


    // 3. EDIT READING

    const handleEdit = (reading) => {

        setSuccess("");
        setError("");

        setEditingReading(reading);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };


    // 4. CANCEL EDITING

    const handleCancel = () => {

        setEditingReading(null);
        setError("");
        setSuccess("");
    };


    // 5. AFTER ADD OR UPDATE

    const handleReadingSaved = () => {

        setSuccess(
            editingReading
                ? "Reading updated successfully"
                : "Reading added successfully"
        );

        setEditingReading(null);

        fetchReadings();
    };


    // 6. DELETE READING

    const handleDelete = async (readingId) => {

        if (readingId == null) {

            setError("Invalid reading ID");

            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to delete this reading?"
        );

        if (!confirmed) {
            return;
        }

        setError("");
        setSuccess("");
        setDeletingId(readingId);

        try {

            const token = localStorage.getItem("token");

            if (!token) {
                navigate("/login", { replace: true });
                return;
            }

            const response = await fetch(
                `${API_URL}/readings/${readingId}`,
                {
                    method: "DELETE",

                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.status === 401) {

                localStorage.removeItem("token");

                navigate("/login", { replace: true });

                return;
            }

            const data = response.status === 204
                ? {}
                : await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || "Failed to delete reading"
                );
            }

            if (
                editingReading &&
                (editingReading.reading_id ?? editingReading.id)
                    === readingId
            ) {
                setEditingReading(null);
            }

            setSuccess("Reading deleted successfully");

            await fetchReadings();

        } catch (error) {

            setError(error.message);

        } finally {

            setDeletingId(null);
        }
    };


    // 7. SORT READINGS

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
            (slotOrder[a.slot] || 0) -
            (slotOrder[b.slot] || 0)
        );
    });


    // 8. USER INTERFACE

    return (

        <div className="readings-page">

            <h1>Glucose Readings</h1>

            <p>
                Record and manage your blood glucose levels.
            </p>

            {error && (
                <p role="alert" className="error">
                    {error}
                </p>
            )}

            {success && (
                <p role="status" className="success">
                    {success}
                </p>
            )}


            {/* ADD AND EDIT FORM */}

            <ReadingForm
                key={
                    editingReading?.reading_id ??
                    editingReading?.id ??
                    "add"
                }
                editingReading={editingReading}
                onReadingAdded={handleReadingSaved}
                onCancel={handleCancel}
            />


            {/* READING HISTORY */}

            <div className="reading-history">

                <h2>Reading History</h2>

                <p>
                    Total Readings: {readings.length}
                </p>

                {loading ? (

                    <p>Loading readings...</p>

                ) : error ? (

                    <p>Unable to display reading history.</p>

                ) : readings.length === 0 ? (

                    <p>No readings found.</p>

                ) : (

                    <div className="table-wrapper">

                        <table>

                            <thead>

                                <tr>
                                    <th>Date</th>
                                    <th>Slot</th>
                                    <th>Glucose (mg/dL)</th>
                                    <th>Actions</th>
                                </tr>

                            </thead>

                            <tbody>

                                {sortedReadings.map((reading) => {

                                    const readingId =
                                        reading.reading_id ??
                                        reading.id;

                                    return (

                                        <tr key={readingId}>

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

                                            <td>

                                                <div className="action-buttons">

                                                    <button
                                                        type="button"
                                                        className="edit-btn"
                                                        onClick={() =>
                                                            handleEdit(reading)
                                                        }
                                                        disabled={
                                                            deletingId !== null
                                                        }
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="delete-btn"
                                                        onClick={() =>
                                                            handleDelete(readingId)
                                                        }
                                                        disabled={
                                                            deletingId !== null
                                                        }
                                                    >

                                                        {deletingId === readingId
                                                            ? "Deleting..."
                                                            : "Delete"}

                                                    </button>

                                                </div>

                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

        </div>
    );
}

export default Readings;