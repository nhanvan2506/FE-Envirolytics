import "./Register.css";
import full_logo from "../../../assets/full_logo.png";
import { Link } from "react-router-dom";
import { useState } from "react";

export default function Register() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phoneNumber: "",
    location: "",
  });

  const [termsAccepted, setTermsAccepted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    if (type === "checkbox") {
      setTermsAccepted(checked);
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log("Register form submitted:", formData);
    // Add registration logic here
  };

  return (
    <div className="register">
      <div className="register-wrapper">
        {/* Header Section */}
        <div className="register-header">
          <div className="register-logo">
            <Link to="/">
              <img src={full_logo} alt="Envirolytics Logo" />
            </Link>
          </div>
          {/*<h1 className="register-page-title">Welcome</h1>*/}
        </div>

        {/* Main Content */}
        <div className="register-content">
          <form className="register-form" onSubmit={handleSubmit}>
            {/* Form Grid */}
            <div className="register-form-grid">
              {/* Column 1 */}
              <div className="register-column">
                {/* First Name / Username Field */}
                <div className="text-field">
                  <label className="register-label">Username</label>
                  <input
                    type="text"
                    name="firstName"
                    className="text-field-input"
                    placeholder="Enter your username"
                    value={formData.firstName}
                    onChange={handleChange}
                  />
                </div>

                {/* Password Field */}
                <div className="password-field">
                  <label className="register-label">Password</label>
                  <input
                    type="password"
                    name="password"
                    className="password-field-input"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>

                {/* Confirm Password Field */}
                <div className="confirm-password-field">
                  <label className="register-label">Rewrite Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    className="confirm-password-input"
                    placeholder="Rewrite your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Column 2 */}
              <div className="register-column">
                {/* Email Field */}
                <div className="text-field">
                  <label className="register-label">Email</label>
                  <input
                    type="email"
                    name="email"
                    className="text-field-input"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                {/* Phone Number Field */}
                <div className="text-field">
                  <label className="register-label">Phone Number</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    className="text-field-input"
                    placeholder="Enter your phone number"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                  />
                </div>

                {/* Location Field */}
                <div className="text-field">
                  <label className="register-label">Location</label>
                  <input
                    type="text"
                    name="location"
                    className="text-field-input"
                    placeholder="Enter your location"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="register-terms-wrapper">
              <div className="register-terms-checkbox">
                <input
                  type="checkbox"
                  id="termsCheckbox"
                  name="termsCheckbox"
                  checked={termsAccepted}
                  onChange={handleChange}
                  className="terms-checkbox-input"
                />
                <label htmlFor="termsCheckbox" className="terms-checkbox-label">
                  By accepting our terms, you consent to receiving notifications
                  from us via SMS on your mobile device.
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={!termsAccepted}
            >
              Sign up
            </button>
          </form>

          {/* Login Link */}
          <div className="register-login-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
