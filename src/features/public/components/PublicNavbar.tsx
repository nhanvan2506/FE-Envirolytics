import { useNavigate } from "react-router-dom";
import fullLogo from "../../../assets/full_logo.png";
import "../public.css";

const PublicNavbar = () => {
  const navigate = useNavigate();

  return (
    <nav className="public-navbar">
      <div className="navbar-container">
        {/* Brand Logo - Center */}
        <div className="navbar-brand">
          <img src={fullLogo} alt="Envirolytics Logo" className="brand-logo-img" />
        </div>

        {/* Action Buttons - Right */}
        <div className="navbar-actions">
          <button
            className="btn btn-ghost"
            onClick={() => navigate("/login")}
          >
            Log In
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate("/register")}
          >
            Sign Up
          </button>
        </div>
      </div>
    </nav>
  );
};

export default PublicNavbar;
