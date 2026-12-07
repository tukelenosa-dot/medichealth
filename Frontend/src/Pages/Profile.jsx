import usePageTitle from "../hooks/usePageTitle";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Profile() {
  usePageTitle("My profile");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const initials = `${user.firstName[0] || ""}${user.lastName[0] || ""}`.toUpperCase();
  const isDoctor = user.role === "doctor";

  function handleLogout() {
    logout();
    toast.success("You have been logged out.");
    navigate("/");
  }

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <h1>My Profile</h1>
          <p>Your account details.</p>
        </div>

        <div className="card profile-card">
          <div className="profile-top">
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <div>
              <h2>
                {user.firstName} {user.lastName}
              </h2>
              <span className="badge badge-available">
                {isDoctor ? "Doctor" : "Patient"}
              </span>
            </div>
          </div>

          <dl className="detail-list">
            <div>
              <dt>{isDoctor ? "Staff ID" : "Patient ID"}</dt>
              <dd>{isDoctor ? user.staffId : user.patientId}</dd>
            </div>
            {isDoctor && (
              <div>
                <dt>Specialty</dt>
                <dd>{user.specialty}</dd>
              </div>
            )}
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{user.phone}</dd>
            </div>
            <div>
              <dt>Gender</dt>
              <dd style={{ textTransform: "capitalize" }}>{user.gender}</dd>
            </div>
          </dl>

          <div className="profile-actions">
            <Link to="/change-password" className="btn btn-outline">
              Change password
            </Link>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
