import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import CustomSelect from '../../../components/CustomSelect';
import {
    normalizeProvinceName,
    VIETNAM_PROVINCES,
} from '../../../config/vietnam-province';
import {
  runAqiWhatIfSimulation,
  runWeatherWhatIfSimulation,
  type AqiWhatIfResponse,
  type WeatherWhatIfResponse,
  type WhatIfTimeRange,
} from "../services/whatIfService";
import styles from "./WhatIfSimulation.module.css";

type ScenarioType = "Air Quality" | "Rainfall" | "Temperature";
type SimulationResult = AqiWhatIfResponse | WeatherWhatIfResponse;

interface ChartDataPoint {
  time: string;
  baselineValue: number;
  projectedValue: number;
}

interface ResultTableRow {
    label: string;
    original: string;
    projected: string;
}

const scenarios: ScenarioType[] = ["Air Quality", "Rainfall", "Temperature"];
const SAVED_SCENARIOS_KEY = "envirolytics-whatif-scenarios";

function formatTimestampLabel(value: string) {
    const timestamp = new Date(value);
    return Number.isNaN(timestamp.getTime())
        ? value
        : timestamp.toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
          });
}

function extractErrorMessage(error: unknown) {
    const maybeError = error as {
        response?: {
            data?: {
                error?: string;
                errors?: string[];
            };
        };
    };

    if (typeof maybeError.response?.data?.error === 'string') {
        return maybeError.response.data.error;
    }
    if (
        Array.isArray(maybeError.response?.data?.errors) &&
        maybeError.response?.data?.errors.length > 0
    ) {
        return maybeError.response.data.errors.join(' ');
    }
    return 'Unable to run the what-if simulation right now.';
}

function isAqiResult(result: SimulationResult): result is AqiWhatIfResponse {
  return "aqi" in result;
}

function formatProbability(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

function isAqiResult(result: SimulationResult): result is AqiWhatIfResponse {
  return "aqi" in result;
}

function formatProbability(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

const WhatIfSimulation = () => {
  const navigate = useNavigate();
  const [selectedScenario, setSelectedScenario] = useState<ScenarioType>("Air Quality");
  const [timeRange, setTimeRange] = useState<WhatIfTimeRange>("24hours");
  const [enableCustomDays, setEnableCustomDays] = useState(false);
  const [customDays, setCustomDays] = useState(1);
  const [pm25Increase, setPM25Increase] = useState(30);
  const [pm10Increase, setPM10Increase] = useState(70);
  const [weatherAdjustment, setWeatherAdjustment] = useState(20);
  const [selectedLocation, setSelectedLocation] = useState("79");
  const [showResults, setShowResults] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);

  const locationName = useMemo(() => {
    return (
      VIETNAM_PROVINCES.find((province) => String(province.code) === String(selectedLocation))
        ?.name ?? "Ho Chi Minh City"
    );
  }, [selectedLocation]);

  const chartLabels = useMemo(() => {
    if (selectedScenario === "Air Quality") {
      return {
        baseline: "Baseline AQI",
        projected: "Projected AQI",
      };
    }
    if (selectedScenario === "Temperature") {
      return {
        baseline: "Baseline Temperature",
        projected: "Projected Temperature",
      };
    }
    return {
      baseline: "Baseline Rainfall",
      projected: "Projected Rainfall",
    };
  }, [selectedScenario]);

  const chartData = useMemo<ChartDataPoint[]>(() => {
    if (!result) {
      return [];
    }

    if (isAqiResult(result)) {
      return result.predictions.map((prediction) => ({
        time: formatTimestampLabel(prediction.timestamp),
        baselineValue: prediction.baseline_aqi,
        projectedValue: prediction.aqi,
      }));
    }

    return result.predictions.map((prediction) => ({
      time: formatTimestampLabel(prediction.timestamp),
      baselineValue:
        selectedScenario === "Temperature"
          ? prediction.baseline_temperature
          : prediction.baseline_rain_probability * 100,
      projectedValue:
        selectedScenario === "Temperature"
          ? prediction.temperature
          : prediction.rain_probability * 100,
    }));
  }, [result, selectedScenario]);

    const resultTableData = useMemo<ResultTableRow[]>(() => {
        if (!result) {
            return [];
        }

    if (isAqiResult(result)) {
      const summary = result.summary;
      return [
        {
          label: "Risk Level",
          original: summary.baseline_category,
          projected: summary.risk_level,
        },
        {
          label: "Average AQI",
          original: summary.baseline_avg_aqi.toFixed(2),
          projected: summary.projected_avg_aqi.toFixed(2),
        },
        {
          label: "Peak AQI",
          original: summary.baseline_peak_aqi.toFixed(2),
          projected: summary.projected_peak_aqi.toFixed(2),
        },
        {
          label: "PM2.5 Change",
          original: "0%",
          projected: `${summary.pm25_increase_pct}%`,
        },
        {
          label: "PM10 Change",
          original: "0%",
          projected: `${summary.pm10_increase_pct}%`,
        },
      ];
    }

    const summary = result.summary;
    if (selectedScenario === "Temperature") {
      return [
        {
          label: "Average Temperature",
          original: `${summary.baseline_avg_temp.toFixed(2)} °C`,
          projected: `${summary.projected_avg_temp.toFixed(2)} °C`,
        },
        {
          label: "Peak Temperature",
          original: `${summary.baseline_peak_temp.toFixed(2)} °C`,
          projected: `${summary.projected_peak_temp.toFixed(2)} °C`,
        },
        {
          label: "Temperature Change",
          original: "0%",
          projected: `${summary.perturbation_pct}%`,
        },
      ];
    }

    return [
      {
        label: "Average Rainfall",
        original: formatProbability(summary.baseline_avg_rain),
        projected: formatProbability(summary.projected_avg_rain),
      },
      {
        label: "Peak Rainfall",
        original: formatProbability(summary.baseline_peak_rain),
        projected: formatProbability(summary.projected_peak_rain),
      },
      {
        label: "Rainfall Change",
        original: "0%",
        projected: `${summary.perturbation_pct}%`,
      },
    ];
  }, [result, selectedScenario]);

    const analysisText = useMemo(() => {
        if (!result) {
            return '';
        }

    if (isAqiResult(result)) {
      const summary = result.summary;
      return `For ${locationName}, the simulated PM2.5 and PM10 adjustments raise the average AQI from ${summary.baseline_avg_aqi.toFixed(
        2,
      )} to ${summary.projected_avg_aqi.toFixed(
        2,
      )}. The peak AQI reaches ${summary.projected_peak_aqi.toFixed(
        2,
      )}, which corresponds to a ${summary.risk_level} risk level. This suggests the perturbed air-quality sequence would meaningfully worsen short-term exposure conditions across the selected forecast horizon.`;
    }

    const summary = result.summary;
    if (selectedScenario === "Temperature") {
      return `For ${locationName}, the simulated temperature adjustment shifts the forecast average from ${summary.baseline_avg_temp.toFixed(
        2,
      )} °C to ${summary.projected_avg_temp.toFixed(
        2,
      )} °C. The peak temperature reaches ${summary.projected_peak_temp.toFixed(
        2,
      )} °C over the selected horizon, which helps illustrate how a warmer scenario would change short-term weather conditions.`;
    }

    return `For ${locationName}, the rainfall what-if run changes the average rainfall probability from ${formatProbability(
      summary.baseline_avg_rain,
    )} to ${formatProbability(summary.projected_avg_rain)}. The peak rainfall probability rises to ${formatProbability(
      summary.projected_peak_rain,
    )} across the selected forecast window, indicating wetter conditions under the simulated scenario.`;
  }, [locationName, result, selectedScenario]);

  const handleGenerate = async () => {
    setSaveMessage(null);
    setErrorMessage(null);

    try {
      setIsLoading(true);

      if (selectedScenario === "Air Quality") {
        const response = await runAqiWhatIfSimulation({
          location: normalizeProvinceName(locationName),
          time_range: enableCustomDays ? "custom" : timeRange,
          custom_days: enableCustomDays ? customDays : undefined,
          scenario: "Air Quality",
          pm25_adjustment_pct: pm25Increase,
          pm10_adjustment_pct: pm10Increase,
        });
        setResult(response);
      } else {
        const response = await runWeatherWhatIfSimulation({
          location: normalizeProvinceName(locationName),
          time_range: enableCustomDays ? "custom" : timeRange,
          custom_days: enableCustomDays ? customDays : undefined,
          scenario: selectedScenario,
          adjustment_pct: weatherAdjustment,
        });
        setResult(response);
      }

      setShowResults(true);
    } catch (error) {
      setResult(null);
      setShowResults(false);
      setErrorMessage(extractErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

    const handleSave = () => {
        if (!result) {
            return;
        }

    const savedScenario = isAqiResult(result)
      ? {
          id: result.forecast_id,
          name: `${locationName} Air Quality What-If`,
          category: selectedScenario,
          description: `PM2.5 +${result.summary.pm25_increase_pct}% and PM10 +${result.summary.pm10_increase_pct}% over ${result.forecast_horizon_hours} hours.`,
          date: new Date(result.created_at).toISOString().slice(0, 10),
          payload: result,
        }
      : {
          id: result.forecast_id ?? `${result.province}-${result.created_at}`,
          name: `${locationName} ${selectedScenario} What-If`,
          category: selectedScenario,
          description: `${selectedScenario} adjusted by +${result.summary.perturbation_pct}% over ${result.forecast_horizon_hours} hours.`,
          date: new Date(result.created_at).toISOString().slice(0, 10),
          payload: result,
        };

        const existingRaw = localStorage.getItem(SAVED_SCENARIOS_KEY);
        const existing = existingRaw
            ? (JSON.parse(existingRaw) as unknown[])
            : [];
        localStorage.setItem(
            SAVED_SCENARIOS_KEY,
            JSON.stringify([savedScenario, ...existing])
        );
        setSaveMessage('Simulation saved to local storage.');
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>What-if Scenario</h1>
            </div>

      <div className={styles.controlsCard}>
        <div className={styles.controlsGrid}>
          <div className={styles.column}>
            <h3 className={styles.columnTitle}>Choose Scenario</h3>
            <div className={styles.scenarioList}>
              {scenarios.map((scenario) => (
                <button
                  key={scenario}
                  className={`${styles.scenarioItem} ${selectedScenario === scenario ? styles.active : ""}`}
                  onClick={() => {
                    setSelectedScenario(scenario);
                    setShowResults(false);
                    setResult(null);
                    setErrorMessage(null);
                    setSaveMessage(null);
                  }}
                  type="button"
                >
                  {scenario}
                </button>
              ))}
            </div>
            {selectedScenario === "Rainfall" && (
              <p className={styles.helperText}>Rainfall results are displayed as forecast rainfall probability.</p>
            )}
          </div>

                    <div className={styles.column}>
                        <h3 className={styles.columnTitle}>Time Range</h3>
                        <div className={styles.timeRangeButtons}>
                            <button
                                className={`${styles.timeButton} ${timeRange === '24hours' ? styles.active : ''}`}
                                onClick={() => {
                                    setTimeRange('24hours');
                                    setEnableCustomDays(false);
                                }}
                                type="button"
                            >
                                Next 24 hours
                            </button>
                            <button
                                className={`${styles.timeButton} ${timeRange === '3days' ? styles.active : ''}`}
                                onClick={() => {
                                    setTimeRange('3days');
                                    setEnableCustomDays(false);
                                }}
                                type="button"
                            >
                                Next 3 days
                            </button>
                            <button
                                className={`${styles.timeButton} ${timeRange === 'week' ? styles.active : ''}`}
                                onClick={() => {
                                    setTimeRange('week');
                                    setEnableCustomDays(false);
                                }}
                                type="button"
                            >
                                Next week
                            </button>
                        </div>

                        <div className={styles.customDaysSection}>
                            <label className={styles.customDaysCheckboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={enableCustomDays}
                                    onChange={(event) => {
                                        const checked = event.target.checked;
                                        setEnableCustomDays(checked);
                                        if (checked) {
                                            setTimeRange('custom');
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
                                        <div
                                            className={
                                                styles.customDaysInputWrapper
                                            }
                                        >
                                            <input
                                                type="number"
                                                value={customDays}
                                                onChange={(event) => {
                                                    const value = Math.min(
                                                        30,
                                                        Math.max(
                                                            1,
                                                            Number(
                                                                event.target
                                                                    .value
                                                            ) || 1
                                                        )
                                                    );
                                                    setCustomDays(value);
                                                }}
                                                className={
                                                    styles.customDaysInput
                                                }
                                                min="1"
                                                max="30"
                                                placeholder="Enter days"
                                            />
                                            <span
                                                className={
                                                    styles.customDaysSuffix
                                                }
                                            >
                                                days
                                            </span>
                                        </div>
                                    </label>
                                    <div className={styles.customDaysInfo}>
                                        Forecasting for{' '}
                                        <strong>{customDays}</strong> day
                                        {customDays !== 1 ? 's' : ''}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

          <div className={styles.column}>
            <h3 className={styles.columnTitle}>Input</h3>
            <div className={styles.inputGroup}>
              {selectedScenario === "Air Quality" ? (
                <>
                  <label className={styles.inputLabel}>
                    <span>Increase PM2.5 by</span>
                    <div className={styles.inputWrapper}>
                      <input
                        type="number"
                        value={pm25Increase}
                        onChange={(event) => setPM25Increase(Number(event.target.value) || 0)}
                        className={styles.input}
                        min="0"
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
                        onChange={(event) => setPM10Increase(Number(event.target.value) || 0)}
                        className={styles.input}
                        min="0"
                      />
                      <span className={styles.suffix}>%</span>
                    </div>
                  </label>
                </>
              ) : (
                <label className={styles.inputLabel}>
                  <span>Increase {selectedScenario.toLowerCase()} by</span>
                  <div className={styles.inputWrapper}>
                    <input
                      type="number"
                      value={weatherAdjustment}
                      onChange={(event) => setWeatherAdjustment(Number(event.target.value) || 0)}
                      className={styles.input}
                      min="0"
                    />
                    <span className={styles.suffix}>%</span>
                  </div>
                </label>
              )}
            </div>
          </div>

                    <div className={styles.column}>
                        <h3 className={styles.columnTitle}>Location</h3>
                        <CustomSelect
                            value={selectedLocation}
                            onChange={setSelectedLocation}
                            placeholder="Select a province"
                            options={VIETNAM_PROVINCES.map((province) => ({
                                value: String(province.code),
                                label: province.name,
                            }))}
                            ariaLabel="Simulation location"
                        />
                    </div>
                </div>

                {errorMessage && (
                    <div className={styles.errorBanner}>{errorMessage}</div>
                )}
                {saveMessage && (
                    <div className={styles.successBanner}>{saveMessage}</div>
                )}

                <button
                    className={styles.generateBtn}
                    onClick={handleGenerate}
                    disabled={isLoading}
                    type="button"
                >
                    {isLoading ? 'Generating...' : 'Generate'}
                </button>
            </div>

      {showResults && result && (
        <div className={styles.resultsGrid}>
          <div className={styles.chartCard}>
            <h2 className={styles.sectionTitle}>Predicted Outcome</h2>
            <div className={styles.chartContainer}>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="time" stroke="#666" style={{ fontSize: "12px" }} />
                  <YAxis stroke="#666" style={{ fontSize: "12px" }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="baselineValue"
                    stroke="#94a3b8"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name={chartLabels.baseline}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="projectedValue"
                    stroke="#1b7b4f"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    name={chartLabels.projected}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className={styles.badgesContainer}>
              {isAqiResult(result) ? (
                <>
                  <span className={styles.badge}>
                    PM2.5 <span className={styles.badge_percent}>+{result.summary.pm25_increase_pct}%</span>
                  </span>
                  <span className={styles.badge}>
                    PM10 <span className={styles.badge_percent}>+{result.summary.pm10_increase_pct}%</span>
                  </span>
                </>
              ) : (
                <span className={styles.badge}>
                  {selectedScenario} <span className={styles.badge_percent}>+{result.summary.perturbation_pct}%</span>
                </span>
              )}
            </div>
          </div>

                    <div className={styles.analysisCard}>
                        <div className={styles.analysisHeader}>
                            <h2 className={styles.sectionTitle}>
                                Result Preview
                            </h2>
                            <button
                                className={styles.saveBtn}
                                onClick={handleSave}
                                type="button"
                            >
                                Save
                            </button>
                        </div>

                        <div className={styles.tableWrapper}>
                            <table className={styles.resultTable}>
                                <tbody>
                                    {resultTableData.map((row) => (
                                        <tr
                                            key={row.label}
                                            className={styles.tableRow}
                                        >
                                            <td className={styles.tableLabel}>
                                                {row.label}
                                            </td>
                                            <td className={styles.tableValue}>
                                                <span
                                                    className={styles.original}
                                                >
                                                    {row.original}
                                                </span>
                                            </td>
                                            <td className={styles.tableArrow}>
                                                -&gt;
                                            </td>
                                            <td className={styles.tableValue}>
                                                <span
                                                    className={styles.projected}
                                                >
                                                    {row.projected}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <h2 className={styles.sectionTitle}>Analysis</h2>
                        <p className={styles.analysisText}>{analysisText}</p>

                        <button
                            className={styles.actionBtn}
                            onClick={() => navigate('/forecast/actions')}
                            type="button"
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
