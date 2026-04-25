import React, { useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./WhatIfDetail.module.css";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteIcon from "@mui/icons-material/Delete";

interface WhatIfScenario {
  id: string;
  name: string;
  category: string;
  description: string;
  date: string;
  parameters?: Record<string, string | number>;
  results?: {
    pm25: number;
    pm10: number;
    temperature: number;
    humidity: number;
  };
}

interface RecommendedAction {
  id: string;
  name: string;
  category: string;
  description: string;
  priority: "High" | "Medium" | "Low";
}

// Mock What-If Scenarios with detailed data
const mockWhatIfScenarios: Record<string, WhatIfScenario> = {
  "wif-1": {
    id: "wif-1",
    name: "High Traffic Scenario",
    category: "Traffic Simulation",
    description:
      "Simulates high traffic conditions in Ho Chi Minh City during peak hours with increased emissions.",
    date: "2026-03-20",
    parameters: {
      "Traffic Volume": "120% of normal",
      "Vehicle Count": "850,000 vehicles",
      "Peak Duration": "3 hours",
      Location: "Ho Chi Minh City",
    },
    results: {
      pm25: 85,
      pm10: 142,
      temperature: 32,
      humidity: 68,
    },
  },
  "wif-2": {
    id: "wif-2",
    name: "Industrial Leak",
    category: "Industrial Incident",
    description:
      "Models the impact of a chemical leak from an industrial facility in the manufacturing zone.",
    date: "2026-03-15",
    parameters: {
      "Chemical Type": "Sulfur Dioxide (SO2)",
      "Leak Volume": "500 kg",
      "Duration": "2 hours",
      Location: "Binh Duong Manufacturing Zone",
    },
    results: {
      pm25: 120,
      pm10: 180,
      temperature: 31,
      humidity: 72,
    },
  },
  "wif-3": {
    id: "wif-3",
    name: "Natural Disaster Response",
    category: "Disaster Planning",
    description:
      "Tests environmental response procedures during natural disasters with flooding and landslides.",
    date: "2026-03-10",
    parameters: {
      "Rainfall": "300mm over 6 hours",
      "Wind Speed": "80 km/h",
      "Flood Area": "150 km²",
      Location: "Southern Region",
    },
    results: {
      pm25: 45,
      pm10: 65,
      temperature: 28,
      humidity: 88,
    },
  },
};

// Mock Recommended Actions for What-If Scenarios
const mockRecommendedActionsByWhatIf: Record<string, RecommendedAction[]> = {
  "wif-1": [
    {
      id: "ra-1",
      name: "Emission Control Protocol",
      category: "Action Plan",
      description:
        "Comprehensive strategy to reduce vehicle emissions by 25% through traffic optimization and congestion pricing.",
      priority: "High",
    },
    {
      id: "ra-2",
      name: "Public Awareness Campaign",
      category: "Communication",
      description:
        "Multi-channel campaign to educate citizens about environmental protection and sustainable practices.",
      priority: "Medium",
    },
    {
      id: "ra-3",
      name: "Infrastructure Upgrade",
      category: "Development",
      description:
        "Plan to upgrade public transportation systems to reduce overall carbon footprint and congestion.",
      priority: "High",
    },
  ],
  "wif-2": [
    {
      id: "ra-4",
      name: "Emergency Response Protocol",
      category: "Safety",
      description:
        "Immediate containment and evacuation procedures for chemical incidents.",
      priority: "High",
    },
    {
      id: "ra-5",
      name: "Industrial Facility Inspection",
      category: "Monitoring",
      description:
        "Enhanced inspection and maintenance schedules for industrial facilities to prevent leaks.",
      priority: "High",
    },
    {
      id: "ra-6",
      name: "Community Health Monitoring",
      category: "Health",
      description:
        "Establish health monitoring programs for residents in industrial zones.",
      priority: "Medium",
    },
  ],
  "wif-3": [
    {
      id: "ra-7",
      name: "Disaster Preparedness Plan",
      category: "Planning",
      description:
        "Comprehensive disaster preparedness and response coordination across agencies.",
      priority: "High",
    },
    {
      id: "ra-8",
      name: "Infrastructure Resilience",
      category: "Development",
      description:
        "Invest in climate-resilient infrastructure and early warning systems.",
      priority: "High",
    },
    {
      id: "ra-9",
      name: "Community Training Program",
      category: "Education",
      description:
        "Regular training and drills for communities in disaster-prone areas.",
      priority: "Medium",
    },
  ],
};

const WhatIfDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [deletedActions, setDeletedActions] = useState<Set<string>>(new Set());

  const scenario = useMemo(() => {
    return id && mockWhatIfScenarios[id] ? mockWhatIfScenarios[id] : null;
  }, [id]);

  const recommendedActions = useMemo(() => {
    if (!id) return [];
    const actions = mockRecommendedActionsByWhatIf[id] || [];
    return actions.filter(action => !deletedActions.has(action.id));
  }, [id, deletedActions]);

  const handleDeleteAction = (actionId: string) => {
    setDeletedActions(prev => new Set([...prev, actionId]));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return styles.priorityHigh;
      case "Medium":
        return styles.priorityMedium;
      case "Low":
        return styles.priorityLow;
      default:
        return "";
    }
  };

  const getPriorityButtonColor = (priority: string) => {
    switch (priority) {
      case "High":
        return styles.btnHigh;
      case "Medium":
        return styles.btnMedium;
      case "Low":
        return styles.btnLow;
      default:
        return "";
    }
  };

  if (!scenario) {
    return (
      <div className={styles.container}>
        <div className={styles.errorMessage}>Scenario not found</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <button
          className={styles.backBtn}
          onClick={() => navigate("/saved-scenario")}
          title="Back to Local Storage"
        >
          <ArrowBackIcon fontSize="small" />
          <span>Back</span>
        </button>
        <h1 className={styles.title}>{scenario.name}</h1>
      </div>

      {/* Main Content */}
      <div className={styles.content}>
        {/* Left Column: Scenario Info */}
        <div className={styles.infoSection}>
          <div className={styles.infoCard}>
            <h2 className={styles.sectionTitle}>Scenario Information</h2>

            {/* Category & Date */}
            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.label}>Category</span>
                <span className={styles.badge}>{scenario.category}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.label}>Date</span>
                <span className={styles.value}>{scenario.date}</span>
              </div>
            </div>

            {/* Description */}
            <div className={styles.infoItem}>
              <span className={styles.label}>Description</span>
              <p className={styles.description}>{scenario.description}</p>
            </div>

            {/* Parameters */}
            {scenario.parameters && Object.keys(scenario.parameters).length > 0 && (
              <div className={styles.parametersSection}>
                <h3 className={styles.subsectionTitle}>Parameters</h3>
                <div className={styles.parametersList}>
                  {Object.entries(scenario.parameters).map(([key, value]) => (
                    <div key={key} className={styles.parameterItem}>
                      <span className={styles.paramLabel}>{key}</span>
                      <span className={styles.paramValue}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Results */}
            {scenario.results && (
              <div className={styles.resultsSection}>
                <h3 className={styles.subsectionTitle}>Results</h3>
                <div className={styles.resultsList}>
                  <div className={styles.resultItem}>
                    <span className={styles.resultLabel}>PM2.5</span>
                    <span className={styles.resultValue}>{scenario.results.pm25} µg/m³</span>
                  </div>
                  <div className={styles.resultItem}>
                    <span className={styles.resultLabel}>PM10</span>
                    <span className={styles.resultValue}>{scenario.results.pm10} µg/m³</span>
                  </div>
                  <div className={styles.resultItem}>
                    <span className={styles.resultLabel}>Temperature</span>
                    <span className={styles.resultValue}>{scenario.results.temperature}°C</span>
                  </div>
                  <div className={styles.resultItem}>
                    <span className={styles.resultLabel}>Humidity</span>
                    <span className={styles.resultValue}>{scenario.results.humidity}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Recommended Actions */}
        <div className={styles.actionsSection}>
          <div className={styles.actionsCard}>
            <h2 className={styles.sectionTitle}>Recommended Actions</h2>
            <div className={styles.actionsList}>
              {recommendedActions.length === 0 ? (
                <div className={styles.emptyState}>No recommended actions</div>
              ) : (
                recommendedActions.map((action) => (
                  <div key={action.id} className={styles.actionItem}>
                    {/* Left Wrapper: Priority Badge + Content */}
                    <div className={styles.actionLeftWrapper}>
                      {/* Priority Badge */}
                      <div className={`${styles.priorityBadge} ${getPriorityColor(action.priority)}`}>
                        {action.priority}
                      </div>

                      {/* Action Content */}
                      <div className={styles.actionContent}>
                        <h4 className={styles.actionName}>{action.name}</h4>
                        <span className={styles.actionCategory}>{action.category}</span>
                        <p className={styles.actionDescription}>{action.description}</p>
                      </div>
                    </div>

                    {/* Right Wrapper: Buttons */}
                    <div className={styles.actionButtonsWrapper}>
                      <button className={`${styles.viewDetailBtn} ${getPriorityButtonColor(action.priority)}`}>
                        View Detail
                      </button>
                      <button
                        className={styles.deleteActionBtn}
                        onClick={() => handleDeleteAction(action.id)}
                        title="Remove action"
                      >
                        <DeleteIcon fontSize="small" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatIfDetail;
