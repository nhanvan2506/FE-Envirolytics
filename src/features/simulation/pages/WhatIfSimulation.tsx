import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import styles from "./WhatIfSimulation.module.css";
import { VIETNAM_PROVINCES } from "../../../config/vietnam-province";

type ScenarioType = "Air Quality" | "Rainfall" | "Temperature" | "Wind Speed";
type TimeRange = "24hours" | "3days" | "week" | "custom";

interface ChartDataPoint {
  time: string;
  pm25: number;
  pm10: number;
}

interface ResultTableRow {
  label: string;
  original: string;
  projected: string;
}

const mockChartData: ChartDataPoint[] = [
  { time: "0:00", pm25: 45, pm10: 65 },
  { time: "2:00", pm25: 52, pm10: 75 },
  { time: "4:00", pm25: 58, pm10: 82 },
  { time: "6:00", pm25: 65, pm10: 90 },
  { time: "8:00", pm25: 75, pm10: 105 },
  { time: "10:00", pm25: 85, pm10: 120 },
  { time: "12:00", pm25: 95, pm10: 135 },
  { time: "14:00", pm25: 100, pm10: 140 },
  { time: "16:00", pm25: 98, pm10: 138 },
  { time: "18:00", pm25: 88, pm10: 125 },
  { time: "20:00", pm25: 75, pm10: 110 },
  { time: "22:00", pm25: 60, pm10: 85 },
  { time: "24:00", pm25: 50, pm10: 70 },
];

const scenarios: ScenarioType[] = ["Air Quality", "Rainfall", "Temperature", "Wind Speed"];

const WhatIfSimulation = () => {
  const navigate = useNavigate();
  const [selectedScenario, setSelectedScenario] = useState<ScenarioType>("Air Quality");
  const [timeRange, setTimeRange] = useState<TimeRange>("24hours");
  const [enableCustomDays, setEnableCustomDays] = useState<boolean>(false);
  const [customDays, setCustomDays] = useState<number>(1);
  const [pm25Increase, setPM25Increase] = useState<number>(30);
  const [pm10Increase, setPM10Increase] = useState<number>(70);
  const [selectedLocation, setSelectedLocation] = useState<string>("79"); // HCMC code
  const [showResults, setShowResults] = useState(false);

  const locationName = useMemo(() => {
    return (
      VIETNAM_PROVINCES.find((p) => String(p.code) === String(selectedLocation))
        ?.name ?? "Ho Chi Minh City"
    );
  }, [selectedLocation]);

  const resultTableData: ResultTableRow[] = useMemo(
    () => [
      {
        label: "Risk Level",
        original: "Medium (74)",
        projected: "High (140)",
      },
      {
        label: "Impact",
        original: "8% exposed",
        projected: `+${Math.round((8 * pm25Increase) / 100)}% exposed`,
      },
      {
        label: "Projected AQI",
        original: "85",
        projected: "140",
      },
      {
        label: "Pollutant Surge",
        original: "Stable",
        projected: "Very High",
      },
      {
        label: "High Risk Group",
        original: "Elderly, Children",
        projected: "Elderly, Children, General Population",
      },
    ],
    [pm25Increase]
  );

  const handleGenerate = () => {
    setShowResults(true);
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>What-if Scenario</h1>
      </div>

      {/* Controls Card */}
      <div className={styles.controlsCard}>
        <div className={styles.controlsGrid}>
          {/* Column 1: Choose Scenario */}
          <div className={styles.column}>
            <h3 className={styles.columnTitle}>Choose Scenario</h3>
            <div className={styles.scenarioList}>
              {scenarios.map((scenario) => (
                <button
                  key={scenario}
                  className={`${styles.scenarioItem} ${selectedScenario === scenario ? styles.active : ""}`}
                  onClick={() => setSelectedScenario(scenario)}
                >
                  {scenario}
                </button>
              ))}
            </div>
          </div>

          {/* Column 2: Time Range */}
          <div className={styles.column}>
            <h3 className={styles.columnTitle}>Time Range</h3>
            <div className={styles.timeRangeButtons}>
              <button
                className={`${styles.timeButton} ${timeRange === "24hours" ? styles.active : ""}`}
                onClick={() => {
                  setTimeRange("24hours");
                  setEnableCustomDays(false);
                }}
              >
                Next 24 hours
              </button>
              <button
                className={`${styles.timeButton} ${timeRange === "3days" ? styles.active : ""}`}
                onClick={() => {
                  setTimeRange("3days");
                  setEnableCustomDays(false);
                }}
              >
                Next 3 days
              </button>
              <button
                className={`${styles.timeButton} ${timeRange === "week" ? styles.active : ""}`}
                onClick={() => {
                  setTimeRange("week");
                  setEnableCustomDays(false);
                }}
              >
                Next week
              </button>
            </div>
            
            {/* Custom Days Input */}
            <div className={styles.customDaysSection}>
              <label className={styles.customDaysCheckboxLabel}>
                <input
                  type="checkbox"
                  checked={enableCustomDays}
                  onChange={(e) => {
                    setEnableCustomDays(e.target.checked);
                    if (e.target.checked) {
                      setTimeRange("custom");
                    }
                  }}
                  className={styles.customCheckbox}
                  aria-label="Enable custom forecast days"
                />
                <span>Custom forecast days</span>
              </label>

              {enableCustomDays && (
                <div className={styles.customDaysInputSection}>
                  <label className={styles.customDaysLabel}>
                    <span>Enter days:</span>
                    <div className={styles.customDaysInputWrapper}>
                      <input
                        type="number"
                        value={customDays}
                        onChange={(e) => {
                          const value = Math.max(1, Number(e.target.value));
                          setCustomDays(value);
                        }}
                        className={styles.customDaysInput}
                        min="1"
                        max="365"
                        placeholder="Enter days"
                      />
                      <span className={styles.customDaysSuffix}>days</span>
                    </div>
                  </label>
                  <div className={styles.customDaysInfo}>
                    Forecasting for <strong>{customDays}</strong> day{customDays !== 1 ? "s" : ""}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Input */}
          <div className={styles.column}>
            <h3 className={styles.columnTitle}>Input</h3>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>
                <span>Increase PM2.5 by</span>
                <div className={styles.inputWrapper}>
                  <input
                    type="number"
                    value={pm25Increase}
                    onChange={(e) => setPM25Increase(Number(e.target.value))}
                    className={styles.input}
                    min="0"
                    max="100"
                  />
                  <span className={styles.suffix}>%</span>
                </div>
              </label>
              <label className={styles.inputLabel}>
                <span>Increase PM10 by</span>
                <div className={styles.inputWrapper}>
                  <input
                    type="number"
                    value={pm10Increase}
                    onChange={(e) => setPM10Increase(Number(e.target.value))}
                    className={styles.input}
                    min="0"
                    max="100"
                  />
                  <span className={styles.suffix}>%</span>
                </div>
              </label>
            </div>
          </div>

          {/* Column 4: Location */}
          <div className={styles.column}>
            <h3 className={styles.columnTitle}>Location</h3>
            <div className={styles.locationDropdown}>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className={styles.locationSelect}
              >
                <option value="">Select a province</option>
                {VIETNAM_PROVINCES.map((province) => (
                  <option key={province.code} value={province.code}>
                    {province.name}
                  </option>
                ))}
              </select>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <button className={styles.generateBtn} onClick={handleGenerate}>
          Generate
        </button>
      </div>

      {/* Results Section */}
      {showResults && (
        <div className={styles.resultsGrid}>
          {/* Left: Chart */}
          <div className={styles.chartCard}>
            <h2 className={styles.sectionTitle}>Predicted Outcome</h2>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={mockChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="time" stroke="#666" style={{ fontSize: "12px" }} />
                  <YAxis stroke="#666" style={{ fontSize: "12px" }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="pm25"
                    stroke="#1b7b4f"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    name="PM2.5"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="pm10"
                    stroke="#8CD895"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    name="PM10"
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className={styles.badgesContainer}>
              <span className={styles.badge}>PM2.5 <span className={styles.badge_percent}>+{pm25Increase}%</span></span>
              <span className={styles.badge}>PM10 <span className={styles.badge_percent}>+{pm10Increase}%</span></span>
            </div>
          </div>

          {/* Right: Analysis */}
          <div className={styles.analysisCard}>
            <div className={styles.analysisHeader}>
              <h2 className={styles.sectionTitle}>Result Preview</h2>
              <button 
                className={styles.saveBtn}
                onClick={() => alert('What-If Simulation saved to Local Storage!')}
              >
                Save
              </button>
            </div>

            {/* Data Table */}
            <div className={styles.tableWrapper}>
              <table className={styles.resultTable}>
                <tbody>
                  {resultTableData.map((row, idx) => (
                    <tr key={idx} className={styles.tableRow}>
                      <td className={styles.tableLabel}>{row.label}</td>
                      <td className={styles.tableValue}>
                        <span className={styles.original}>{row.original}</span>
                      </td>
                      <td className={styles.tableArrow}>→</td>
                      <td className={styles.tableValue}>
                        <span className={styles.projected}>{row.projected}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Analysis Text */}
            <h2 className={styles.sectionTitle}>Analysis</h2>
            <p className={styles.analysisText}>
              Based on the simulation, increasing PM2.5 and PM10 levels by {pm25Increase}% and {pm10Increase}% respectively 
              will significantly elevate air pollution levels in {locationName}. The projected Air Quality Index (AQI) will reach 
              unhealthy levels, directly affecting public health. Vulnerable populations including elderly residents and children 
              are at elevated risk, and the general population may also experience respiratory issues.
            </p>

            {/* Action Button */}
            <button
              className={styles.actionBtn}
              onClick={() => navigate("/forecast/actions")}
            >
              Recommended Action
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhatIfSimulation;
