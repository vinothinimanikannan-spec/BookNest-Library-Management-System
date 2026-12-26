import React, { useEffect, useState } from "react";
import {
  Users,
  BookOpen,
  ClipboardList,
  BookCheck,
  Activity,
  ArrowUpRight,
  Clock
} from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

export default function Dashboard() {
  const [data, setData] = useState({
    users: 0,
    books: 0,
    pending: 0,
    issued: 0,
    recent: []
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/admin/dashboard")
      .then((result) => {
        setData({
          users: result.users || 0,
          books: result.books || 0,
          pending: result.pending || 0,
          issued: result.issued || 0,
          recent: result.recent || []
        });
      })
      .catch((error) => alert(error.message))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { title: "Students", count: data.users, icon: <Users />, color: "purple" },
    { title: "Books", count: data.books, icon: <BookOpen />, color: "blue" },
    { title: "Pending Requests", count: data.pending, icon: <ClipboardList />, color: "orange" },
    { title: "Issued Books", count: data.issued, icon: <BookCheck />, color: "green" }
  ];

  const formatDate = (value) => {
    if (!value) return "Recently";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value).replace("T", " ").slice(0, 16)
      : date.toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short"
        });
  };

  const formatAction = (value) => {
    return String(value || "Activity")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  return (
    <div className="dashboard">

      <div className="dashboard-heading">
        <div>
          <span className="dashboard-label">BOOKNEST ADMINISTRATION</span>
          <h2>Dashboard</h2>
          <p className="welcome">
            Live overview from the BookNest MySQL database.
          </p>
        </div>
        <div className="dashboard-date">
          <Clock size={16} />
          Library Overview
        </div>
      </div>

      <div className="stats-container">
        {cards.map((card) => (
          <div className="stat-card" key={card.title}>
            <div className={`stat-icon ${card.color}`}>
              {card.icon}
            </div>
            <div>
              <p>{card.title}</p>
              <h2>{loading ? "..." : card.count}</h2>
            </div>
            <ArrowUpRight className="stat-arrow" size={17} />
          </div>
        ))}
      </div>

      <div className="recent-books dashboard-activity">

        <div className="activity-title">
          <div>
            <span className="activity-subtitle">LIBRARY UPDATES</span>
            <h3>
              <Activity size={20} /> Recent Activity
            </h3>
            <p>Latest activities across your library.</p>
          </div>

          <Link to="/activity" className="activity-view-all">
            View All →
          </Link>
        </div>

        <div className="activity-list">
          {loading ? (
            <div className="activity-empty">Loading activities...</div>
          ) : data.recent.length > 0 ? (
            data.recent.map((item) => (
              <div className="activity-item" key={item.id}>
                <div className="activity-icon">
                  <BookOpen size={19} />
                </div>

                <div className="activity-info">
                  <strong>{item.actor_name || "System"}</strong>
                  <span>{formatAction(item.action)}</span>
                  <small>
                    {item.target_name || item.entity_type || "Library update"}
                  </small>
                </div>

                <time>{formatDate(item.created_at)}</time>
              </div>
            ))
          ) : (
            <div className="activity-empty">
              <BookOpen size={30} />
              <p>No recent activities yet.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}