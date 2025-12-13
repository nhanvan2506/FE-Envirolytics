import React, { useState } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import styles from './dashboard.module.css';

const Dashboard: React.FC = () => {
  const [location, setLocation] = useState('Ho Chi Minh City');
  const [airQualityPeriod, setAirQualityPeriod] = useState('Weekly');
  const [tempPeriod, setTempPeriod] = useState('Monthly');
  const [humidityPeriod, setHumidityPeriod] = useState('Daily');
  const [rainfallPeriod, setRainfallPeriod] = useState('Daily');

  // Air Quality Data
  const airQualityData = [
    { week: 'Week 1', PM25: 75, PM10: 55 },
    { week: 'Week 2', PM25: 45, PM10: 35 },
    { week: 'Week 3', PM25: 85, PM10: 65 },
    { week: 'Week 4', PM25: 35, PM10: 25 },
  ];

  // Temperature Data
  const temperatureData = [
    { month: 'JAN', temp: 27 },
    { month: 'FEB', temp: 28 },
    { month: 'MAR', temp: 29 },
    { month: 'APR', temp: 30 },
    { month: 'MAY', temp: 32 },
    { month: 'JUN', temp: 31 },
    { month: 'JUL', temp: 30 },
    { month: 'AUG', temp: 30 },
    { month: 'SEP', temp: 29 },
    { month: 'OCT', temp: 28 },
    { month: 'NOV', temp: 27 },
    { month: 'DEC', temp: 26 },
  ];

  // Humidity Data
  const humidityData = [
    { time: '0:00', humidity: 75 },
    { time: '3:00', humidity: 65 },
    { time: '6:00', humidity: 80 },
    { time: '9:00', humidity: 70 },
    { time: '12:00', humidity: 85 },
    { time: '15:00', humidity: 90 },
    { time: '18:00', humidity: 82 },
  ];

  // Rainfall Data
  const rainfallData = [
    { time: '0:00', rainfall: 5 },
    { time: '3:00', rainfall: 0 },
    { time: '6:00', rainfall: 18 },
    { time: '9:00', rainfall: 12 },
    { time: '12:00', rainfall: 8 },
    { time: '15:00', rainfall: 0 },
    { time: '18:00', rainfall: 14 },
  ];

  const uvIndex = 8;
  const windSpeed = 4;
  const windGust = 15;
  const windDirection = '55°SW';
  const currentHumidity = 70;
  const totalRainfall = 50;

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.dashboardHeader}>
        <h1 className={styles.dashboardTitle}>Dashboard</h1>
        <div className={styles.locationSelector}>
          <select value={location} onChange={(e) => setLocation(e.target.value)}>
            <option>Ho Chi Minh City</option>
            <option>Ha Noi</option>
            <option>Da Nang</option>
          </select>
        </div>
      </div>

      <div className={styles.dashboardGrid}>
        {/* Air Quality */}
        <div className={`${styles.card} ${styles.cardLarge}`}>
          <div className={styles.cardHeader}>
            <h2>Air Quality</h2>
            <select value={airQualityPeriod} onChange={(e) => setAirQualityPeriod(e.target.value)} className={styles.periodSelect}>
              <option>Weekly</option>
              <option>Monthly</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={airQualityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="week" stroke="#666" style={{ fontSize: '12px' }} />
              <YAxis stroke="#666" style={{ fontSize: '12px' }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="PM25" stroke="#2D3748" strokeWidth={2} dot={{ r: 4 }} name="PM2.5" />
              <Line type="monotone" dataKey="PM10" stroke="#48BB78" strokeWidth={2} dot={{ r: 4 }} name="PM10" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Temperature */}
        <div className={`${styles.card} ${styles.cardLarge}`}>
          <div className={styles.cardHeader}>
            <h2>Temperature</h2>
            <select value={tempPeriod} onChange={(e) => setTempPeriod(e.target.value)} className={styles.periodSelect}>
              <option>Monthly</option>
              <option>Weekly</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={temperatureData}>
              <defs>
                <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4299E1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4299E1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" stroke="#666" style={{ fontSize: '12px' }} />
              <YAxis stroke="#666" style={{ fontSize: '12px' }} domain={[0, 35]} />
              <Tooltip />
              <Area type="monotone" dataKey="temp" stroke="#4299E1" fillOpacity={1} fill="url(#colorTemp)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Wind Speed */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Wind Speed</h2>
          </div>
          <div className={styles.windContent}>
            <div className={styles.windGauge}>
              <svg viewBox="0 0 200 120" className={styles.gaugeSvg}>
                <path
                  d="M 30 100 A 70 70 0 0 1 170 100"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 30 100 A 70 70 0 0 1 100 30"
                  fill="none"
                  stroke="#48BB78"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <circle cx="100" cy="100" r="4" fill="#2D3748" />
                <line
                  x1="100"
                  y1="100"
                  x2="140"
                  y2="60"
                  stroke="#2D3748"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <text x="100" y="80" textAnchor="middle" className={styles.gaugeLabel}>4</text>
                <text x="100" y="95" textAnchor="middle" className={styles.gaugeUnit}>km/h</text>
                <text x="30" y="115" textAnchor="start" className={styles.gaugeMark}>0</text>
                <text x="170" y="115" textAnchor="end" className={styles.gaugeMark}>E</text>
                <text x="100" y="35" textAnchor="middle" className={styles.gaugeMark}>N</text>
              </svg>
            </div>
            <div className={styles.windDetails}>
              <div className={styles.windRow}>
                <span className={styles.windLabel}>Wind Speed</span>
                <span className={styles.windValue}>{windSpeed} km/h</span>
              </div>
              <div className={styles.windRow}>
                <span className={styles.windLabel}>Wind Gust</span>
                <span className={styles.windValue}>{windGust} km/h</span>
              </div>
              <div className={styles.windRow}>
                <span className={styles.windLabel}>Direction</span>
                <span className={styles.windValue}>{windDirection}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Humidity */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Humidity</h2>
            <select value={humidityPeriod} onChange={(e) => setHumidityPeriod(e.target.value)} className={styles.periodSelect}>
              <option>Daily</option>
              <option>Weekly</option>
            </select>
          </div>
          <div className={styles.currentValue}>
            <span className={styles.currentLabel}>Current Humidity</span>
            <span className={styles.currentNumber}>{currentHumidity}%</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={humidityData}>
              <defs>
                <linearGradient id="colorHumidity" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#48BB78" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#48BB78" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="time" stroke="#666" style={{ fontSize: '11px' }} />
              <YAxis stroke="#666" style={{ fontSize: '11px' }} domain={[0, 100]} />
              <Tooltip />
              <Area type="monotone" dataKey="humidity" stroke="#48BB78" fillOpacity={1} fill="url(#colorHumidity)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* UV Index */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>UV Index</h2>
          </div>
          <div className={styles.uvContent}>
            <div className={styles.uvInfo}>
              <div className={styles.uvCurrent}>Current UV Index {uvIndex}</div>
              <div className={styles.uvWarning}>Very high, you should stay in house to 4pm</div>
            </div>
            <div className={styles.uvSlider}>
              <input
                type="range"
                min="0"
                max="11"
                value={uvIndex}
                readOnly
                className={styles.uvRange}
              />
              <div className={styles.uvGradient}></div>
            </div>
          </div>
        </div>

        {/* Rainfall */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2>Rainfall</h2>
            <select value={rainfallPeriod} onChange={(e) => setRainfallPeriod(e.target.value)} className={styles.periodSelect}>
              <option>Daily</option>
              <option>Weekly</option>
            </select>
          </div>
          <div className={styles.currentValue}>
            <span className={styles.currentLabel}>Total Rainfall</span>
            <span className={styles.currentNumber}>{totalRainfall}mm</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={rainfallData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="time" stroke="#666" style={{ fontSize: '11px' }} />
              <YAxis stroke="#666" style={{ fontSize: '11px' }} />
              <Tooltip />
              <Bar dataKey="rainfall" fill="#48BB78" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;