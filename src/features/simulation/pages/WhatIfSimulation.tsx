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
import { VIETNAM_PROVINCES } from '../../../config/vietnam-province';
import {
    evaluateScenarioRecommendations,
    type GenerateSolutionsPayload,
    type SolutionsRecommendationResponse,
    type SolutionsScenarioType,
} from '../../../services/solutionsService';
import styles from './WhatIfSimulation.module.css';

type ScenarioType = 'Air Quality' | 'Rainfall' | 'Temperature' | 'Wind Speed';
type TimeRange = '24hours' | '3days' | 'week' | 'custom';

interface ChartDataPoint {
    time: string;
    primary: number;
    secondary?: number;
}

interface ScenarioUiConfig {
    primaryInputLabel: string;
    secondaryInputLabel?: string;
    primarySeriesLabel: string;
    secondarySeriesLabel?: string;
    supportsSecondaryOverride: boolean;
    primaryBaseSeries: number[];
    secondaryBaseSeries?: number[];
    projectedIndicatorKey: string;
    baseIndicatorKey: string;
}

interface ResultTableRow {
    label: string;
    original: string;
    projected: string;
}

interface RecommendationActionState {
    requestId: string;
    regionName: string;
    scenarioType: SolutionsScenarioType;
    generatedAt: string;
    cards: Array<{
        id: string;
        rank: number;
        title: string;
        summary: string;
        priority: 'Low' | 'Medium' | 'High';
        score: string;
        rationale: string;
        actions: string[];
        category: string;
        trace: {
            generator_model?: string | null;
            judge_model?: string | null;
            severity?: number | null;
            scenario_type?: string | null;
        };
    }>;
}

const CHART_TIME_LABELS = [
    '0:00',
    '2:00',
    '4:00',
    '6:00',
    '8:00',
    '10:00',
    '12:00',
    '14:00',
    '16:00',
    '18:00',
    '20:00',
    '22:00',
    '24:00',
];

const SCENARIO_UI_CONFIG: Record<SolutionsScenarioType, ScenarioUiConfig> = {
    AIR_QUALITY: {
        primaryInputLabel: 'Increase PM2.5 by',
        secondaryInputLabel: 'Increase PM10 by',
        primarySeriesLabel: 'PM2.5',
        secondarySeriesLabel: 'PM10',
        supportsSecondaryOverride: true,
        primaryBaseSeries: [
            45, 52, 58, 65, 75, 85, 95, 100, 98, 88, 75, 60, 50,
        ],
        secondaryBaseSeries: [
            65, 75, 82, 90, 105, 120, 135, 140, 138, 125, 110, 85, 70,
        ],
        projectedIndicatorKey: 'pm25_projected',
        baseIndicatorKey: 'pm25',
    },
    RAINFALL: {
        primaryInputLabel: 'Increase rainfall by',
        primarySeriesLabel: 'Rainfall (mm)',
        secondarySeriesLabel: 'Rain probability (%)',
        supportsSecondaryOverride: false,
        primaryBaseSeries: [8, 12, 18, 22, 28, 35, 42, 48, 40, 32, 24, 18, 12],
        secondaryBaseSeries: [
            35, 40, 48, 55, 62, 70, 78, 82, 76, 68, 58, 46, 38,
        ],
        projectedIndicatorKey: 'rainfall_projected',
        baseIndicatorKey: 'rainfall_mm',
    },
    TEMPERATURE: {
        primaryInputLabel: 'Increase temperature by',
        primarySeriesLabel: 'Temperature (°C)',
        secondarySeriesLabel: 'Humidity (%)',
        supportsSecondaryOverride: false,
        primaryBaseSeries: [29, 29, 28, 29, 31, 34, 36, 37, 36, 34, 32, 31, 30],
        secondaryBaseSeries: [
            82, 84, 85, 83, 78, 72, 68, 64, 66, 70, 74, 78, 80,
        ],
        projectedIndicatorKey: 'temperature_projected',
        baseIndicatorKey: 'temperature',
    },
    WIND_SPEED: {
        primaryInputLabel: 'Increase wind speed by',
        primarySeriesLabel: 'Wind speed (m/s)',
        secondarySeriesLabel: 'Wind gust (m/s)',
        supportsSecondaryOverride: false,
        primaryBaseSeries: [8, 9, 10, 11, 12, 14, 16, 18, 17, 15, 13, 11, 10],
        secondaryBaseSeries: [
            11, 12, 13, 14, 16, 20, 24, 26, 25, 22, 18, 15, 13,
        ],
        projectedIndicatorKey: 'wind_speed_projected',
        baseIndicatorKey: 'wind_speed',
    },
};

const scenarios: ScenarioType[] = [
    'Air Quality',
    'Rainfall',
    'Temperature',
    'Wind Speed',
];

const SCENARIO_TYPE_MAP: Record<ScenarioType, SolutionsScenarioType> = {
    'Air Quality': 'AIR_QUALITY',
    Rainfall: 'RAINFALL',
    Temperature: 'TEMPERATURE',
    'Wind Speed': 'WIND_SPEED',
};

const DEFAULT_FORECAST_PAYLOADS: Record<
    SolutionsScenarioType,
    Record<string, unknown>
> = {
    AIR_QUALITY: {
        aqi: 85,
        pm25: 95,
        pm10: 135,
        temperature: 33,
    },
    RAINFALL: {
        rainfall_mm: 35,
        rain_probability: 70,
        temperature: 28,
    },
    TEMPERATURE: {
        temperature: 36,
        humidity: 70,
    },
    WIND_SPEED: {
        wind_speed: 14,
        wind_gust: 20,
        temperature: 31,
    },
};

const STORAGE_KEY = 'envirolytics.latestSolutionsRecommendation';

const WhatIfSimulation = () => {
    const navigate = useNavigate();
    const [selectedScenario, setSelectedScenario] =
        useState<ScenarioType>('Air Quality');
    const [timeRange, setTimeRange] = useState<TimeRange>('24hours');
    const [enableCustomDays, setEnableCustomDays] = useState<boolean>(false);
    const [customDays, setCustomDays] = useState<number>(1);
    const [pm25Increase, setPM25Increase] = useState<number>(30);
    const [pm10Increase, setPM10Increase] = useState<number>(70);
    const [selectedLocation, setSelectedLocation] = useState<string>('79'); // HCMC code
    const [showResults, setShowResults] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [requestError, setRequestError] = useState<string | null>(null);
    const [recommendationResponse, setRecommendationResponse] =
        useState<SolutionsRecommendationResponse | null>(null);

    const locationName = useMemo(() => {
        return (
            VIETNAM_PROVINCES.find(
                (p) => String(p.code) === String(selectedLocation)
            )?.name ?? 'Ho Chi Minh City'
        );
    }, [selectedLocation]);

    const selectedScenarioType = useMemo<SolutionsScenarioType>(
        () => SCENARIO_TYPE_MAP[selectedScenario],
        [selectedScenario]
    );

    const scenarioUiConfig = useMemo<ScenarioUiConfig>(
        () => SCENARIO_UI_CONFIG[selectedScenarioType],
        [selectedScenarioType]
    );

    const forecastPayload = useMemo<Record<string, unknown>>(() => {
        const basePayload = DEFAULT_FORECAST_PAYLOADS[selectedScenarioType];

        if (selectedScenarioType === 'AIR_QUALITY') {
            return {
                ...basePayload,
                aqi: 85,
                pm25: 95,
                pm10: 135,
                temperature: 33,
            };
        }

        if (selectedScenarioType === 'RAINFALL') {
            return {
                ...basePayload,
                rainfall_mm: 35,
                rain_probability: 70,
                temperature: 28,
            };
        }

        if (selectedScenarioType === 'TEMPERATURE') {
            return {
                ...basePayload,
                temperature: 36,
                humidity: 70,
            };
        }

        return {
            ...basePayload,
            wind_speed: 14,
            wind_gust: 20,
            temperature: 31,
        };
    }, [selectedScenarioType]);

    const scenarioOverrides = useMemo<Record<string, unknown>>(() => {
        if (selectedScenarioType === 'AIR_QUALITY') {
            return {
                pm25_delta_pct: pm25Increase,
                pm10_delta_pct: pm10Increase,
            };
        }

        if (selectedScenarioType === 'RAINFALL') {
            return {
                rainfall_delta_pct: pm25Increase,
            };
        }

        if (selectedScenarioType === 'TEMPERATURE') {
            return {
                temperature_delta_pct: pm25Increase,
            };
        }

        return {
            wind_speed_delta_pct: pm25Increase,
        };
    }, [pm10Increase, pm25Increase, selectedScenarioType]);

    const chartData = useMemo<ChartDataPoint[]>(() => {
        const primaryMultiplier = 1 + pm25Increase / 100;
        const secondaryMultiplier = scenarioUiConfig.supportsSecondaryOverride
            ? 1 + pm10Increase / 100
            : 1;

        return CHART_TIME_LABELS.map((time, index) => ({
            time,
            primary: Number(
                (
                    scenarioUiConfig.primaryBaseSeries[index] *
                    primaryMultiplier
                ).toFixed(2)
            ),
            secondary:
                scenarioUiConfig.secondaryBaseSeries?.[index] !== undefined
                    ? Number(
                          (
                              scenarioUiConfig.secondaryBaseSeries[index] *
                              secondaryMultiplier
                          ).toFixed(2)
                      )
                    : undefined,
        }));
    }, [pm10Increase, pm25Increase, scenarioUiConfig]);

    const resultTableData: ResultTableRow[] = useMemo(() => {
        const cards = recommendationResponse?.cards ?? [];
        const topCard = cards[0];
        const topInputs = topCard?.inputs_used ?? {};
        const projectedValue = String(
            topInputs[scenarioUiConfig.projectedIndicatorKey] ??
                topInputs[scenarioUiConfig.baseIndicatorKey] ??
                'N/A'
        );

        const impactLabel = scenarioUiConfig.supportsSecondaryOverride
            ? `+${pm25Increase}% ${scenarioUiConfig.primarySeriesLabel} / +${pm10Increase}% ${scenarioUiConfig.secondarySeriesLabel}`
            : `+${pm25Increase}% ${scenarioUiConfig.primarySeriesLabel}`;

        return [
            {
                label: 'Priority',
                original: recommendationResponse
                    ? 'Generated from scenario'
                    : 'Baseline forecast',
                projected: topCard?.priority ?? 'Pending',
            },
            {
                label: 'Top recommendation',
                original: recommendationResponse
                    ? 'Ranked response ready'
                    : 'No recommendation generated',
                projected:
                    topCard?.title ?? 'Generate scenario to inspect actions',
            },
            {
                label: 'Projected indicator',
                original: selectedScenario,
                projected: projectedValue,
            },
            {
                label: 'Impact',
                original: 'Scenario override applied',
                projected: impactLabel,
            },
            {
                label: 'Generated cards',
                original: '0',
                projected: String(cards.length),
            },
        ];
    }, [
        pm10Increase,
        pm25Increase,
        recommendationResponse,
        scenarioUiConfig,
        selectedScenario,
    ]);

    const analysisText = useMemo(() => {
        const topCard = recommendationResponse?.cards?.[0];
        if (!topCard) {
            return `Generate a ${selectedScenario.toLowerCase()} scenario for ${locationName} to receive ranked recommendation cards and an explainable mitigation summary.`;
        }

        return `${topCard.summary} ${topCard.rationale}`;
    }, [locationName, recommendationResponse, selectedScenario]);

    const handleGenerate = async () => {
        const payload: GenerateSolutionsPayload = {
            region_id: Number(selectedLocation),
            region_name: locationName,
            forecast_time: new Date().toISOString(),
            scenario_type: selectedScenarioType,
            time_range: enableCustomDays ? `${customDays}days` : timeRange,
            request_mode: 'DIRECT',
            forecast_payload: forecastPayload,
            scenario_overrides: scenarioOverrides,
        };

        try {
            setIsGenerating(true);
            setRequestError(null);
            const response = await evaluateScenarioRecommendations(payload);
            setRecommendationResponse(response);
            setShowResults(true);
        } catch (error) {
            const fallbackMessage =
                error instanceof Error
                    ? error.message
                    : 'Unable to generate recommendations for the selected scenario.';
            setRecommendationResponse(null);
            setRequestError(fallbackMessage);
            setShowResults(true);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleOpenRecommendations = () => {
        if (!recommendationResponse) {
            return;
        }

        const recommendationState: RecommendationActionState = {
            requestId: recommendationResponse.request_id,
            regionName: recommendationResponse.region_name,
            scenarioType: recommendationResponse.scenario.type,
            generatedAt: recommendationResponse.created_at,
            cards: recommendationResponse.cards.map((card) => ({
                id: card.id,
                rank: card.rank,
                title: card.title,
                summary: card.summary,
                priority: card.priority,
                score: card.score,
                rationale: card.rationale,
                actions: card.actions,
                category: card.category,
                trace: card.trace,
            })),
        };

        window.sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(recommendationState)
        );
        navigate('/forecast/actions');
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
                                    className={`${styles.scenarioItem} ${selectedScenario === scenario ? styles.active : ''}`}
                                    onClick={() =>
                                        setSelectedScenario(scenario)
                                    }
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
                                className={`${styles.timeButton} ${timeRange === '24hours' ? styles.active : ''}`}
                                onClick={() => {
                                    setTimeRange('24hours');
                                    setEnableCustomDays(false);
                                }}
                            >
                                Next 24 hours
                            </button>
                            <button
                                className={`${styles.timeButton} ${timeRange === '3days' ? styles.active : ''}`}
                                onClick={() => {
                                    setTimeRange('3days');
                                    setEnableCustomDays(false);
                                }}
                            >
                                Next 3 days
                            </button>
                            <button
                                className={`${styles.timeButton} ${timeRange === 'week' ? styles.active : ''}`}
                                onClick={() => {
                                    setTimeRange('week');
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
                                                onChange={(e) => {
                                                    const value = Math.max(
                                                        1,
                                                        Number(e.target.value)
                                                    );
                                                    setCustomDays(value);
                                                }}
                                                className={
                                                    styles.customDaysInput
                                                }
                                                min="1"
                                                max="365"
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

                    {/* Column 3: Input */}
                    <div className={styles.column}>
                        <h3 className={styles.columnTitle}>Input</h3>
                        <div className={styles.inputGroup}>
                            <label className={styles.inputLabel}>
                                <span>
                                    {scenarioUiConfig.primaryInputLabel}
                                </span>
                                <div className={styles.inputWrapper}>
                                    <input
                                        type="number"
                                        value={pm25Increase}
                                        onChange={(e) =>
                                            setPM25Increase(
                                                Number(e.target.value)
                                            )
                                        }
                                        className={styles.input}
                                        min="0"
                                        max="100"
                                    />
                                    <span className={styles.suffix}>%</span>
                                </div>
                            </label>
                            {scenarioUiConfig.supportsSecondaryOverride &&
                            scenarioUiConfig.secondaryInputLabel ? (
                                <label className={styles.inputLabel}>
                                    <span>
                                        {scenarioUiConfig.secondaryInputLabel}
                                    </span>
                                    <div className={styles.inputWrapper}>
                                        <input
                                            type="number"
                                            value={pm10Increase}
                                            onChange={(e) =>
                                                setPM10Increase(
                                                    Number(e.target.value)
                                                )
                                            }
                                            className={styles.input}
                                            min="0"
                                            max="100"
                                        />
                                        <span className={styles.suffix}>%</span>
                                    </div>
                                </label>
                            ) : null}
                        </div>
                    </div>

                    {/* Column 4: Location */}
                    <div className={styles.column}>
                        <h3 className={styles.columnTitle}>Location</h3>
                        <div className={styles.locationDropdown}>
                            <select
                                value={selectedLocation}
                                onChange={(e) =>
                                    setSelectedLocation(e.target.value)
                                }
                                className={styles.locationSelect}
                            >
                                <option value="">Select a province</option>
                                {VIETNAM_PROVINCES.map((province) => (
                                    <option
                                        key={province.code}
                                        value={province.code}
                                    >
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
                <button
                    className={styles.generateBtn}
                    onClick={handleGenerate}
                    disabled={isGenerating}
                >
                    {isGenerating ? 'Generating...' : 'Generate'}
                </button>
            </div>

            {/* Results Section */}
            {showResults && (
                <div className={styles.resultsGrid}>
                    {/* Left: Chart */}
                    <div className={styles.chartCard}>
                        <h2 className={styles.sectionTitle}>
                            Predicted Outcome
                        </h2>
                        <div className={styles.chartContainer}>
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart data={chartData}>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="#f0f0f0"
                                    />
                                    <XAxis
                                        dataKey="time"
                                        stroke="#666"
                                        style={{ fontSize: '12px' }}
                                    />
                                    <YAxis
                                        stroke="#666"
                                        style={{ fontSize: '12px' }}
                                    />
                                    <Tooltip />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="primary"
                                        stroke="#1b7b4f"
                                        strokeWidth={2}
                                        dot={{ r: 4 }}
                                        name={
                                            scenarioUiConfig.primarySeriesLabel
                                        }
                                        isAnimationActive={false}
                                    />
                                    {scenarioUiConfig.secondarySeriesLabel ? (
                                        <Line
                                            type="monotone"
                                            dataKey="secondary"
                                            stroke="#8CD895"
                                            strokeWidth={2}
                                            dot={{ r: 4 }}
                                            name={
                                                scenarioUiConfig.secondarySeriesLabel
                                            }
                                            isAnimationActive={false}
                                        />
                                    ) : null}
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className={styles.badgesContainer}>
                            <span className={styles.badge}>
                                {scenarioUiConfig.primarySeriesLabel}{' '}
                                <span className={styles.badge_percent}>
                                    +{pm25Increase}%
                                </span>
                            </span>
                            {scenarioUiConfig.supportsSecondaryOverride &&
                            scenarioUiConfig.secondarySeriesLabel ? (
                                <span className={styles.badge}>
                                    {scenarioUiConfig.secondarySeriesLabel}{' '}
                                    <span className={styles.badge_percent}>
                                        +{pm10Increase}%
                                    </span>
                                </span>
                            ) : scenarioUiConfig.secondarySeriesLabel ? (
                                <span className={styles.badge}>
                                    {scenarioUiConfig.secondarySeriesLabel}{' '}
                                    <span className={styles.badge_percent}>
                                        Context
                                    </span>
                                </span>
                            ) : null}
                        </div>
                    </div>

                    {/* Right: Analysis */}
                    <div className={styles.analysisCard}>
                        <div className={styles.analysisHeader}>
                            <h2 className={styles.sectionTitle}>
                                Result Preview
                            </h2>
                            <button
                                className={styles.saveBtn}
                                onClick={() =>
                                    alert(
                                        'What-If Simulation saved to Local Storage!'
                                    )
                                }
                            >
                                Save
                            </button>
                        </div>

                        {/* Data Table */}
                        <div className={styles.tableWrapper}>
                            <table className={styles.resultTable}>
                                <tbody>
                                    {resultTableData.map((row, idx) => (
                                        <tr
                                            key={idx}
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
                                                →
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

                        {/* Analysis Text */}
                        <h2 className={styles.sectionTitle}>Analysis</h2>
                        {requestError ? (
                            <p className={styles.analysisText}>
                                {requestError}
                            </p>
                        ) : (
                            <p className={styles.analysisText}>
                                {analysisText}
                            </p>
                        )}

                        {/* Action Button */}
                        <button
                            className={styles.actionBtn}
                            onClick={handleOpenRecommendations}
                            disabled={!recommendationResponse}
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
