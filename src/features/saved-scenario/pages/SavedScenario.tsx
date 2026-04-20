import React, { useState } from "react";
import styles from "./SavedScenario.module.css";

interface SavedItem {
  id: string;
  name: string;
  category: string;
  description: string;
  date: string;
}

// Mock Data for What-If Scenarios
const mockWhatIfScenarios: SavedItem[] = [
  {
    id: "wif-1",
    name: "High Traffic Scenario",
    category: "Traffic Simulation",
    description:
      "Simulates high traffic conditions in Ho Chi Minh City during peak hours with increased emissions.",
    date: "2026-03-20",
  },
  {
    id: "wif-2",
    name: "Industrial Leak",
    category: "Industrial Incident",
    description:
      "Models the impact of a chemical leak from an industrial facility in the manufacturing zone.",
    date: "2026-03-15",
  },
  {
    id: "wif-3",
    name: "Natural Disaster Response",
    category: "Disaster Planning",
    description:
      "Tests environmental response procedures during natural disasters with flooding and landslides.",
    date: "2026-03-10",
  },
];

// Mock Data for Recommended Actions
const mockRecommendedActions: SavedItem[] = [
  {
    id: "ra-1",
    name: "Emission Control Protocol",
    category: "Action Plan",
    description:
      "Comprehensive strategy to reduce vehicle emissions by 25% through traffic optimization.",
    date: "2026-03-22",
  },
  {
    id: "ra-2",
    name: "Public Awareness Campaign",
    category: "Communication",
    description:
      "Multi-channel campaign to educate citizens about environmental protection and sustainable practices.",
    date: "2026-03-18",
  },
  {
    id: "ra-3",
    name: "Infrastructure Upgrade",
    category: "Development",
    description:
      "Plan to upgrade public transportation systems to reduce overall carbon footprint.",
    date: "2026-03-12",
  },
];

// Mock Data for Reports
const mockReports: SavedItem[] = [
  {
    id: "rep-1",
    name: "Q1 2026 Environmental Report",
    category: "Environmental",
    description:
      "Quarterly report on air quality, water conditions, and overall environmental status in Ho Chi Minh City.",
    date: "2026-03-25",
  },
  {
    id: "rep-2",
    name: "Air Quality Trends Analysis",
    category: "Analysis",
    description:
      "Detailed analysis of air quality trends over the past 12 months with predictive insights.",
    date: "2026-03-21",
  },
  {
    id: "rep-3",
    name: "Data Quality Assessment",
    category: "Technical",
    description:
      "Assessment of data collection methods and sensor accuracy across monitoring stations.",
    date: "2026-03-16",
  },
];

interface SectionProps {
  title: string;
  items: SavedItem[];
  onDelete: (id: string) => void;
}

const SavedItemsSection: React.FC<SectionProps> = ({ title, items, onDelete }) => {
  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <div className={styles.grid}>
        {items.map((item) => (
          <div key={item.id} className={styles.card}>
            {/* Row 1: Header */}
            <div className={styles.cardHeader}>
              <div className={styles.itemName}>{item.name}</div>
              <div className={styles.badge}>{item.category}</div>
            </div>

            {/* Row 2: Description */}
            <div className={styles.row}>
              <div className={styles.labelPill}>Description</div>
              <div className={styles.content}>{item.description}</div>
            </div>

            {/* Row 3: Date */}
            <div className={styles.row}>
              <div className={styles.labelPill}>Date</div>
              <div className={styles.meta}>{item.date}</div>
            </div>

            {/* Row 4: Action */}
            <div className={styles.actionRow}>
              <button className={styles.sendButton}>
                <span>View Detail</span>
              </button>
              <button 
                className={styles.deleteButton}
                onClick={() => onDelete(item.id)}
                title="Delete this item"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const SavedScenario: React.FC = () => {
  const [whatIfScenarios, setWhatIfScenarios] = useState<SavedItem[]>(mockWhatIfScenarios);
  const [recommendedActions, setRecommendedActions] = useState<SavedItem[]>(mockRecommendedActions);
  const [reports, setReports] = useState<SavedItem[]>(mockReports);

  const handleDeleteWhatIf = (id: string) => {
    setWhatIfScenarios(whatIfScenarios.filter(item => item.id !== id));
  };

  const handleDeleteAction = (id: string) => {
    setRecommendedActions(recommendedActions.filter(item => item.id !== id));
  };

  const handleDeleteReport = (id: string) => {
    setReports(reports.filter(item => item.id !== id));
  };

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Local Storage</h1>
      </div>

      {/* What-If Scenarios Section */}
      <SavedItemsSection
        title="What-If Simulation"
        items={whatIfScenarios}
        onDelete={handleDeleteWhatIf}
      />

      {/* Recommended Actions Section */}
      <SavedItemsSection
        title="Recommended Action"
        items={recommendedActions}
        onDelete={handleDeleteAction}
      />

      {/* Reports Section */}
      <SavedItemsSection
        title="Report"
        items={reports}
        onDelete={handleDeleteReport}
      />
    </div>
  );
};

export default SavedScenario;
