import { useState } from "react";
import styles from "./ReportingPage.module.css";

interface SelectedAgency {
  id: string;
  name: string;
}

interface Province {
  code: number;
  name: string;
}

// Mock Vietnam Provinces
const VIETNAM_PROVINCES: Province[] = [
  { code: 1, name: "Hà Nội" },
  { code: 2, name: "Hồ Chí Minh City" },
  { code: 3, name: "Hải Phòng" },
  { code: 4, name: "Đà Nẵng" },
  { code: 5, name: "Cần Thơ" },
  { code: 6, name: "Hà Giang" },
  { code: 7, name: "Cao Bằng" },
  { code: 8, name: "Bạc Liêu" },
  { code: 79, name: "Ho Chi Minh City" },
];

interface Scenario {
  id: string;
  name: string;
}

interface ActionPlan {
  id: string;
  name: string;
}

const mockScenarios: Scenario[] = [
  { id: "none", name: "None" },
  { id: "s1", name: "Scenario A: High Traffic" },
  { id: "s2", name: "Scenario B: Industrial Leak" },
  { id: "s3", name: "Scenario C: Natural Disaster" },
];

const mockActionPlans: ActionPlan[] = [
  { id: "none", name: "None" },
  { id: "a1", name: "Plan A: Emission Control" },
  { id: "a2", name: "Plan B: Public Awareness" },
  { id: "a3", name: "Plan C: Infrastructure Upgrade" },
];

const ReportingPage = () => {
  const [selectedRegion, setSelectedRegion] = useState("79");
  const [dateFrom, setDateFrom] = useState("2024-01-01");
  const [dateTo, setDateTo] = useState("2024-12-31");
  const [reportFormat, setReportFormat] = useState<"pdf" | "excel">("pdf");
  const [agencyInput, setAgencyInput] = useState("");
  const [selectedAgencies, setSelectedAgencies] = useState<SelectedAgency[]>([]);

  // Forecast Data (Nested)
  const [includeForecastData, setIncludeForecastData] = useState(true);
  const [includeAirQuality, setIncludeAirQuality] = useState(true);
  const [includeTemperature, setIncludeTemperature] = useState(false);
  const [includeRainfall, setIncludeRainfall] = useState(true);

  // Hazard Alerts
  const [includeHazardAlerts, setIncludeHazardAlerts] = useState(true);

  // What-If Simulation (Dropdown)
  const [selectedScenario, setSelectedScenario] = useState("none");

  // Recommended Actions (Dropdown)
  const [selectedActionPlan, setSelectedActionPlan] = useState("none");

  // Mock agencies list
  const availableAgencies = [
    { id: "1", name: "Health Department" },
    { id: "2", name: "Traffic Police" },
    { id: "3", name: "Environmental Agency" },
    { id: "4", name: "Public Works" },
    { id: "5", name: "Urban Development" },
  ];

  const handleAddAgency = (agency: SelectedAgency) => {
    if (!selectedAgencies.find((a) => a.id === agency.id)) {
      setSelectedAgencies([...selectedAgencies, agency]);
      setAgencyInput("");
    }
  };

  const handleSelectAllAgencies = () => {
    const allAgencies = availableAgencies.filter(
      (agency) => !selectedAgencies.find((a) => a.id === agency.id)
    );
    setSelectedAgencies([...selectedAgencies, ...allAgencies]);
  };

  const handleRemoveAgency = (agencyId: string) => {
    setSelectedAgencies(selectedAgencies.filter((a) => a.id !== agencyId));
  };

  const handleGenerateReport = () => {
    const agencyNames = selectedAgencies.map((a) => a.name).join(", ");
    const message =
      selectedAgencies.length > 0
        ? `Report sent to: ${agencyNames}`
        : "Report generated successfully!";
    alert(message);
  };

  const filteredAgencies = availableAgencies.filter(
    (agency) =>
      agency.name.toLowerCase().includes(agencyInput.toLowerCase()) &&
      !selectedAgencies.find((a) => a.id === agency.id)
  );

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Report Generation</h1>
      </div>

      <div className={styles.mainGrid}>
        {/* Left Column - Configuration Panel */}
        <div className={styles.leftColumn}>
          {/* Report Basics */}
          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>Report Basics</h2>

            {/* Region/City Selection */}
            <div className={styles.regionGroup}>
              <label className={styles.label}>Region/City</label>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className={styles.input}
              >
                {VIETNAM_PROVINCES.map((province) => (
                  <option key={province.code} value={province.code}>
                    {province.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.dateRangeGroup}>
              <div className={styles.dateInput}>
                <label className={styles.label}>From</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className={styles.input}
                />
              </div>
              <div className={styles.dateInput}>
                <label className={styles.label}>To</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className={styles.input}
                />
              </div>
            </div>

            {/* Format Selection */}
            <div className={styles.formatGroup}>
              <label className={styles.label}>Report Format</label>
              <div className={styles.formatButtons}>
                <button
                  className={`${styles.formatButton} ${
                    reportFormat === "pdf" ? styles.active : ""
                  }`}
                  onClick={() => setReportFormat("pdf")}
                >
                  <span className={styles.formatIcon}>📄</span>
                  <span>PDF Document</span>
                </button>
                <button
                  className={`${styles.formatButton} ${
                    reportFormat === "excel" ? styles.active : ""
                  }`}
                  onClick={() => setReportFormat("excel")}
                >
                  <span className={styles.formatIcon}>📊</span>
                  <span>Excel Spreadsheet</span>
                </button>
              </div>
            </div>
          </div>

          {/* Content Inclusion */}
          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>Content Inclusion</h2>

            {/* Forecast Data (Grouped & Nested) */}
            <div className={styles.checkboxGroup}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={includeForecastData}
                  onChange={(e) => setIncludeForecastData(e.target.checked)}
                  className={styles.checkbox}
                />
                <span>Include Forecast Data</span>
              </label>
            </div>

            {includeForecastData && (
              <div className={styles.nestedCheckboxGroup}>
                <div className={styles.checkboxGroup}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={includeAirQuality}
                      onChange={(e) => setIncludeAirQuality(e.target.checked)}
                      className={styles.checkbox}
                    />
                    <span>Air Quality</span>
                  </label>
                </div>

                <div className={styles.checkboxGroup}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={includeTemperature}
                      onChange={(e) => setIncludeTemperature(e.target.checked)}
                      className={styles.checkbox}
                    />
                    <span>Temperature</span>
                  </label>
                </div>

                <div className={styles.checkboxGroup}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={includeRainfall}
                      onChange={(e) => setIncludeRainfall(e.target.checked)}
                      className={styles.checkbox}
                    />
                    <span>Rainfall</span>
                  </label>
                </div>
              </div>
            )}

            {/* Hazard Alerts */}
            <div className={styles.checkboxGroup}>
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={includeHazardAlerts}
                  onChange={(e) => setIncludeHazardAlerts(e.target.checked)}
                  className={styles.checkbox}
                />
                <span>Hazard Alerts</span>
              </label>
            </div>

            {/* What-If Simulation (Dropdown) */}
            <div className={styles.dropdownGroup}>
              <label className={styles.label}>Include What-If Scenario</label>
              <select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                className={styles.input}
              >
                {mockScenarios.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Recommended Actions (Dropdown) */}
            <div className={styles.dropdownGroup}>
              <label className={styles.label}>Include Action Plan</label>
              <select
                value={selectedActionPlan}
                onChange={(e) => setSelectedActionPlan(e.target.value)}
                className={styles.input}
              >
                {mockActionPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collaboration */}
          <div className={styles.card}>
            <h2 className={styles.sectionTitle}>Collaboration</h2>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <label className={styles.label}>Share Report via Email</label>
              <button
                className={styles.selectAllButton}
                onClick={handleSelectAllAgencies}
              >
                Select All
              </button>
            </div>

            <div className={styles.tagInputContainer}>
              <div className={styles.selectedTags}>
                {selectedAgencies.map((agency) => (
                  <div key={agency.id} className={styles.tag}>
                    <span>{agency.name}</span>
                    <button
                      className={styles.tagRemove}
                      onClick={() => handleRemoveAgency(agency.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={agencyInput}
                onChange={(e) => setAgencyInput(e.target.value)}
                placeholder="Search and select agencies..."
                className={styles.tagInput}
              />

              {agencyInput && filteredAgencies.length > 0 && (
                <div className={styles.dropdown}>
                  {filteredAgencies.map((agency) => (
                    <button
                      key={agency.id}
                      className={styles.dropdownItem}
                      onClick={() => handleAddAgency(agency)}
                    >
                      {agency.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action Button */}
          <button
            className={styles.generateButton}
            onClick={handleGenerateReport}
          >
            Generate & Send Report
          </button>
        </div>

        {/* Right Column - Live Preview */}
        <div className={styles.rightColumn}>
          <div className={styles.previewContainer}>
            <div className={styles.previewPaper}>
              {/* Report Header */}
              <div className={styles.reportHeader}>
                <h2 className={styles.reportTitle}>
                  Environmental Impact Report
                </h2>
                <p className={styles.reportMeta}>
                  {dateFrom} to {dateTo}
                </p>
              </div>

              {/* Air Quality Section */}
              {includeAirQuality && (
                <div className={styles.previewSection}>
                  <h3 className={styles.previewSectionTitle}>
                    Air Quality Analysis
                  </h3>
                  <div className={styles.skeletonChart}></div>
                  <div className={styles.skeletonText}></div>
                  <div className={styles.skeletonText} style={{ width: "80%" }}></div>
                </div>
              )}

              {/* Hazard Alerts Section */}
              {includeHazardAlerts && (
                <div className={styles.previewSection}>
                  <h3 className={styles.previewSectionTitle}>
                    Hazard Alerts & Events
                  </h3>
                  <div className={styles.skeletonText}></div>
                  <div className={styles.skeletonText} style={{ width: "75%" }}></div>
                  <div className={styles.skeletonText}></div>
                </div>
              )}

              {/* Scenario Analysis Section */}
              {selectedScenario !== "none" && (
                <div className={styles.previewSection}>
                  <h3 className={styles.previewSectionTitle}>
                    Scenario Analysis: {mockScenarios.find((s) => s.id === selectedScenario)?.name}
                  </h3>
                  <div className={styles.skeletonChart}></div>
                  <div className={styles.skeletonText}></div>
                </div>
              )}

              {/* Action Plan Section */}
              {selectedActionPlan !== "none" && (
                <div className={styles.previewSection}>
                  <h3 className={styles.previewSectionTitle}>
                    Action Plan: {mockActionPlans.find((p) => p.id === selectedActionPlan)?.name}
                  </h3>
                  <div className={styles.skeletonText}></div>
                  <div className={styles.skeletonText}></div>
                  <div className={styles.skeletonText} style={{ width: "85%" }}></div>
                </div>
              )}

              {/* Footer */}
              <div className={styles.reportFooter}>
                <p className={styles.footerText}>Generated by Envirolytics</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportingPage;
