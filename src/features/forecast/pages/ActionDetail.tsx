import { useParams, useNavigate } from "react-router-dom";
import "./ActionDetail.css";

interface ActionItem {
  id: number;
  title: string;
  effectiveness: "Highly Effective" | "Effective" | "Limited Impact";
  urgency: "Critical" | "High" | "Medium" | "Low";
  description: string;
  responsibleAgency: string;
  reason: string;
  expectedOutcome: string;
}

// Mock data - same as in RecommendedAction.tsx
const mockActions: ActionItem[] = [
  {
    id: 1,
    title: "Reduce industrial emissions temporarily",
    effectiveness: "Highly Effective",
    urgency: "Critical",
    description:
      "Implement temporary emission reduction measures at industrial facilities during peak pollution hours",
    responsibleAgency: "Local Government",
    reason: "PM2.5 levels increased rapidly due to industrial activity",
    expectedOutcome:
      "Temporarily pausing emissions directly cuts off the primary source of PM2.5, yielding a 30% reduction in local concentration within 6 hours.",
  },
  {
    id: 2,
    title: "Encourage residents to limit outdoor activities",
    effectiveness: "Effective",
    urgency: "High",
    description:
      "Launch public awareness campaign to advise residents to stay indoors and limit outdoor exposure",
    responsibleAgency: "Local Government",
    reason:
      "Air quality index exceeds safe levels, increased health risk for vulnerable populations",
    expectedOutcome:
      "Reducing outdoor exposure protects vulnerable populations from inhaling harmful pollutants, preventing acute respiratory incidents and hospitalizations within 24-48 hours.",
  },
  {
    id: 3,
    title: "Increase frequency of street-side water spraying",
    effectiveness: "Limited Impact",
    urgency: "Medium",
    description:
      "Deploy water spraying trucks to spray roads more frequently to suppress dust particles",
    responsibleAgency: "City Environment Service",
    reason:
      "Dust and PM10 levels elevated, water spraying can temporarily reduce airborne particles",
    expectedOutcome:
      "Water spraying suppresses dust particles and temporary suspension, providing 15-20% reduction in PM10 levels for 2-4 hours after treatment.",
  },
  {
    id: 4,
    title: "Restrict heavy vehicles during peak hours",
    effectiveness: "Effective",
    urgency: "High",
    description:
      "Limit the operation of heavy trucks and construction vehicles in the city center during rush hours to reduce exhaust fumes.",
    responsibleAgency: "Department of Transport",
    reason:
      "Traffic congestion contributes significantly to elevated NO2 and PM2.5 levels in urban areas",
    expectedOutcome:
      "Restricting heavy vehicles reduces exhaust emissions by up to 25% in affected areas, lowering NO2 concentrations and improving urban air quality within 6-12 hours.",
  },
];

const ActionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Find the action by ID
  const action = mockActions.find((item) => item.id === parseInt(id || "0"));

  // If action not found, show error
  if (!action) {
    return (
      <div className="action-detail-container">
        <div className="error-page">
          <p className="error-message">Action not found</p>
          <button className="back-btn" onClick={() => navigate("/forecast/actions")}>
            ← Back to Actions
          </button>
        </div>
      </div>
    );
  }

  const getUrgencyClass = (urgency: string) => {
    switch (urgency) {
      case "Critical":
        return "urgency-critical";
      case "High":
        return "urgency-high";
      case "Medium":
        return "urgency-medium";
      case "Low":
        return "urgency-low";
      default:
        return "";
    }
  };

  const getEffectivenessClass = (effectiveness: string) => {
    switch (effectiveness) {
      case "Highly Effective":
        return "badge-high";
      case "Effective":
        return "badge-effective";
      case "Limited Impact":
        return "badge-limited";
      default:
        return "";
    }
  };

  return (
    <div className="action-detail-container">
      {/* Back Button */}
      <button className="back-btn" onClick={() => navigate("/forecast/actions")}>
        ← Back to Actions
      </button>

      {/* Header Section */}
      <div className="detail-header">
        <div className="header-top">
          <h1 className="detail-title">{action.title}</h1>
          <button className="save-btn" onClick={() => alert('Action saved to Local Storage!')}>
            Save
          </button>
        </div>

        {/* Badge Row */}
        <div className="badge-row">
          <span className={`urgency-badge ${getUrgencyClass(action.urgency)}`}>
            {action.urgency}
          </span>
          <span className={`effectiveness-badge ${getEffectivenessClass(action.effectiveness)}`}>
            {action.effectiveness}
          </span>
          <span className="agency-badge">{action.responsibleAgency}</span>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="content-sections">
        {/* Section 1: Overview & Trigger */}
        <div className="detail-section">
          <h2>Overview & Trigger</h2>
          <div className="section-content">
            <div className="content-section">
              <h3 className="section-label">Description</h3>
              <p className="section-text">{action.description}</p>
            </div>
            <div className="content-section">
              <h3 className="section-label">Why This Was Recommended</h3>
              <p className="section-text">{action.reason}</p>
            </div>
          </div>
        </div>

        {/* Section 2: Effectiveness Analysis */}
        <div className="detail-section">
          <h2>Effectiveness Analysis</h2>
          <div className="section-content">
            <div className="content-section">
              <h3 className="section-label">Why It Works & Expected Impact</h3>
              <p className="section-text">{action.expectedOutcome}</p>
            </div>
          </div>
        </div>

        {/* Section 3: Implementation Agency */}
        <div className="detail-section">
          <h2>Implementation Agency</h2>
          <div className="section-content">
            <div className="content-section">
              <h3 className="section-label">Responsible Agency</h3>
              <p className="section-text">{action.responsibleAgency}</p>
            </div>
            <div className="content-section">
              <h3 className="section-label">Standard Operating Procedures</h3>
              <ul className="procedures-list">
                <li>Coordinate with relevant departments for immediate deployment</li>
                <li>Monitor action effectiveness through real-time AQI sensors</li>
                <li>Provide regular updates to the public and stakeholders</li>
                <li>Document results for future reference and optimization</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActionDetail;
