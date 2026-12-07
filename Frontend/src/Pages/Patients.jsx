import usePageTitle from "../hooks/usePageTitle";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { listDoctorAppointments, completeAppointment, todayString } from "../api";
import { formatDate, formatTime } from "../utils/format";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "booked", label: "Upcoming" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_LABELS = {
  booked: "Booked",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function Patients() {
  usePageTitle("My patients");
  const { user } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("booked");

  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let ignore = false;
    listDoctorAppointments(user.id)
      .then((data) => {
        if (!ignore) {
          setItems(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message || "Could not load your patients.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, reloadKey]);

  function retry() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  async function markCompleted(item) {
    setBusyId(item.id);
    setActionError("");
    try {
      await completeAppointment(user.id, item.id);
      setItems((list) =>
        list.map((a) => (a.id === item.id ? { ...a, status: "completed" } : a))
      );
      toast.success(`Marked the visit with ${item.patient.name} as completed.`);
    } catch (err) {
      setActionError(err.message || "Could not update the appointment.");
    } finally {
      setBusyId(null);
    }
  }

  const today = todayString();
  const todayCount = items.filter((a) => a.status === "booked" && a.date === today).length;
  const upcomingCount = items.filter((a) => a.status === "booked").length;
  const completedCount = items.filter((a) => a.status === "completed").length;

  const visible = (filter === "all" ? items : items.filter((a) => a.status === filter)).sort(
    (a, b) =>
      filter === "booked"
        ? (a.date + a.time).localeCompare(b.date + b.time) // soonest first
        : (b.date + b.time).localeCompare(a.date + a.time) // newest first
  );

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <h1>My Patients</h1>
          <p>
            Patients who booked an appointment with you, and what they came
            for.
          </p>
        </div>

        {!loading && !error && (
          <div className="stat-cards">
            <div className="card stat-card">
              <strong>{todayCount}</strong>
              <span>Today</span>
            </div>
            <div className="card stat-card">
              <strong>{upcomingCount}</strong>
              <span>Upcoming</span>
            </div>
            <div className="card stat-card">
              <strong>{completedCount}</strong>
              <span>Completed</span>
            </div>
          </div>
        )}

        {actionError && (
          <p className="alert alert-error" role="alert" style={{ marginBottom: 16 }}>
            {actionError}
          </p>
        )}

        <div className="filter-tabs" role="group" aria-label="Filter appointments">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              className={filter === item.value ? "filter-tab active" : "filter-tab"}
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="state" role="status">
            <span className="spinner" aria-hidden="true" />
            <p>Loading your patients...</p>
          </div>
        ) : error ? (
          <div className="state">
            <p className="alert alert-error" role="alert">
              {error}
            </p>
            <button type="button" className="btn btn-primary" onClick={retry}>
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="state">
            <h2>No patients yet</h2>
            <p>When a patient books an appointment with you, it will appear here.</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="state">
            <h2>Nothing here</h2>
            <p>
              You have no {filter === "booked" ? "upcoming" : filter} appointments.
            </p>
          </div>
        ) : (
          <ul className="appointment-list">
            {visible.map((item) => (
              <li key={item.id} className="card appointment-card">
                <div className="appointment-main">
                  <h2>{item.patient.name}</h2>
                  <span className="appointment-specialty">
                    Patient ID: {item.patient.patientId || "N/A"}
                  </span>
                  <p className="appointment-when">
                    {formatDate(item.date)} at {formatTime(item.time)}
                  </p>
                  <p className="patient-meta">
                    <span className="cap">{item.patient.gender}</span>
                    {item.patient.phone && <> · {item.patient.phone}</>}
                  </p>

                  <div className="complaint">
                    <strong>Complaint</strong>
                    <p>{item.reason || "No complaint was given."}</p>
                  </div>
                </div>

                <div className="appointment-side">
                  <span className={`badge status-${item.status}`}>
                    {STATUS_LABELS[item.status] || item.status}
                  </span>
                  {item.status === "booked" && (
                    <button
                      type="button"
                      className="btn btn-primary btn-small"
                      onClick={() => markCompleted(item)}
                      disabled={busyId === item.id}
                    >
                      {busyId === item.id ? "Saving..." : "Mark completed"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
