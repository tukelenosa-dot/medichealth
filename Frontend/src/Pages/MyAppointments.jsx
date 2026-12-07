import usePageTitle from "../hooks/usePageTitle";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { listAppointments, cancelAppointment } from "../api";
import { formatDate, formatTime } from "../utils/format";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "booked", label: "Booked" },
  { value: "cancelled", label: "Cancelled" },
  { value: "completed", label: "Completed" },
];

const STATUS_LABELS = {
  booked: "Booked",
  cancelled: "Cancelled",
  completed: "Completed",
};

export default function MyAppointments() {
  usePageTitle("My appointments");
  const { user } = useAuth();
  const toast = useToast();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState("all");

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    let ignore = false;
    listAppointments(user.id)
      .then((data) => {
        if (!ignore) {
          setAppointments(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message || "Could not load your appointments.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, reloadKey]);

  // Close the confirmation box with the Escape key.
  useEffect(() => {
    if (!cancelTarget) return;
    function onKeyDown(event) {
      if (event.key === "Escape" && !cancelling) setCancelTarget(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cancelTarget, cancelling]);

  function retry() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  function openCancel(appointment) {
    setCancelError("");
    setCancelTarget(appointment);
  }

  async function confirmCancel() {
    setCancelling(true);
    setCancelError("");
    try {
      await cancelAppointment(user.id, cancelTarget.id);
      setAppointments((list) =>
        list.map((a) => (a.id === cancelTarget.id ? { ...a, status: "cancelled" } : a))
      );
      setCancelTarget(null);
      toast.success("Your appointment was cancelled.");
    } catch (err) {
      setCancelError(err.message || "Could not cancel the appointment.");
    } finally {
      setCancelling(false);
    }
  }

  const visible =
    filter === "all" ? appointments : appointments.filter((a) => a.status === filter);

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <h1>My Appointments</h1>
          <p>See your bookings and cancel one if your plans change.</p>
        </div>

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
            <p>Loading your appointments...</p>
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
        ) : appointments.length === 0 ? (
          <div className="state">
            <h2>No appointments yet</h2>
            <p>When you book a doctor, your appointment will show up here.</p>
            <Link to="/doctors" className="btn btn-primary">
              Book one
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className="state">
            <h2>Nothing here</h2>
            <p>You have no {filter} appointments.</p>
          </div>
        ) : (
          <ul className="appointment-list">
            {visible.map((appointment) => (
              <li key={appointment.id} className="card appointment-card">
                <div className="appointment-main">
                  <h2>{appointment.doctor?.name}</h2>
                  <span className="appointment-specialty">
                    {appointment.doctor?.specialty}
                  </span>
                  <p className="appointment-when">
                    {formatDate(appointment.date)} at {formatTime(appointment.time)}
                  </p>
                  {appointment.reason && (
                    <p className="appointment-reason">Reason: {appointment.reason}</p>
                  )}
                </div>

                <div className="appointment-side">
                  <span className={`badge status-${appointment.status}`}>
                    {STATUS_LABELS[appointment.status] || appointment.status}
                  </span>
                  {appointment.status === "booked" && (
                    <button
                      type="button"
                      className="btn btn-danger btn-small"
                      onClick={() => openCancel(appointment)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {cancelTarget && (
        <div className="modal-backdrop">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
          >
            <h2 id="cancel-title">Cancel this appointment?</h2>
            <p>
              {cancelTarget.doctor?.name}, {formatDate(cancelTarget.date)} at{" "}
              {formatTime(cancelTarget.time)}. The time slot will become available
              to other patients.
            </p>

            {cancelError && (
              <p className="alert alert-error" role="alert">
                {cancelError}
              </p>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
              >
                Keep appointment
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmCancel}
                disabled={cancelling}
              >
                {cancelling ? "Cancelling..." : "Yes, cancel it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
