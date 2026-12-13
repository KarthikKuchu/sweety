
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API_URL from "../services/api";

function Register() {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();


    // 1. HANDLE REGISTRATION

    const handleRegister = async (e) => {

        e.preventDefault();

        setError("");


        // 2. VALIDATE REQUIRED FIELDS

        if (
            !name.trim() ||
            !email.trim() ||
            !password.trim() ||
            !confirmPassword.trim()
        ) {
            setError("All fields are required");
            return;
        }


        // 3. VALIDATE PASSWORD

        if (password.length < 8) {

            setError("Password must contain at least 8 characters");

            return;
        }


        // 4. CHECK PASSWORD MATCH

        if (password !== confirmPassword) {

            setError("Passwords do not match");

            return;
        }


        setLoading(true);

        try {

            // 5. SEND API REQUEST

            const response = await fetch(
                `${API_URL}/auth/register`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        name: name.trim(),
                        email: email.trim().toLowerCase(),
                        password: password
                    })
                }
            );


            // 6. PROCESS RESPONSE

            const data = await response.json();

            if (!response.ok) {

                setError(
                    data.message || "Registration failed"
                );

                return;
            }


            // 7. REDIRECT TO LOGIN

            navigate("/login", { replace: true });

        } catch (error) {

            setError("Unable to connect to the server");

        } finally {

            setLoading(false);

        }
    };


    // 8. REGISTRATION UI

    return (

        <div className="auth-page">

            <div className="auth-card">

                <div className="auth-brand">

                    <span className="auth-logo">♥</span>

                    <h1>Sweety</h1>

                    <p>Your personal glucose tracker</p>

                </div>

                <h2>Create Account</h2>


                {error && (
                    <p role="alert" className="error">
                        {error}
                    </p>
                )}


                <form onSubmit={handleRegister}>

                    <label htmlFor="name">
                        Full Name
                    </label>

                    <input
                        id="name"
                        type="text"
                        placeholder="Enter your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        required
                    />


                    <label htmlFor="email">
                        Email Address
                    </label>

                    <input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />


                    <label htmlFor="password">
                        Password
                    </label>

                    <input
                        id="password"
                        type="password"
                        placeholder="Create a password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="new-password"
                        minLength={8}
                        required
                    />

                    <small>Minimum 8 characters</small>


                    <label htmlFor="confirmPassword">
                        Confirm Password
                    </label>

                    <input
                        id="confirmPassword"
                        type="password"
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) =>
                            setConfirmPassword(e.target.value)
                        }
                        autoComplete="new-password"
                        required
                    />


                    <button
                        type="submit"
                        disabled={loading}
                    >

                        {loading
                            ? "Creating account..."
                            : "Create Account"}

                    </button>

                </form>


                <p>

                    Already have an account?{" "}

                    <Link to="/login">
                        Sign In
                    </Link>

                </p>

            </div>

        </div>
    );
}

export default Register;
