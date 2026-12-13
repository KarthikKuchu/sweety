import { NavLink, useNavigate } from "react-router-dom";

function Navbar() {

    const navigate = useNavigate();

    const handleLogout = () => {

        localStorage.removeItem("token");

        navigate("/login", { replace: true });
    };

    return (

        <nav className="navbar">

            <NavLink to="/dashboard" className="brand">

                <span className="brand-icon">♥</span>

                <div>
                    <h2>Sweety</h2>
                    <small>Glucose Tracker</small>
                </div>

            </NavLink>

            <div className="nav-links">

                <NavLink to="/dashboard">
                    Dashboard
                </NavLink>

                <NavLink to="/readings">
                    Readings
                </NavLink>

                <NavLink to="/reports">
                    Reports
                </NavLink>

                <button
                    className="logout-btn"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </div>

        </nav>
    );
}

export default Navbar;