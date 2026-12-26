import React, { useEffect, useState } from "react";
import { Activity, RefreshCw, Clock, User, Info } from "lucide-react";
import { api } from "../lib/api";

function formatDate(value) {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function formatLabel(value) {
  if (!value) return "N/A";

  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, char => char.toUpperCase());
}

function formatDetails(details) {
  if (!details) return [];

  let data = details;

  if (typeof details === "string") {
    try {
      data = JSON.parse(details);
    } catch {
      return [{ label: "Details", value: details }];
    }
  }

  if (typeof data !== "object" || Array.isArray(data)) {
    return [{ label: "Details", value: String(data) }];
  }

  return Object.entries(data).map(([key, value]) => ({
    label: formatLabel(key),
    value:
      value === null || value === undefined
        ? "N/A"
        : typeof value === "object"
          ? JSON.stringify(value)
          : formatLabel(String(value))
  }));
}

export default function ActivityPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await api("/admin/activity");
      setItems(data.activities || []);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="dashboard activity-page">

      <div className="activity-heading">
        <div>
          <h2>
            <Activity size={24} />
            Activity Monitor
          </h2>

          <p className="welcome">
            Recent account and library changes.
            Passwords and OTP values are never logged.
          </p>
        </div>

        <button
          className="activity-refresh"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "refresh-spin" : ""}
          />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="recent-books activity-table-card">

        <div className="activity-card-heading">
          <h3>Activity History</h3>
          <span>{items.length} Activities</span>
        </div>

        {loading && items.length === 0 ? (
          <div className="activity-empty">
            Loading activity records...
          </div>
        ) : items.length === 0 ? (
          <div className="activity-empty">
            No activity records available.
          </div>
        ) : (

          <div className="activity-table-wrapper">
            <table className="activity-table">

              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Details</th>
                  <th>IP Address</th>
                </tr>
              </thead>

              <tbody>
                {items.map(item => {
                  const details = formatDetails(item.details);

                  return (
                    <tr key={item.id}>

                      <td>
                        <span className="activity-date">
                          <Clock size={14} />
                          {formatDate(item.created_at)}
                        </span>
                      </td>

                      <td>
                        <span className="activity-actor">
                          <User size={15} />
                          {item.actor_name || "System"}
                        </span>
                      </td>

                      <td>
                        <span className="activity-action">
                          {formatLabel(item.action)}
                        </span>
                      </td>

                      <td>
                        {item.target_name ||
                          `${formatLabel(item.entity_type)} #${item.entity_id || ""}`}
                      </td>

                      <td>
                        <div className="activity-details">
                          {details.length ? (
                            details.map((detail, index) => (
                              <div key={index}>
                                <strong>{detail.label}:</strong>{" "}
                                <span>{detail.value}</span>
                              </div>
                            ))
                          ) : (
                            <span className="activity-no-details">
                              No additional details
                            </span>
                          )}
                        </div>
                      </td>

                      <td>{item.ip_address || "N/A"}</td>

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