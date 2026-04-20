import "./Login.css";
import full_logo from "../../../assets/full_logo.png";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import apiClient from "../../../services/apiClient";
import { useUser } from "../../../context/UserContext";

function Login() {
  const navigate = useNavigate();
  const { fetchUser } = useUser();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiClient.post("/auth/login/", {
        username,
        password,
      });
      console.log("Login successful:", response.data);

      // Fetch user profile after successful login to populate context
      await fetchUser();

      // Navigate to home without page reload
      navigate("/dashboard/local-government", { replace: true });
    } catch (error) {
      console.error("Login failed:", error);

      // Extract error message from backend response
      let errorMessage = "Login failed. Please try again.";

      const errorObj = error as Record<string, unknown>;
      if (errorObj.response && typeof errorObj.response === "object") {
        const data = errorObj.response as Record<string, unknown>;
        // Handle different error response formats
        if (data.detail && typeof data.detail === "string") {
          errorMessage = data.detail;
        } else if (data.message && typeof data.message === "string") {
          errorMessage = data.message;
        } else if (data.non_field_errors) {
          errorMessage = Array.isArray(data.non_field_errors)
            ? (data.non_field_errors as string[]).join(", ")
            : String(data.non_field_errors);
        } else if (typeof data === "string") {
          errorMessage = data;
        }
      } else if (errorObj.message && typeof errorObj.message === "string") {
        errorMessage = errorObj.message;
      }

      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="login">
      <div className="login-left">
        <Link to="/dashboard/local-government">
          <div className="login-image">
            <img src={full_logo} alt="Envirolytics" />
          </div>
        </Link>

        {/*<div className="login-title">Welcome to</div>*/}
      </div>

      <div className="login-right">
        <div className="login-subtitle">Data-Driven Environmental Insights</div>

        <form className="login-form" onSubmit={handleLogin}>
          <label className="login-label-username">Username</label>
          <input
            className="text-field-input"
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <label className="login-label-password">Password</label>
          <input
            className="password-field-input"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="login-forgot-password">Forgot Password?</div>

          {error && <div className="error-message">{error}</div>}

          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className="login-register-link">
            Not a member? <Link to="/register">Register now</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;
