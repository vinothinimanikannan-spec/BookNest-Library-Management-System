import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  ClipboardList,
  BookMarked,
  RotateCcw,
  User,
  LogOut,
  Activity
} from "lucide-react";

function Sidebar() {
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const logout = () => { localStorage.removeItem("currentUser"); localStorage.removeItem("booknestToken"); navigate("/login"); };
  return (
    <aside className="sidebar">

      <h2 className="logo">📚 BookNest</h2>

      <p className="menu-title">MAIN MENU</p>

      <NavLink to="/dashboard" end className="menu-link">
        <LayoutDashboard /> Dashboard
      </NavLink>

      <NavLink to="/books" className="menu-link">
        <BookOpen /> Books
      </NavLink>

      <NavLink to="/students" className="menu-link">
        <Users /> Students
      </NavLink>

      <NavLink to="/requests" className="menu-link">
        <ClipboardList /> Requests
      </NavLink>

      <NavLink to="/issued" className="menu-link">
        <BookMarked /> Issued Books
      </NavLink>

      <NavLink to="/returned" className="menu-link">
        <RotateCcw /> Returned Books
      </NavLink>

      <NavLink to="/activity" className="menu-link">
        <Activity /> Activity Logs
      </NavLink>

      <NavLink to="/profile" className="menu-link">
        <User /> Profile
      </NavLink>

      <div className="sidebar-bottom">
        <button type="button" className="menu-link sidebar-logout" onClick={() => setConfirmLogout(true)}>
          <LogOut /> Logout
        </button>
      </div>
      {confirmLogout && <div className="modal-backdrop"><div className="confirm-modal"><h3>Logout from BookNest?</h3><p>Are you sure you want to end this session?</p><div className="modal-actions"><button onClick={() => setConfirmLogout(false)}>Stay</button><button className="danger-btn" onClick={logout}>Yes, Logout</button></div></div></div>}

    </aside>
  );
}

export default Sidebar;