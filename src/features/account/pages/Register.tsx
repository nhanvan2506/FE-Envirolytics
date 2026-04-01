import "./Register.css";
import full_logo from "../../../assets/full_logo.png";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import apiClient from "../../../services/apiClient";
import { VIETNAM_PROVINCES } from "../../../config/vietnam-province";
import { useUser } from "../../../context/UserContext";

export default function Register() {
  const navigate = useNavigate();
  const { fetchUser } = useUser();

  const [formData, setFormData] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    region_id: "",
  });

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setTermsAccepted(checked);
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Validate required fields
    if (
      !formData.username ||
      !formData.email ||
      !formData.password ||
      !formData.first_name ||
      !formData.last_name ||
      !formData.phone ||
      !formData.region_id
    ) {
      setError(
        "Username, email, password, first name, last name, phone, and location are required.",
      );
      setLoading(false);
      return;
    }

    // Validate password length
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setLoading(false);
      return;
    }

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      const response = await apiClient.post("/auth/users/", {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        region_id: formData.region_id,
      });

      console.log("Registration successful:", response.data);

      // Fetch user profile after successful registration to populate context
      await fetchUser();

      // Navigate to login page after successful registration
      navigate("/login");
    } catch (error) {
      console.error("Registration failed:", error);

      // Extract error message from backend response
      let errorMessage = "Registration failed. Please try again.";

      const errorObj = error as Record<string, unknown>;
      if (errorObj.response && typeof errorObj.response === "object") {
        const data = errorObj.response as Record<string, unknown>;

        // Handle field-specific errors (Django REST Framework format)
        if (
          typeof data === "object" &&
          !data.detail &&
          !data.message &&
          data !== null
        ) {
          const errorMessages: string[] = [];

          // Extract all field errors
          Object.keys(data).forEach((field) => {
            const fieldErrors = data[field];
            if (Array.isArray(fieldErrors)) {
              fieldErrors.forEach((msg) => {
                // Capitalize field name and format message
                const fieldName =
                  field.replace(/_/g, " ").charAt(0).toUpperCase() +
                  field.replace(/_/g, " ").slice(1);
                errorMessages.push(`• ${fieldName}: ${String(msg)}`);
              });
            } else if (typeof fieldErrors === "string") {
              const fieldName =
                field.replace(/_/g, " ").charAt(0).toUpperCase() +
                field.replace(/_/g, " ").slice(1);
              errorMessages.push(`• ${fieldName}: ${fieldErrors}`);
            }
          });

          if (errorMessages.length > 0) {
            errorMessage = errorMessages.join("\n");
          }
        }
        // Handle single error message
        else if (data.detail && typeof data.detail === "string") {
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
    <div className="register">
      <div className="register-wrapper">
        {/* Header Section */}
        <div className="register-header">
          <div className="register-logo">
            <Link to="/">
              <img src={full_logo} alt="Envirolytics Logo" />
            </Link>
          </div>
        </div>

        {/* Main Content */}
        <div className="register-content">
          <form className="register-form" onSubmit={handleSubmit}>
            {/* Form Grid */}
            <div className="register-form-grid">
              {/* Column 1 */}
              <div className="register-column">
                {/* Username Field */}
                <div className="text-field">
                  <label className="register-label">Username</label>
                  <input
                    type="text"
                    name="username"
                    className="text-field-input"
                    placeholder="Enter your username"
                    value={formData.username}
                    onChange={handleChange}
                    required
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
                    minLength={8}
                    required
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
                    required
                  />
                </div>

                {/* Phone Field */}
                <div className="text-field">
                  <label className="register-label">Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    className="text-field-input"
                    placeholder="Enter your phone number"
                    value={formData.phone}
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
                    required
                  />
                </div>

                {/* First Name Field */}
                <div className="text-field">
                  <label className="register-label">First Name</label>
                  <input
                    type="text"
                    name="first_name"
                    className="text-field-input"
                    placeholder="Enter your first name"
                    value={formData.first_name}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Last Name Field */}
                <div className="text-field">
                  <label className="register-label">Last Name</label>
                  <input
                    type="text"
                    name="last_name"
                    className="text-field-input"
                    placeholder="Enter your last name"
                    value={formData.last_name}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Location (Province) Dropdown */}
                <div className="text-field">
                  <label className="register-label">Location</label>
                  <select
                    name="region_id"
                    className="text-field-input"
                    value={formData.region_id}
                    onChange={handleChange}
                  >
                    <option value="">Select a province/city</option>
                    {VIETNAM_PROVINCES.map((province) => (
                      <option key={province.code} value={province.code}>
                        {province.name}
                      </option>
                    ))}
                  </select>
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
                  from us.
                </label>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div
                className="error-message"
                style={{
                  whiteSpace: "pre-line",
                  color: "#d32f2f",
                  backgroundColor: "#ffebee",
                  padding: "12px",
                  borderRadius: "4px",
                  marginBottom: "16px",
                  border: "1px solid #ef9a9a",
                }}
              >
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={!termsAccepted || loading}
            >
              {loading ? "Signing up..." : "Sign up"}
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
