import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { useMemo, useState, useEffect, type ChangeEvent } from "react";
// import { useNavigate } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import AlertCircle from "lucide-react/dist/esm/icons/alert-circle";

import "./Forecast.css";
import { VIETNAM_PROVINCES } from "../../config/vietnam-province";

import { normalizeProvinceName } from "../../config/vietnam-province";

import { postAirForecast, postForecast } from "./forecast";
import { saveHazards, type HazardAlertPayload } from "./hazards";


const rainfallData = [
  { time: "0:00", value: 2 },
  { time: "3:00", value: 5 },
  { time: "6:00", value: 12 },
  { time: "9:00", value: 15 },
  { time: "12:00", value: 13 },
  { time: "15:00", value: 8 },
  { time: "18:00", value: 6 },
];

// const weeklyForecast = [
//   { day: "Tue", chance: 80, weather: "cloudy-rain" },
//   { day: "Wed", chance: 75, weather: "cloudy-rain" },
//   { day: "Thu", chance: 90, weather: "thunder" },
//   { day: "Fri", chance: 70, weather: "cloudy-rain" },
//   { day: "Sat", chance: 60, weather: "cloudy-rain" },
//   { day: "Sun", chance: 55, weather: "cloudy-rain" },
// ];

const weeklyTemperature = [
  { day: "Mon", high: 32, low: 25 },
  { day: "Tue", high: 31, low: 24 },
  { day: "Wed", high: 30, low: 23 },
  { day: "Thu", high: 29, low: 24 },
  { day: "Fri", high: 31, low: 25 },
  { day: "Sat", high: 32, low: 24 },
  { day: "Sun", high: 33, low: 25 },
];

const nearbyCities = [
  { name: "Đà Lạt", chance: 5, weather: "sunny" },
  { name: "Nha Trang", chance: 15, weather: "thunder" },
  { name: "Vũng Tàu", chance: 20, weather: "rain" },
  { name: "Phan Thiết", chance: 10, weather: "rain" },
];

// const additionalMetrics = {
//   uvIndex: 8.5,
//   visibility: 10,
//   pressure: 1013,
//   dewPoint: 24,
//   sunrise: "05:45",
//   sunset: "18:20",
//   humidity: 68,
//   windKph: 12,
//   feelsLike: 34,
// };

const historicalAccuracyData = [
  { date: "Mon", predictedAQI: 45, actualAQI: 48 },
  { date: "Tue", predictedAQI: 52, actualAQI: 50 },
  { date: "Wed", predictedAQI: 58, actualAQI: 60 },
  { date: "Thu", predictedAQI: 65, actualAQI: 63 },
  { date: "Fri", predictedAQI: 75, actualAQI: 77 },
  { date: "Sat", predictedAQI: 68, actualAQI: 70 },
  { date: "Sun", predictedAQI: 55, actualAQI: 54 },
];

const fallbackAqiForecastData = [
  { day: "Mon", aqi: 45 },
  { day: "Tue", aqi: 52 },
  { day: "Wed", aqi: 58 },
  { day: "Thu", aqi: 65 },
  { day: "Fri", aqi: 75 },
  { day: "Sat", aqi: 68 },
  { day: "Sun", aqi: 55 },
];

interface HazardAlert {
  id: string;
  type: "Air Quality" | "Temperature";
  severity: "Critical" | "Warning";
  alert_value: number;
  timestamp: string;
  date: string;
  description: string;
}

interface StoredHazardAlert extends HazardAlert {
  province: string;
  savedAt: string;
}

const HAZARD_STORAGE_KEY = "forecast-hazard-alerts";

const formatAlertTimestamp = (timestamp: string) =>
  new Date(timestamp).toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const SunIcon = ({ small }: { small?: boolean }) => (
  <svg
    viewBox="0 0 100 100"
    className={small ? "weather-icon-small" : "weather-icon-large"}
  >
    <defs>
      <radialGradient id="sunGradient" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFE066" />
        <stop offset="100%" stopColor="#FFA500" />
      </radialGradient>
    </defs>
    <circle cx="50" cy="50" r="25" fill="url(#sunGradient)" />
    {[...Array(8)].map((_, i) => (
      <line
        key={i}
        x1="50"
        y1="15"
        x2="50"
        y2="5"
        stroke="#FFA500"
        strokeWidth="4"
        strokeLinecap="round"
        transform={`rotate(${i * 45} 50 50)`}
      />
    ))}
  </svg>
);

const CloudyRainIcon = ({ small }: { small?: boolean }) => (
  <svg
    viewBox="0 0 60 50"
    className={small ? "weather-icon-small" : "weather-icon"}
  >
    <ellipse cx="35" cy="20" rx="15" ry="12" fill="#E0E0E0" />
    <ellipse cx="25" cy="22" rx="12" ry="10" fill="#BDBDBD" />
    <ellipse cx="42" cy="24" rx="10" ry="8" fill="#BDBDBD" />
    {[15, 25, 35, 45].map((x, i) => (
      <ellipse
        key={i}
        cx={x}
        cy={38 + (i % 2) * 4}
        rx="2"
        ry="4"
        fill="#64B5F6"
      />
    ))}
  </svg>
);

const ThunderIcon = ({ small }: { small?: boolean }) => (
  <svg
    viewBox="0 0 60 50"
    className={small ? "weather-icon-small" : "weather-icon"}
  >
    <ellipse cx="35" cy="18" rx="15" ry="12" fill="#78909C" />
    <ellipse cx="25" cy="20" rx="12" ry="10" fill="#546E7A" />
    <ellipse cx="42" cy="22" rx="10" ry="8" fill="#546E7A" />
    <polygon points="30,25 25,38 32,36 28,50 38,32 31,34" fill="#FFD54F" />
    <polygon points="38,28 35,38 40,37 37,48 44,35 39,36" fill="#FFCA28" />
  </svg>
);

const RainIcon = ({ small }: { small?: boolean }) => (
  <svg
    viewBox="0 0 60 50"
    className={small ? "weather-icon-small" : "weather-icon"}
  >
    <ellipse cx="35" cy="18" rx="15" ry="12" fill="#90A4AE" />
    <ellipse cx="25" cy="20" rx="12" ry="10" fill="#78909C" />
    <ellipse cx="42" cy="22" rx="10" ry="8" fill="#78909C" />
    {[15, 22, 30, 38, 45].map((x, i) => (
      <ellipse
        key={i}
        cx={x}
        cy={35 + (i % 2) * 5}
        rx="3"
        ry="5"
        fill="#42A5F5"
      />
    ))}
  </svg>
);

const SunnyCityIcon = () => (
  <svg viewBox="0 0 80 80" className="city-weather-icon">
    <defs>
      <radialGradient id="citySunGradient" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FFE066" />
        <stop offset="100%" stopColor="#FFA500" />
      </radialGradient>
    </defs>
    <ellipse cx="55" cy="50" rx="12" ry="10" fill="#E8E8E8" opacity="0.8" />
    <circle cx="40" cy="40" r="20" fill="url(#citySunGradient)" />
    {[...Array(8)].map((_, i) => (
      <line
        key={i}
        x1="40"
        y1="12"
        x2="40"
        y2="4"
        stroke="#FFA500"
        strokeWidth="3"
        strokeLinecap="round"
        transform={`rotate(${i * 45} 40 40)`}
      />
    ))}
  </svg>
);

const WeatherIcon = ({ type, small }: { type: string; small?: boolean }) => {
  switch (type) {
    case "sunny":
      return <SunIcon small={small} />;
    case "cloudy-rain":
      return <CloudyRainIcon small={small} />;
    case "thunder":
      return <ThunderIcon small={small} />;
    case "rain":
      return <RainIcon small={small} />;
    default:
      return <SunIcon small={small} />;
  }
};

const CityWeatherIcon = ({ type }: { type: string }) => {
  switch (type) {
    case "sunny":
      return <SunnyCityIcon />;
    case "thunder":
      return <ThunderIcon />;
    case "rain":
      return <RainIcon />;
    default:
      return <SunnyCityIcon />;
  }
};

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
}

const CustomTooltip = ({ active, payload }: TooltipProps) => {
  if (active && payload && payload.length) {
    return <div className="rainfall-tooltip">{payload[0].value}%</div>;
  }
  return null;
};

// type ViewMode = "forecast" | "history";

const Forecast = () => {
  const navigate = useNavigate();
  const [selectedProvince, setSelectedProvince] = useState("79"); // HCMC
  // const [viewMode, setViewMode] = useState<ViewMode>("forecast");
  // const [startDate, setStartDate] = useState("");
  // const [endDate, setEndDate] = useState("");

  // server data
  const [apiTemperature, setApiTemperature] = useState<number[] | null>(null);
  const [apiRainProb, setApiRainProb] = useState<number[] | null>(null);
  const [apiTimestamps, setApiTimestamps] = useState<string[] | null>(null);
  const [apiAqi, setApiAqi] = useState<number[] | null>(null);
  const [apiAqiTimestamps, setApiAqiTimestamps] = useState<string[] | null>(null);
  const [loadingApi, setLoadingApi] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Clickable selections
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [selectedHourIndex, setSelectedHourIndex] = useState(0);

  const provinceName = useMemo(() => {
    return (
      VIETNAM_PROVINCES.find((p) => String(p.code) === String(selectedProvince))
        ?.name ?? "Select a province"
    );
  }, [selectedProvince]);

  // fetch when province changes
  useEffect(() => {
    if (!provinceName || provinceName === "Select a province") return;
    const apiProvince = normalizeProvinceName(provinceName);
    let isCancelled = false;

    const loadForecastData = async () => {
      setLoadingApi(true);
      setApiError(null);

      try {
        // const [forecast, airForecast] = await Promise.all([
        //   postForecast(apiProvince),
        //   postAirForecast(apiProvince),
        // ]);

        const forecast = await postForecast(apiProvince);
        const airForecast = await postAirForecast(apiProvince);

        if (isCancelled) return;

        const timestamps = forecast.predictions.map((p) => p.target_timestamp);
        const roundedTemp = forecast.temperature.map((t) => Number(t.toFixed(1)));
        const airTimestamps = airForecast.predictions.map((p) => p.target_timestamp);
        const roundedAqi = airForecast.aqi.map((value) => Number(value.toFixed(1)));

        setApiTemperature(roundedTemp);
        setApiRainProb(forecast.rain_probability);
        setApiTimestamps(timestamps);
        setApiAqi(roundedAqi);
        setApiAqiTimestamps(airTimestamps);
      } catch (err) {
        if (isCancelled) return;

        console.error(err);
        setApiError("Failed to load forecast");
        setApiTemperature(null);
        setApiRainProb(null);
        setApiTimestamps(null);
        setApiAqi(null);
        setApiAqiTimestamps(null);
      } finally {
        if (!isCancelled) {
          setLoadingApi(false);
        }
      }
    };

    void loadForecastData();

    return () => {
      isCancelled = true;
    };
  }, [provinceName]);

  const handleProvinceChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedProvince(e.target.value);
    setSelectedDayIndex(0);
    setSelectedHourIndex(0);
  };

  const rainProbabilityData = useMemo(() => {
  if (apiRainProb && apiTimestamps) {
    return apiRainProb.slice(0, 24).map((p, idx) => {
      const ts = new Date(apiTimestamps[idx]);

      return {
        time: ts.toLocaleTimeString([], { hour: "2-digit" }),
        probability: Math.round(p * 100),
      };
    });
  }

  return rainfallData.map((d) => ({
    time: d.time,
    probability: Math.min(100, Math.round(d.value * 5)),
  }));
}, [apiRainProb, apiTimestamps]);

  const dailyForecast = useMemo(() => {
  if (apiTemperature && apiRainProb && apiTimestamps) {
    const targetHour = new Date(apiTimestamps[0]).getHours();

    const days = apiTimestamps
      .map((ts, idx) => {
        const date = new Date(ts);

        return {
          hour: date.getHours(),
          day: date.toLocaleDateString([], { weekday: "short" }),
          date: date.toLocaleDateString([], {
            month: "short",
            day: "numeric",
          }),
          high: Math.round(apiTemperature[idx]),
          low: Math.round(apiTemperature[idx] - 2),
          chance: Math.round((apiRainProb[idx] ?? 0) * 100),
          weather:
            apiRainProb[idx] >= 0.8
              ? "thunder"
              : apiRainProb[idx] >= 0.5
              ? "rain"
              : "cloudy-rain",
        };
      })
      .filter((d) => d.hour === targetHour)
      .slice(0, 7);

    return days;
  }

  // fallback data with correct structure
  return weeklyTemperature.map((d) => ({
    day: d.day,
    date: "",
    high: d.high,
    low: d.low,
    chance: 0,
    weather: "sunny",
  }));
}, [apiTemperature, apiRainProb, apiTimestamps]);

  const aqiForecastData = useMemo(() => {
    if (apiAqi && apiAqiTimestamps) {
      return apiAqi
        .map((value, idx) => {
          const date = new Date(apiAqiTimestamps[idx]);

          return {
            day: date.toLocaleDateString([], { weekday: "short" }),
            aqi: Math.round(value),
          };
        })
        .filter((_, idx) => idx % 24 === 0)
        .slice(0, 7);
    }

    return fallbackAqiForecastData;
  }, [apiAqi, apiAqiTimestamps]);

  const hourlyForecast = useMemo(() => {
    // use API data if available; otherwise fallback to mock
    if (apiTemperature && apiRainProb && apiTimestamps) {
      // build a list for the next 24 hours (or less if not enough data)
      return apiTemperature.slice(0, 24).map((temp, idx) => {
        const chance = Math.round((apiRainProb[idx] ?? 0) * 100);
        const icon =
          chance >= 80 ? "thunder" : chance >= 50 ? "rain" : "cloudy-rain";
        // parse timestamp to hour:minute
        const ts = new Date(apiTimestamps[idx]);
        const time = ts.toLocaleString([], {
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
        });
        return { time, temp, chance, icon };
      });
    }

    return [
      {
        time: "Now",
        temp: weeklyTemperature[0].high,
        chance: 5,
        icon: "sunny",
      },
      ...rainfallData.map((d, idx) => {
        const chance = Math.min(100, Math.round(d.value * 6 + 10));
        const temp = Math.max(
          24,
          weeklyTemperature[0].high - Math.floor(idx / 2),
        );
        const icon =
          d.value >= 12 ? "thunder" : d.value >= 6 ? "rain" : "cloudy-rain";
        return { time: d.time, temp, chance, icon, rainMm: d.value };
      }),
    ];
  }, [apiTemperature, apiRainProb, apiTimestamps]);

  const hazardAlerts = useMemo(() => {
    const alerts: HazardAlert[] = [];

    if (apiAqi && apiAqiTimestamps) {
      apiAqi.forEach((aqi, idx) => {
        if (aqi <= 100) return;

        const timestamp = apiAqiTimestamps[idx];
        if (!timestamp) return;

        alerts.push({
          id: `aqi-${timestamp}`,
          type: "Air Quality",
          severity: aqi > 150 ? "Critical" : "Warning",
          alert_value: Number(aqi.toFixed(1)),
          timestamp,
          date: formatAlertTimestamp(timestamp),
          description: `Predicted AQI is ${Math.round(
            aqi,
          )} at ${formatAlertTimestamp(
            timestamp,
          )}. Limit outdoor activities and consider a mask if sensitive.`,
        });
      });
    }

    if (apiTemperature && apiTimestamps) {
      apiTemperature.forEach((temperature, idx) => {
        const isHeatWarning = temperature > 35;
        const isColdWarning = temperature < 20;

        if (!isHeatWarning && !isColdWarning) return;

        const timestamp = apiTimestamps[idx];
        if (!timestamp) return;

        alerts.push({
          id: `temp-${timestamp}`,
          type: "Temperature",
          severity: "Warning",
          alert_value: Number(temperature.toFixed(1)),
          timestamp,
          date: formatAlertTimestamp(timestamp),
          description: isHeatWarning
            ? `Predicted temperature reaches ${temperature.toFixed(
                1,
              )}°C at ${formatAlertTimestamp(
                timestamp,
              )}. High-temperature conditions are expected.`
            : `Predicted temperature drops to ${temperature.toFixed(
                1,
              )}°C at ${formatAlertTimestamp(
                timestamp,
              )}. Low-temperature conditions are expected.`,
        });
      });
    }

    return alerts.sort(
      (left, right) =>
        new Date(left.timestamp).getTime() - new Date(right.timestamp).getTime(),
    );
  }, [apiAqi, apiAqiTimestamps, apiTemperature, apiTimestamps]);

  useEffect(() => {
    if (hazardAlerts.length === 0) return;

    const storedHazards: StoredHazardAlert[] = hazardAlerts.map((alert) => ({
      ...alert,
      province: provinceName,
      savedAt: new Date().toISOString(),
    }));

    window.localStorage.setItem(
      HAZARD_STORAGE_KEY,
      JSON.stringify(storedHazards),
    );

    const backendHazards: HazardAlertPayload[] = hazardAlerts.map((alert) => ({
      ...alert,
      province: provinceName,
    }));

    void saveHazards(backendHazards).catch((error) => {
      console.error("Failed to save hazards to backend", error);
    });
  }, [hazardAlerts, provinceName]);

  // const selectedDay = dailyForecast[selectedDayIndex] ?? dailyForecast[0];
  // const selectedHour = hourlyForecast[selectedHourIndex] ?? hourlyForecast[0];

  const handleCityQuickJump = (cityName: string) => {
    // Simple heuristic to jump to a province label; adjust mapping to your own data.
    const guess =
      cityName === "Đà Lạt"
        ? "Lâm Đồng"
        : cityName === "Nha Trang"
          ? "Khánh Hòa"
          : cityName === "Vũng Tàu"
            ? "Bà Rịa - Vũng Tàu"
            : cityName === "Phan Thiết"
              ? "Bình Thuận"
              : "";

    if (!guess) return;

    const match = VIETNAM_PROVINCES.find((p) =>
      p.name.toLowerCase().includes(guess.toLowerCase()),
    );

    if (match) {
      setSelectedProvince(String(match.code));
      setSelectedDayIndex(0);
      setSelectedHourIndex(0);
    }
  };

  return (
    <div className="weather-container">
      {/* Loading/Error */}
      {loadingApi && <div className="loading">Loading forecast...</div>}
      {apiError && <div className="error">{apiError}</div>}

      

      {/* Rain Possibilities Header */}
      <div className="rain-header">
        <h2 className="section-title">Rain Possibilities</h2>
        <div className="city-dropdown">
          <select
            name="region_id"
            className="province-select"
            value={selectedProvince}
            onChange={handleProvinceChange}
          >
            <option value="">Select a province</option>
            {VIETNAM_PROVINCES.map((province) => (
              <option key={province.code} value={province.code}>
                {province.name}
              </option>
            ))}
          </select>
          {/* Custom Arrow Icon */}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>

      {/* Current conditions
      <section className="now-grid" aria-label="Current conditions">
        <div className="now-card">
          <div className="now-top">
            <div>
              <div className="now-location">{provinceName}</div>
              <div className="now-condition">Sunny</div>
            </div>
            <div className="now-icon" aria-hidden="true">
              <SunIcon />
            </div>
          </div>

          <div className="now-main">
            <div>
              <div className="now-temp">{weeklyTemperature[0].high}°</div>
              <div className="now-desc">
                Feels like {additionalMetrics.feelsLike}° • Humidity{" "}
                {additionalMetrics.humidity}%
              </div>
            </div>
            <div className="now-hi-lo">
              <div>
                <span className="mini-label">High</span>
                <span className="mini-value">{weeklyTemperature[0].high}°</span>
              </div>
              <div>
                <span className="mini-label">Low</span>
                <span className="mini-value">{weeklyTemperature[0].low}°</span>
              </div>
            </div>
          </div>
        </div>

        <div className="now-side" aria-label="Quick details">
          <div className="mini-card">
            <div className="mini-label">Selected day</div>
            <div>
              <span className="mini-value">{selectedDay.label}</span>
            </div>
          </div>

          <div className="mini-card">
            <div className="mini-label">Selected hour</div>
            <div>
              <span className="mini-value">{selectedHour.time}</span>
            </div>
          </div>

          <div className="mini-card">
            <div className="mini-label">Wind</div>
            <div>
              <span className="mini-value">{additionalMetrics.windKph}</span>
              <span className="mini-unit">km/h</span>
            </div>
          </div>

          <div className="mini-card">
            <div className="mini-label">Visibility</div>
            <div>
              <span className="mini-value">{additionalMetrics.visibility}</span>
              <span className="mini-unit">km</span>
            </div>
          </div>
        </div>
      </section> */}

      {/* Hourly */}
      <section className="section" aria-label="Hourly forecast">
        <div className="section-head">
          <h2 className="section-title">Hourly</h2>
          <span className="section-note">Tap a card to select</span>
        </div>

        <div className="hourly-strip">
          {hourlyForecast.map((h, idx) => (
            <button
              key={`${h.time}-${idx}`}
              type="button"
              className={`hourly-card ${
                idx === selectedHourIndex ? "is-selected" : ""
              }`}
              onClick={() => setSelectedHourIndex(idx)}
              aria-pressed={idx === selectedHourIndex}
            >
              <div className="hourly-time">{h.time}</div>
              <div className="hourly-icon" aria-hidden="true">
                <WeatherIcon type={h.icon} small />
              </div>
              <div className="hourly-temp">{h.temp}°</div>
              <div className="hourly-rain">{h.chance}%</div>
            </button>
          ))}
        </div>
      </section>

      {/* Daily */}
      {/* Daily */}
      <section className="section" aria-label="7-day forecast">
        <div className="section-head">
          <h2 className="section-title">7-Day Forecast</h2>
          <span className="section-note">Tap a day to select</span>
        </div>

        <div className="daily-compact-card">
          {dailyForecast.map((d, idx) => (
            <button
              key={`${d.day}-${idx}`}
              type="button"
              className={`daily-compact-item ${
                idx === 0 ? "daily-compact-item--today" : ""
              } ${idx === selectedDayIndex ? "is-selected" : ""}`}
              onClick={() => setSelectedDayIndex(idx)}
              aria-pressed={idx === selectedDayIndex}
            >
              <div className="daily-compact-day">
                {idx === 0 ? "Today" : d.day}
              </div>

              <div className="daily-compact-date">{d.date}</div>

              <div className="daily-compact-icon" aria-hidden="true">
                <WeatherIcon type={d.weather} small />
              </div>

              <div className="daily-compact-temps">
                <span className="daily-compact-high">{d.high}°</span>
                <span className="daily-compact-low">{d.low}°</span>
              </div>

              <div className="daily-compact-rain-bar">
                <div
                  className="daily-compact-rain-fill"
                  style={{ width: `${d.chance}%` }}
                />
              </div>

              <div className="daily-compact-chance">{d.chance}%</div>
            </button>
          ))}
        </div>
      </section>

      {/* Additional metrics
      <div className="metrics-section">
        <div className="section-head">
          <h2 className="section-title">Additional Metrics</h2>
          <span className="metric-badge">
            Selected: {selectedDay.label} • {selectedHour.time}
          </span>
        </div>

        <div className="metrics-grid">
          <div className="metric-card uv-card">
            <div className="metric-header">
              <span className="metric-label">UV Index</span>
              <span className="metric-mini">Risk</span>
            </div>
            <div className="metric-value-container">
              <span className="metric-value">{additionalMetrics.uvIndex}</span>
              <span className="metric-unit">High</span>
            </div>
            <div className="uv-gauge">
              <div
                className="uv-gauge-fill"
                style={{
                  width: `${(additionalMetrics.uvIndex / 11) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="metric-card visibility-card">
            <div className="metric-header">
              <span className="metric-label">Humidity</span>
              <span className="metric-mini">Air feel</span>
            </div>
            <div className="metric-value-container">
              <span className="metric-value">{additionalMetrics.humidity}</span>
              <span className="metric-unit">%</span>
            </div>
          </div>

          <div className="metric-card pressure-card">
            <div className="metric-header">
              <span className="metric-label">Pressure</span>
              <span className="metric-mini">Trend</span>
            </div>
            <div className="metric-value-container">
              <span className="metric-value">{additionalMetrics.pressure}</span>
              <span className="metric-unit">mb</span>
            </div>
            <div className="pressure-trend">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  stroke="#4CAF50"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Rising</span>
            </div>
          </div>

          <div className="metric-card dew-card">
            <div className="metric-header">
              <span className="metric-label">Dew Point</span>
              <span className="metric-mini">Comfort</span>
            </div>
            <div className="metric-value-container">
              <span className="metric-value">{additionalMetrics.dewPoint}</span>
              <span className="metric-unit">°C</span>
            </div>
          </div>
        </div>
      </div> */}

      {/* Bottom Section */}
      <div className="bottom-section">
        <div className="rainfall-section">
          <div className="section-head">
            <h3 className="rainfall-title">Rain Probability (%)</h3>
          </div>

          <div className="rainfall-chart">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={rainProbabilityData}
                margin={{ top: 20, right: 20, left: -10, bottom: 5 }}
              >
                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#666" }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#666" }}
                  domain={[0, "dataMax + 20"]}
                />

                <Tooltip content={<CustomTooltip />} cursor={false} />

                <Bar dataKey="probability" radius={[4, 4, 0, 0]} barSize={20}>
                  {rainProbabilityData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.probability ===
                        Math.max(...rainProbabilityData.map((d) => d.probability))
                          ? "#1B5E20"
                          : "#A5D6A7"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="air-quality-section">
          <div className="section-head">
            <h3 className="air-quality-title">Air Quality Forecast</h3>
          </div>

          <div className="air-quality-chart">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart
                data={aqiForecastData}
                margin={{ top: 20, right: 20, left: -10, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="aqi-gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FFB74D" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#FFB74D" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#666" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#666" }}
                  domain={[0, "dataMax + 20"]}
                />
                <Tooltip
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <div className="aqi-tooltip">AQI: {payload[0].value}</div>
                    ) : null
                  }
                  cursor={false}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  stroke="#FFB74D"
                  strokeWidth={2}
                  fill="url(#aqi-gradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* <div className="accuracy-section">
          <div className="accuracy-header">
            <h3 className="accuracy-title">Forecast Accuracy Analysis</h3>
            <span className="accuracy-badge">Avg Accuracy: 94%</span>
          </div> */}

          {/* <div className="accuracy-chart">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart
                data={historicalAccuracyData}
                margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#666" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "#666" }}
                  domain={[0, 100]}
                />
                <Tooltip content={<CustomTooltip />} cursor={false} />
                <Legend
                  wrapperStyle={{ paddingTop: "20px", fontSize: "12px" }}
                />
                <Line
                  type="monotone"
                  dataKey="actualAQI"
                  stroke="#1B5E20"
                  strokeWidth={3}
                  dot={{ fill: "#1B5E20", r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Actual AQI"
                />
                <Line
                  type="monotone"
                  dataKey="predictedAQI"
                  stroke="#81C784"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: "#81C784", r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Predicted AQI"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div> */}
{/* 
        <div className="nearby-section">
          <div className="section-head">
            <h3 className="nearby-title">Nearby Cities</h3>
            <span className="section-note">Tap to jump</span>
          </div>

          <div className="nearby-grid">
            {nearbyCities.map((city, index) => (
              <button
                key={index}
                type="button"
                className="city-card"
                onClick={() => handleCityQuickJump(city.name)}
              >
                <span className="city-name">{city.name}</span>
                <div className="city-content">
                  <span className="city-percentage">{city.chance}%</span>
                  <CityWeatherIcon type={city.weather} />
                </div>
              </button>
            ))}
          </div>
        </div> */}
        
      </div>
      {/* Hazard Warnings Section */}
      {hazardAlerts.length > 0 && (
        <section className="hazard-section">
          <h2 className="section-title">Hazard Warnings</h2>
          <div className="hazard-alerts-container">
            {hazardAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`alert-card alert-${alert.severity.toLowerCase()}`}
              >
                <div className="alert-icon">
                  <AlertCircle size={20} />
                </div>
                <div className="alert-content">
                  <div className="alert-header">
                    <h3 className="alert-title">{alert.type}</h3>
                    <span className={`alert-severity alert-severity-${alert.severity.toLowerCase()}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className="alert-desc">{alert.description}</p>
                  <p className="alert-value">
                    {alert.type === "Air Quality"
                      ? `AQI: ${alert.alert_value}`
                      : `Temperature: ${alert.alert_value}°C`}
                  </p>
                  <div className="alert-footer">
                    <span className="alert-date">{alert.date}</span>
                    <button 
                      className="view-detail-btn"
                      onClick={() => navigate(`/hazard-detail/${alert.id}`)}
                    >
                      View Detail
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Forecast;
