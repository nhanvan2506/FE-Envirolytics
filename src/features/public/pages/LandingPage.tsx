import { useNavigate } from "react-router-dom";
import PublicNavbar from "../components/PublicNavbar";
import monitorIcon from "../../../assets/monitor.svg";
import forecastIcon from "../../../assets/forecast.svg";
import simulationIcon from "../../../assets/systemlog.svg";
import "../public.css";

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      id: 1,
      title: "Real-time Data",
      description:
        "Monitor air quality, temperature, and environmental metrics in real-time across your region.",
      icon: monitorIcon,
    },
    {
      id: 2,
      title: "Advanced Forecasting",
      description:
        "Predict air pollution trends and weather patterns with advanced machine learning algorithms.",
      icon: forecastIcon,
    },
    {
      id: 3,
      title: "Recommended Action",
      description:
        "Get intelligent recommendations and actionable insights to improve air quality and reduce pollution in your area.",
      icon: simulationIcon,
    },
  ];

  return (
    <div className="landing-page">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <h1 className="hero-headline">
              Smart Environmental Monitoring for a Greener Future
            </h1>
            <p className="hero-subtext">
              Empower your community with real-time air quality data, predictive
              forecasts, and intelligent tools to combat pollution and protect
              public health.
            </p>
            <button
              className="btn btn-hero"
              onClick={() => navigate("/register")}
            >
              Get Started
            </button>
          </div>
          <div className="hero-illustration">
            <svg viewBox="0 0 400 400" className="illustration-svg">
              <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1b7b4f" />
                  <stop offset="100%" stopColor="#0f4a2d" />
                </linearGradient>
              </defs>

              {/* Background Circle */}
              <circle cx="200" cy="200" r="180" fill="#e8f5e9" opacity="0.3" />

              {/* Earth/Globe representation */}
              <circle cx="200" cy="200" r="100" fill="url(#grad1)" />
              <circle cx="180" cy="180" r="30" fill="#d8ffdd" opacity="0.8" />
              <circle cx="230" cy="190" r="25" fill="#d8ffdd" opacity="0.6" />

              {/* Leaf accents */}
              <g transform="translate(150, 100)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="20"
                  ry="35"
                  fill="#1b7b4f"
                  opacity="0.7"
                />
                <line x1="0" y1="-35" x2="0" y2="35" stroke="#0f4a2d" />
              </g>

              <g transform="translate(280, 120)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="18"
                  ry="32"
                  fill="#48a85c"
                  opacity="0.8"
                />
                <line x1="0" y1="-32" x2="0" y2="32" stroke="#1b7b4f" />
              </g>

              {/* Data points */}
              <circle cx="150" cy="250" r="6" fill="#1b7b4f" />
              <circle cx="250" cy="260" r="5" fill="#48a85c" />
              <circle cx="200" cy="280" r="4" fill="#d8ffdd" />

              {/* Connecting lines */}
              <line
                x1="150"
                y1="250"
                x2="200"
                y2="200"
                stroke="#1b7b4f"
                strokeWidth="2"
                opacity="0.5"
              />
              <line
                x1="250"
                y1="260"
                x2="200"
                y2="200"
                stroke="#48a85c"
                strokeWidth="2"
                opacity="0.5"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section" id="features">
        <div className="features-container">
          <h2 className="section-title">Why Envirolytics?</h2>
          <p className="section-subtitle">
            Comprehensive tools to understand, predict, and improve your
            environment
          </p>

          <div className="features-grid">
            {features.map((feature) => (
              <div key={feature.id} className="feature-card">
                <img src={feature.icon} alt={feature.title} className="feature-icon" />
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-container">
          <h2 className="cta-title">Ready to Make a Difference?</h2>
          <p className="cta-text">
            Join Envirolytics to be updated with newest forcast
            and real-time enviromental data
          </p>
          <button
            className="btn btn-hero btn-large"
            onClick={() => navigate("/register")}
          >
            Create Your Account
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="public-footer">
        <div className="footer-content">
          <p>&copy; 2026 Envirolytics. All rights reserved.</p>
          <div className="footer-links">
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms of Service</a>
            <a href="#contact">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
