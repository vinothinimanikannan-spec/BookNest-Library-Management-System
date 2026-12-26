import React, { useState } from "react";
import {
  Bell, Search, UserCircle, Moon, Sun,
  BookOpen, UserPlus, X, BellRing
} from "lucide-react";

function Navbar({ darkMode, toggleTheme }) {
  const [showNotifications, setShowNotifications] = useState(false);

  let requests = [];
  let users = [];

  try {
    requests = JSON.parse(localStorage.getItem("bookRequests") || "[]");
    users = JSON.parse(localStorage.getItem("booknestUsers") || "[]");
  } catch (error) {
    console.error(error);
  }

  const notices = [
    ...requests.slice(-3).reverse().map((r, i) => ({
      id: `request-${r.id || i}`,
      type: "book",
      text: `${r.userName || "A student"} requested ${r.bookName || "a book"}`
    })),
    ...users.slice(-2).reverse().map((u, i) => ({
      id: `user-${u.id || i}`,
      type: "user",
      text: `${u.name || "A new user"} joined BookNest`
    }))
  ];

  return (
    <nav className="navbar">
      <div className="nav-search">
        <Search size={18} />
        <input type="text" placeholder="Search books, students..." />
      </div>

      <h3 className="page-title">BookNest</h3>

      <div className="nav-profile">
        <button type="button" className="theme-btn" onClick={toggleTheme}>
          {darkMode ? <Sun size={21} /> : <Moon size={21} />}
        </button>

        <div className="notification-wrapper">
          <button
            type="button"
            className="notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
          >
            <Bell size={21} />
            {notices.length > 0 && (
              <span className="notification-badge">{notices.length}</span>
            )}
          </button>

          {showNotifications && (
            <div className="notification-popup">
              <div className="notification-header">
                <div>
                  <h3>Notifications</h3>
                  <span>Recent updates from BookNest</span>
                </div>
                <button
                  type="button"
                  className="notification-close-icon"
                  onClick={() => setShowNotifications(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="notification-list">
                {notices.length > 0 ? (
                  notices.map(notice => (
                    <div className="notification-item" key={notice.id}>
                      <span className="notification-icon">
                        {notice.type === "book"
                          ? <BookOpen size={19} />
                          : <UserPlus size={19} />}
                      </span>
                      <p>{notice.text}</p>
                    </div>
                  ))
                ) : (
                  <div className="notification-empty">
                    <BellRing size={32} />
                    <h4>All caught up!</h4>
                    <p>New requests and registrations will appear here.</p>
                  </div>
                )}
              </div>

              <button
                type="button"
                className="notification-footer-btn"
                onClick={() => setShowNotifications(false)}
              >
                Close Notifications
              </button>
            </div>
          )}
        </div>

        <UserCircle size={28} />
        <span>Admin</span>
      </div>
    </nav>
  );
}

export default Navbar;