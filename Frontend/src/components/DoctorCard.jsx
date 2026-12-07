import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getInitials } from "../utils/format";
import "./DoctorCard.css";

export default function DoctorCard({ doctor }) {
  const { user } = useAuth();
  const canBook = doctor.is_available && user?.role !== "doctor";

  let disabledLabel = "Unavailable";
  if (doctor.is_available && user?.role === "doctor") {
    disabledLabel = "Patients only";
  }

  return (
    <article className="doctor-card">
      <div className="doctor-top">
        <span className="avatar" aria-hidden="true">
          {getInitials(doctor.name)}
        </span>
        <div>
          <h3>{doctor.name}</h3>
          <span className="doctor-specialty">{doctor.specialty}</span>
          <p className="doctor-rating">
            <span className="star" aria-hidden="true">★</span>{" "}
            <strong>{doctor.rating}</strong>{" "}
            <span className="reviews">({doctor.reviews} reviews)</span>
          </p>
        </div>
      </div>

      <p className="doctor-bio">{doctor.bio}</p>

      <dl className="doctor-meta">
        <div>
          <dt>Experience</dt>
          <dd>{doctor.experience}</dd>
        </div>
        <div>
          <dt>Consultation Fee</dt>
          <dd>{doctor.fee}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <span
              className={
                doctor.is_available
                  ? "badge badge-available"
                  : "badge badge-unavailable"
              }
            >
              {doctor.is_available ? "Available" : "Unavailable"}
            </span>
          </dd>
        </div>
      </dl>

      {canBook ? (
        <Link to={`/book/${doctor.id}`} className="btn btn-primary btn-block">
          Book Appointment
        </Link>
      ) : (
        <button type="button" className="btn btn-block" disabled>
          {disabledLabel}
        </button>
      )}
    </article>
  );
}
