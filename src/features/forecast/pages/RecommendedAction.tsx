import { useState, useMemo } from "react";
import "./RecommendedAction.css";

interface ActionItem {
  id: number;
  title: string;
  effectiveness: "Highly Effective" | "Effective" | "Limited Impact";
  description: string;
  responsibleAgency: string;
  reason: string;
}

const mockActions: ActionItem[] = [
  {
    id: 1,
    title: "Reduce industrial emissions temporarily",
    effectiveness: "Highly Effective",
    description:
      "Implement temporary emission reduction measures at industrial facilities during peak pollution hours",
    responsibleAgency: "Local Government",
    reason: "PM2.5 levels increased rapidly due to industrial activity",
  },
  {
    id: 2,
    title: "Encourage residents to limit outdoor activities",
    effectiveness: "Effective",
    description:
      "Launch public awareness campaign to advise residents to stay indoors and limit outdoor exposure",
    responsibleAgency: "Local Government",
    reason:
      "Air quality index exceeds safe levels, increased health risk for vulnerable populations",
  },
  {
    id: 3,
    title: "Increase frequency of street-side water spraying",
    effectiveness: "Limited Impact",
    description:
      "Deploy water spraying trucks to spray roads more frequently to suppress dust particles",
    responsibleAgency: "City Environment Service",
    reason:
      "Dust and PM10 levels elevated, water spraying can temporarily reduce airborne particles",
  },
  {
    id: 4,
    title: "Restrict heavy vehicles during peak hours",
    effectiveness: "Effective",
    description:
      "Limit the operation of heavy trucks and construction vehicles in the city center during rush hours to reduce exhaust fumes.",
    responsibleAgency: "Department of Transport",
    reason:
      "Traffic congestion contributes significantly to elevated NO2 and PM2.5 levels in urban areas",
  },
];

type SortBy = "efficiency" | "agency";

const RecommendedAction = () => {
  const [sortBy, setSortBy] = useState<SortBy>("efficiency");
  const selectedProvince = "Ho Chi Minh City";

  const sortedActions = useMemo(() => {
    const actionsToSort = [...mockActions];

    if (sortBy === "efficiency") {
      const efficiencyOrder = ["Highly Effective", "Effective", "Limited Impact"];
      return actionsToSort.sort(
        (a, b) =>
          efficiencyOrder.indexOf(a.effectiveness) -
          efficiencyOrder.indexOf(b.effectiveness)
      );
    } else {
      // Sort by agency
      return actionsToSort.sort((a, b) =>
        a.responsibleAgency.localeCompare(b.responsibleAgency)
      );
    }
  }, [sortBy]);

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
    <div className="recommended-action-container">
      {/* Header */}
      <div className="action-header">
        <div className="header-content">
          <h1 className="page-title">Recommended Action</h1>
          <p className="page-subtitle">
            High Air Pollution Detected at {selectedProvince}
          </p>
        </div>

        {/* Sort Controls */}
        <div className="sort-controls">
          <span className="sort-label">Sort by:</span>
          <button
            className={`sort-button ${sortBy === "efficiency" ? "active" : ""}`}
            onClick={() => setSortBy("efficiency")}
          >
            Efficiency
          </button>
          <button
            className={`sort-button ${sortBy === "agency" ? "active" : ""}`}
            onClick={() => setSortBy("agency")}
          >
            Agency
          </button>
        </div>
      </div>

      {/* Action Cards List */}
      <div className="action-cards-list">
        {sortedActions.map((action) => (
          <div key={action.id} className="action-card">
            {/* Row 1: Title + Effectiveness Badge */}
            <div className="card-row-1">
              <h2 className="action-title">{action.title}</h2>
              <span
                className={`effectiveness-badge ${getEffectivenessClass(
                  action.effectiveness
                )}`}
              >
                {action.effectiveness}
              </span>
            </div>

            {/* Row 2: Description */}
            <div className="card-row-2">
              <span className="pill-label">Description</span>
              <p className="action-description">{action.description}</p>
            </div>

            {/* Row 3: Grid Layout (Agency, Reason, Action Button) */}
            <div className="card-row-3">
              <div className="grid-col-1">
                <span className="pill-label">Responsible Agency</span>
                <p className="grid-text">{action.responsibleAgency}</p>
              </div>

              <div className="grid-col-2">
                <span className="pill-label">Reason</span>
                <p className="grid-text">{action.reason}</p>
              </div>

              <div className="grid-col-3">
                <button className="view-details-btn">View Details</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecommendedAction;
