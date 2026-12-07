import usePageTitle from "../hooks/usePageTitle";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { listDoctors } from "../api";
import { useAuth } from "../context/AuthContext";
import DoctorCard from "../components/DoctorCard";
import "./Home.css";

const stats = [
  { value: "500+", label: "Verified Doctors" },
  { value: "24/7", label: "Instant Booking" },
  { value: "100k+", label: "Happy Patients" },
];

const steps = [
  {
    number: "01",
    title: "Create an account",
    text: "Sign up in seconds to access your patient portal and manage upcoming visits effortlessly.",
  },
  {
    number: "02",
    title: "Choose a doctor",
    text: "Browse verified specialists by specialty, location, reviews, and clinical experience.",
  },
  {
    number: "03",
    title: "Book your slot",
    text: "Select an available date and time that fits your schedule and receive instant confirmation.",
  },
];

function NurseIllustration() {
  return (
    <svg
      viewBox="0 0 220 240"
      className="nurse"
      role="img"
      aria-label="Illustration of a friendly nurse holding a clipboard"
    >
      <ellipse cx="110" cy="228" rx="52" ry="5" fill="#dfe6f2" />
      {/* legs and shoes */}
      <rect x="86" y="140" width="20" height="78" rx="4" fill="#ffffff" stroke="#cbd5e1" />
      <rect x="114" y="140" width="20" height="78" rx="4" fill="#ffffff" stroke="#cbd5e1" />
      <path d="M82 218h26v8H78z" fill="#8a5a3c" />
      <path d="M112 218h26l4 8h-30z" fill="#8a5a3c" />
      {/* scrub top */}
      <path d="M78 84c0-10 10-16 32-16s32 6 32 16v62H78z" fill="#16867c" />
      <path d="M96 68l14 22 14-22" fill="#0f6b63" />
      {/* arms */}
      <path d="M78 88l-12 44 14 4 10-36z" fill="#16867c" />
      <path d="M142 88l10 40-24 12-6-12 14-6-6-26z" fill="#16867c" />
      <circle cx="68" cy="136" r="8" fill="#f3c9a8" />
      {/* clipboard */}
      <g transform="rotate(-8 150 118)">
        <rect x="126" y="86" width="44" height="58" rx="5" fill="#e8f1fb" stroke="#64748b" strokeWidth="2" />
        <rect x="140" y="82" width="16" height="8" rx="2" fill="#64748b" />
        <path d="M134 104h28M134 114h28M134 124h18" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="128" cy="134" r="8" fill="#f3c9a8" />
      {/* name tag and stethoscope */}
      <rect x="116" y="96" width="12" height="9" rx="2" fill="#ffffff" />
      <path d="M96 70c-2 22 4 34 14 34" fill="none" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      {/* head */}
      <rect x="102" y="52" width="16" height="18" rx="6" fill="#f3c9a8" />
      <circle cx="110" cy="40" r="22" fill="#f3c9a8" />
      <path d="M88 40c-2-20 12-28 26-26 14 2 20 14 18 28-6-10-14-14-26-14-8 0-14 4-18 12z" fill="#7a4a2b" />
      <path d="M130 26c14 2 18 20 10 32" fill="none" stroke="#7a4a2b" strokeWidth="9" strokeLinecap="round" />
      <circle cx="102" cy="42" r="2" fill="#1e293b" />
      <circle cx="118" cy="42" r="2" fill="#1e293b" />
      <path d="M103 51q7 6 14 0" fill="none" stroke="#b4533f" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  usePageTitle();
  const { user } = useAuth();
  const [featuredDoctors, setFeaturedDoctors] = useState([]);

  useEffect(() => {
    let ignore = false;
    listDoctors()
      .then((data) => {
        if (!ignore) setFeaturedDoctors(data.slice(0, 3));
      })
      .catch(() => {}); // the Home page simply shows no doctor cards if this fails
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <main>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-text">
            <span className="trust-badge">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                <path d="M8 12.5l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Trusted Healthcare Platform
            </span>

            <h1>Book your doctor appointment in minutes</h1>
            <p className="hero-sub">
              Find trusted healthcare professionals at MedicHealth, schedule
              visits instantly, and manage your health care with ease.
            </p>

            <div className="hero-actions">
              <Link to="/doctors" className="btn btn-primary">
                Browse Doctors
              </Link>
              {user ? (
                <Link
                  to={user.role === "patient" ? "/appointments" : "/patients"}
                  className="btn btn-outline"
                >
                  {user.role === "patient" ? "My Appointments" : "My Patients"}
                </Link>
              ) : (
                <Link to="/login" className="btn btn-outline">
                  Login / Register
                </Link>
              )}
            </div>

            <dl className="stats">
              {stats.map((stat) => (
                <div key={stat.label} className="stat">
                  <dt>{stat.value}</dt>
                  <dd>{stat.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="hero-visual">
            <div className="hero-card">
              <div className="hero-illustration">
                <NurseIllustration />
              </div>
              <div className="slot-box">
                <span className="slot-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                    <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </span>
                <div>
                  <strong>Next Available Slot</strong>
                  <p>Today at 2:30 PM with Dr. Jenkins</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-center">
            <h2>How It Works</h2>
            <p>Simple steps to get the medical attention you need without the hassle.</p>
          </div>

          <ol className="steps">
            {steps.map((step) => (
              <li key={step.number} className="step-card">
                <span className="step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Featured doctors */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Featured Doctors</h2>
              <p>Consult with top-rated medical experts across multiple specialties.</p>
            </div>
            <Link to="/doctors" className="text-link">
              View all doctors →
            </Link>
          </div>

          <div className="doctor-grid">
            {featuredDoctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
