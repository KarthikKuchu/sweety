import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

function Layout() {

    return (

        <div className="app-layout">

            <Navbar />

            <main className="main-content">

                <Outlet />

            </main>

            <footer className="app-footer">

                <p>
                    Sweety © {new Date().getFullYear()}
                    {" · "}
                    Personal Glucose Tracker
                </p>

            </footer>

        </div>
    );
}

export default Layout;