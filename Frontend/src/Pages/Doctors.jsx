import usePageTitle from "../hooks/usePageTitle";
import { useEffect, useState } from "react";
import { listDoctors } from "../api";
import DoctorCard from "../components/DoctorCard";

export default function Doctors() {
  usePageTitle("Our doctors");
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");

  useEffect(() => {
    let ignore = false;
    listDoctors()
      .then((data) => {
        if (!ignore) {
          setDoctors(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message || "Could not load doctors.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function retry() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  const specialties = [...new Set(doctors.map((d) => d.specialty))].sort();
  const query = search.trim().toLowerCase();
  const visible = doctors.filter(
    (d) =>
      (!specialty || d.specialty === specialty) &&
      (!query ||
        d.name.toLowerCase().includes(query) ||
        d.specialty.toLowerCase().includes(query))
  );

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <h1>Our Doctors</h1>
          <p>Find the right specialist and book a time that suits you.</p>
        </div>

        <div className="toolbar">
          <div>
            <label className="control-label" htmlFor="search">
              Search by name or specialty
            </label>
            <input
              id="search"
              type="search"
              className="control"
              placeholder="e.g. Cardiology"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div>
            <label className="control-label" htmlFor="specialty">
              Specialty
            </label>
            <select
              id="specialty"
              className="control"
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
            >
              <option value="">All specialties</option>
              {specialties.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="state" role="status">
            <span className="spinner" aria-hidden="true" />
            <p>Loading doctors...</p>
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
        ) : visible.length === 0 ? (
          <div className="state">
            <h2>No doctors found</h2>
            <p>Try a different name or specialty.</p>
          </div>
        ) : (
          <div className="doctor-grid">
            {visible.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
