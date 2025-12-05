import "./Login.css";
import full_logo from "../../../assets/full_logo.png";
import { Link } from "react-router-dom";

function Login() {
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

        <form className="login-form">
          <label className="login-label-username">Username</label>
          <input
            className="text-field-input"
            type="text"
            placeholder="Enter your username"
          />

          <label className="login-label-password">Password</label>
          <input
            className="password-field-input"
            type="password"
            placeholder="Enter your password"
          />

          <a href="#" className="login-forgot-password">
            Forgot Password?
          </a>

          <button className="btn-primary" type="submit">
            Login
          </button>

          <div className="login-register-link">
            Not a member? <a href="/register">Register now</a>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;
