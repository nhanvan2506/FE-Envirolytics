import React from "react";
import { useNavigate } from "react-router-dom";
import { FiWind, FiActivity, FiMapPin, FiArrowLeft } from "react-icons/fi";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import styles from "./HazardDetail.module.css";

interface TyphoonPath {
  time: string;
  location: {
    lat: number;
    lon: number;
  };
  wind_speed: number;
  pressure: number;
}

interface TyphoonData {
  storm_name: string;
  storm_type: string;
  current_location: {
    lat: number;
    lon: number;
  };
  max_wind_speed: number;
  central_pressure: number;
  status: string;
  description: string;
  predicted_path: TyphoonPath[];
}

// Mock Typhoon Data
const mockTyphoonData: TyphoonData = {
  storm_name: "YAGI",
  storm_type: "TYPHOON",
  current_location: {
    lat: 18.5,
    lon: 118.2,
  },
  max_wind_speed: 200,
  central_pressure: 930,
  status: "Active",
  description:
    "Typhoon YAGI is a severe tropical cyclone characterized by intense wind circulation and low pressure systems. It poses significant threats to coastal and inland regions with heavy rainfall, strong winds, and potential for storm surge. Continuous monitoring and evacuation procedures are recommended for affected areas.",
  predicted_path: [
    {
      time: "2024-09-05T00:00:00Z",
      location: {
        lat: 18.8,
        lon: 117.5,
      },
      wind_speed: 210,
      pressure: 925,
    },
    {
      time: "2024-09-05T12:00:00Z",
      location: {
        lat: 19.2,
        lon: 116.0,
      },
      wind_speed: 205,
      pressure: 930,
    },
    {
      time: "2024-09-06T00:00:00Z",
      location: {
        lat: 19.8,
        lon: 114.5,
      },
      wind_speed: 195,
      pressure: 935,
    },
    {
      time: "2024-09-06T12:00:00Z",
      location: {
        lat: 20.5,
        lon: 112.8,
      },
      wind_speed: 185,
      pressure: 940,
    },
    {
      time: "2024-09-07T00:00:00Z",
      location: {
        lat: 21.2,
        lon: 111.0,
      },
      wind_speed: 170,
      pressure: 950,
    },
  ],
};

const HazardDetail: React.FC = () => {
  const navigate = useNavigate();
  const data = mockTyphoonData;

  // Format time for chart display
  const chartData = data.predicted_path.map((item) => ({
    time: new Date(item.time).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    wind_speed: item.wind_speed,
    pressure: item.pressure,
    lat: item.location.lat,
    lon: item.location.lon,
  }));

  return (
    <div className={styles.container}>
      {/* Header Section */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate("/forecast")}>
          <FiArrowLeft size={18} />
          <span>Back to Forecast</span>
        </button>

        <div className={styles.titleSection}>
          <h1 className={styles.title}>{data.storm_name}</h1>
          <div className={styles.badgeGroup}>
            <span className={styles.typeBadge}>{data.storm_type}</span>
            <span className={`${styles.statusBadge} ${styles.statusActive}`}>
              {data.status}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>
            <FiWind size={24} />
          </div>
          <div className={styles.kpiContent}>
            <p className={styles.kpiLabel}>Max Wind Speed</p>
            <p className={styles.kpiValue}>{data.max_wind_speed} km/h</p>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>
            <FiActivity size={24} />
          </div>
          <div className={styles.kpiContent}>
            <p className={styles.kpiLabel}>Central Pressure</p>
            <p className={styles.kpiValue}>{data.central_pressure} hPa</p>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>
            <FiMapPin size={24} />
          </div>
          <div className={styles.kpiContent}>
            <p className={styles.kpiLabel}>Current Location</p>
            <p className={styles.kpiValue}>
              {data.current_location.lat.toFixed(1)}°N,{" "}
              {data.current_location.lon.toFixed(1)}°E
            </p>
          </div>
        </div>
      </div>

      {/* Description Section */}
      <div className={styles.descriptionSection}>
        <h2 className={styles.sectionTitle}>Overview</h2>
        <p className={styles.description}>{data.description}</p>
      </div>

      {/* Analytics Row */}
      <div className={styles.analyticsRow}>
        {/* Map Placeholder */}
        <div className={styles.mapPlaceholder}>
          <p>Map view plotting predicted_path coordinates</p>
        </div>

        {/* Trend Chart */}
        <div className={styles.chartSection}>
          <h3 className={styles.chartTitle}>Typhoon Track Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis
                yAxisId="left"
                label={{
                  value: "Wind Speed (km/h)",
                  angle: -90,
                  position: "insideLeft",
                  style: { fontSize: 12 },
                }}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                label={{
                  value: "Pressure (hPa)",
                  angle: 90,
                  position: "insideRight",
                  style: { fontSize: 12 },
                }}
                tick={{ fontSize: 12 }}
                stroke="#6b7280"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#37375C",
                  border: "none",
                  borderRadius: "6px",
                  padding: "8px 12px",
                }}
                labelStyle={{ color: "#ffffff", fontSize: "12px" }}
              />
              <Legend
                wrapperStyle={{ paddingTop: "16px", fontSize: "12px" }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="wind_speed"
                stroke="#dc2626"
                name="Wind Speed (km/h)"
                strokeWidth={2}
                dot={{ fill: "#dc2626", r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="pressure"
                stroke="#2563eb"
                name="Pressure (hPa)"
                strokeWidth={2}
                dot={{ fill: "#2563eb", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Predicted Timeline Table */}
      <div className={styles.timelineSection}>
        <h2 className={styles.sectionTitle}>Predicted Timeline</h2>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Time</th>
                <th>Latitude</th>
                <th>Longitude</th>
                <th>Wind Speed (km/h)</th>
                <th>Pressure (hPa)</th>
              </tr>
            </thead>
            <tbody>
              {data.predicted_path.map((item, index) => (
                <tr key={index}>
                  <td>
                    {new Date(item.time).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                  </td>
                  <td>{item.location.lat.toFixed(2)}°N</td>
                  <td>{item.location.lon.toFixed(2)}°E</td>
                  <td>{item.wind_speed}</td>
                  <td>{item.pressure}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HazardDetail;
