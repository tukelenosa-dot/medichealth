import usePageTitle from "../hooks/usePageTitle";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getDoctor,
  getBookedSlots,
  listAppointments,
  createAppointment,
  todayString,
  TIME_SLOTS,
} from "../api";
import { getInitials, formatDate, formatTime } from "../utils/format";

function isPastSlot(date, slot) {
  if (date !== todayString()) return false;
  const now = new Date();
  const [hours, minutes] = slot.split(":").map(Number);
  return hours * 60 + minutes <= now.getHours() * 60 + now.getMinutes();
}

export default function Book() {
  usePageTitle("Book an appointment");
  const { id } = useParams();
  const { user } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [bookedSlots, setBookedSlots] = useState([]);
  const [myBooked, setMyBooked] = useState([]);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    let ignore = false;
    getDoctor(id)
      .then((data) => {
        if (!ignore) setDoctor(data);
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message || "Could not load this doctor.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  // The patient's own active bookings, so times they already have are disabled.
  useEffect(() => {
    let ignore = false;
    listAppointments(user.id)
      .then((list) => {
        if (!ignore) setMyBooked(list.filter((a) => a.status === "booked"));
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [user.id]);

  // Load the taken times whenever the chosen date changes.
  useEffect(() => {
    if (!date) return;
    let ignore = false;
    getBookedSlots(id, date).then((slots) => {
      if (!ignore) setBookedSlots(slots);
    });
    return () => {
      ignore = true;
    };
  }, [id, date]);

  function handleDateChange(event) {
    setDate(event.target.value);
    setTime("");
    setBookedSlots([]);
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!date) {
      setFormError("Choose a date.");
      return;
    }
    if (!time) {
      setFormError("Choose a time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const appointment = await createAppointment(user.id, {
        doctorId: doctor.id,
        date,
        time,
        reason,
      });
      setMyBooked((list) => [...list, appointment]);
      setConfirmed(appointment);
    } catch (error) {
      setFormError(error.message || "Could not book the appointment. Please try again.");
      setTime("");
      setBookedSlots(await getBookedSlots(doctor.id, date));
    } finally {
      setSubmitting(false);
    }
  }

  const clashes = (slot) => myBooked.some((a) => a.date === date && a.time === slot);

  function bookAnother() {
    setConfirmed(null);
    setDate("");
    setTime("");
    setReason("");
    setBookedSlots([]);
  }

  if (loading) {
    return (
      <main className="page">
        <div className="state" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Loading...</p>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="page">
        <div className="container state">
          <p className="alert alert-error" role="alert">
            {loadError}
          </p>
          <Link to="/doctors" className="btn btn-primary">
            Back to doctors
          </Link>
        </div>
      </main>
    );
  }

  if (confirmed) {
    return (
      <main className="page">
        <div className="container">
          <div className="card confirmation" role="status">
            <span className="check-circle" aria-hidden="true">✓</span>
            <h2>Appointment booked</h2>
            <p>Your appointment has been saved.</p>
            <dl className="detail-list">
              <div>
                <dt>Doctor</dt>
                <dd>{doctor.name}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{formatDate(confirmed.date)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{formatTime(confirmed.time)}</dd>
              </div>
            </dl>
            <div className="confirmation-actions">
              <Link to="/appointments" className="btn btn-primary">
                View My Appointments
              </Link>
              <button type="button" className="btn btn-outline" onClick={bookAnother}>
                Book another
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <h1>Book an Appointment</h1>
          <p>Choose a date and time with {doctor.name}.</p>
        </div>

        <div className="book-grid">
          <div className="card">
            {!doctor.is_available ? (
              <p className="alert alert-error" role="alert">
                {doctor.name} is not available for booking right now.
              </p>
            ) : (
              <form className="book-form" onSubmit={handleSubmit} noValidate>
                {formError && (
                  <p className="alert alert-error" role="alert">
                    {formError}
                  </p>
                )}

                <div>
                  <label className="control-label" htmlFor="date">
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    className="control"
                    min={todayString()}
                    value={date}
                    onChange={handleDateChange}
                  />
                </div>

                <div>
                  <span className="control-label" id="slots-label">
                    Time
                  </span>
                  {date ? (
                    <div className="slots" role="group" aria-labelledby="slots-label">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className="slot"
                          aria-pressed={time === slot}
                          disabled={
                            bookedSlots.includes(slot) ||
                            isPastSlot(date, slot) ||
                            clashes(slot)
                          }
                          title={
                            clashes(slot)
                              ? "You already have an appointment at this time"
                              : undefined
                          }
                          onClick={() => setTime(slot)}
                        >
                          {formatTime(slot)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="summary-bio">Pick a date to see available times.</p>
                  )}
                </div>

                <div>
                  <label className="control-label" htmlFor="reason">
                    Reason for visit (optional)
                  </label>
                  <textarea
                    id="reason"
                    className="control"
                    maxLength={200}
                    placeholder="A short note for the doctor"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={submitting}
                >
                  {submitting ? "Booking..." : "Confirm Booking"}
                </button>
              </form>
            )}
          </div>

          <aside className="card" aria-label="Doctor summary">
            <div className="summary-top">
              <span className="avatar" aria-hidden="true">
                {getInitials(doctor.name)}
              </span>
              <div>
                <h2>{doctor.name}</h2>
                <span className="doctor-specialty">{doctor.specialty}</span>
              </div>
            </div>
            <p className="summary-bio">{doctor.bio}</p>
            <dl className="summary-list">
              <div>
                <dt>Experience</dt>
                <dd>{doctor.experience}</dd>
              </div>
              <div>
                <dt>Consultation Fee</dt>
                <dd>{doctor.fee}</dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </main>
  );
}
