import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { Outlet } from "react-router-dom";

function DashboardLayout() {

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("booknestTheme") === "dark";
  });

  const toggleTheme = () => {
    const newTheme = !darkMode;

    setDarkMode(newTheme);

    localStorage.setItem(
      "booknestTheme",
      newTheme ? "dark" : "light"
    );
  };

  return (
    <div className={`dashboard-layout ${darkMode ? "dark" : "light"}`}>

      <Sidebar />

      <div className="main-section">

        <Navbar
          darkMode={darkMode}
          toggleTheme={toggleTheme}
        />

        <main className="page-content">
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default DashboardLayout;