import { useState } from "react";
import { useNavigate } from "react-router-dom";

import API_URL from "../services/api";

import {
    getTodayDate,
    formatReadingDate
} from "../utils/dateUtils";

function ReadingForm({
    editingReading,
    onReadingAdded,
    onCancel
}) {

    const today = getTodayDate();

    const [readingDate, setReadingDate] = useState(
        editingReading
            ? formatReadingDate(editingReading.reading_date)
            : today
    );

    const [slot, setSlot] = useState(
        editingReading ? editingReading.slot : ""
    );

    const [glucose, setGlucose] = useState(
        editingReading
            ? String(editingReading.glucose)
            : ""
    );

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();


    // 1. HANDLE FORM SUBMISSION

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");

        const glucoseValue = Number(glucose);


        // 2. VALIDATE REQUIRED FIELDS

        if (!readingDate || !slot || glucose === "") {

            setError("All fields are required");

            return;
        }


        // 3. VALIDATE GLUCOSE VALUE

        if (
            !Number.isInteger(glucoseValue) ||
            glucoseValue < 40 ||
            glucoseValue > 600
        ) {

            setError(
                "Glucose must be a whole number between 40 and 600"
            );

            return;
        }


        // 4. VALIDATE DATE

        if (readingDate > getTodayDate()) {

            setError("Future dates are not allowed");

            return;
        }


        setLoading(true);

        try {

            // 5. GET AUTHENTICATION TOKEN

            const token = localStorage.getItem("token");

            if (!token) {

                navigate("/login", { replace: true });

                return;
            }


            // 6. IDENTIFY ADD OR UPDATE REQUEST

            const readingId =
                editingReading?.reading_id ??
                editingReading?.id;

            if (editingReading && readingId == null) {

                setError("Invalid reading ID");

                return;
            }

            const url = editingReading
                ? `${API_URL}/readings/${readingId}`
                : `${API_URL}/readings`;

            const method = editingReading
                ? "PUT"
                : "POST";


            // 7. SEND API REQUEST

            const response = await fetch(url, {

                method,

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    reading_date: readingDate,
                    slot,
                    glucose: glucoseValue
                })
            });


            // 8. CHECK AUTHENTICATION

            if (response.status === 401) {

                localStorage.removeItem("token");

                navigate("/login", { replace: true });

                return;
            }


            // 9. PROCESS RESPONSE

            const data = response.status === 204
                ? {}
                : await response.json();

            if (!response.ok) {

                setError(
                    data.message || "Failed to save reading"
                );

                return;
            }


            // 10. RESET FORM

            setSlot("");
            setGlucose("");


            // 11. NOTIFY PARENT COMPONENT

            onReadingAdded();

        } catch (error) {

            setError("Unable to save reading");

        } finally {

            setLoading(false);
        }
    };


    // 12. FORM USER INTERFACE

    return (

        <div className="reading-form">

            <h2>
                {editingReading
                    ? "Edit Glucose Reading"
                    : "Add Glucose Reading"}
            </h2>

            {error && (
                <p role="alert" className="error">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit}>

                <label htmlFor="readingDate">
                    Reading Date
                </label>

                <input
                    id="readingDate"
                    type="date"
                    value={readingDate}
                    max={today}
                    onChange={(e) =>
                        setReadingDate(e.target.value)
                    }
                    disabled={loading}
                    required
                />


                <label htmlFor="slot">
                    Reading Slot
                </label>

                <select
                    id="slot"
                    value={slot}
                    onChange={(e) =>
                        setSlot(e.target.value)
                    }
                    disabled={loading}
                    required
                >

                    <option value="">
                        Select Slot
                    </option>

                    <option value="Morning (fasting)">
                        Morning (fasting)
                    </option>

                    <option value="After breakfast">
                        After breakfast
                    </option>

                    <option value="After lunch">
                        After lunch
                    </option>

                    <option value="After dinner">
                        After dinner
                    </option>

                </select>


                <label htmlFor="glucose">
                    Glucose Level (mg/dL)
                </label>

                <input
                    id="glucose"
                    type="number"
                    placeholder="Enter glucose level"
                    value={glucose}
                    min="40"
                    max="600"
                    step="1"
                    onChange={(e) =>
                        setGlucose(e.target.value)
                    }
                    disabled={loading}
                    required
                />

                <small>
                    Enter a whole number between 40 and 600 mg/dL.
                </small>


                <button
                    type="submit"
                    disabled={loading}
                >

                    {loading
                        ? "Saving..."
                        : editingReading
                            ? "Update Reading"
                            : "Add Reading"}

                </button>


                {editingReading && (

                    <button
                        type="button"
                        className="cancel-btn"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </button>

                )}

            </form>

        </div>
    );
}

export default ReadingForm;