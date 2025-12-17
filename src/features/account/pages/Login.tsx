import "./Login.css";
import full_logo from "../../../assets/full_logo.png";
import { Link } from "react-router-dom";
import { useState } from "react";
import apiClient from "../../../services/apiClient";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const response = await apiClient.post("/auth/token/", {
        username,
        password,
      });
      console.log("Login successful:", response.data);
      
      // Save tokens to localStorage
      // localStorage.setItem("accessToken", response.data.access);
      // localStorage.setItem("refreshToken", response.data.refresh);
      
      // Navigate to home
      window.location.href = "/";
    } catch (error: any) {
      console.error("Login failed:", error);
      setError(
        error.response?.data?.message || "Login failed. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="login">
      <div className="login-left">
        <Link to="/">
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

          <a href="#" className="login-forgot-password">
            Forgot Password?
          </a>

          {error && <div className="error-message">{error}</div>}

          <button 
            className="btn-primary" 
            type="submit"
            disabled={loading}
          >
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
