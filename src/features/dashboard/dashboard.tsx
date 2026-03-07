import React, { useState } from "react";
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
  Legend,
  ReferenceLine,
  ReferenceArea,
  Cell,
} from "recharts";
import styles from "./dashboard.module.css";
import WindCompass from "./WindCompass";
import { format } from "date-fns";

const Dashboard: React.FC = () => {
  const [location, setLocation] = useState("Ho Chi Minh City");
  const [airQualityPeriod, setAirQualityPeriod] = useState("Weekly");
  const [tempPeriod, setTempPeriod] = useState("Monthly");
  const [humidityPeriod, setHumidityPeriod] = useState("Daily");
  const [rainfallPeriod, setRainfallPeriod] = useState("Daily");

  // const [selectedDate, setSelectedDate] = useState(new Date());

  // Dữ liệu Air Quality theo giờ trong 7 ngày gần nhất (14/12 → 20/12/2025)
  // Chỉ lấy các mốc giờ chính: 0h, 6h, 12h, 18h mỗi ngày để biểu đồ không quá dày
  const airQualityData2 = [
    { date: "20/12", time: "0:00", PM25: 68, PM10: 48, label: "14/12 0h" },
    { date: "20/12", time: "01:00", PM25: 82, PM10: 55, label: "14/12 12h" },
    { date: "20/12", time: "02:00", PM25: 75, PM10: 52, label: "15/12 0h" },
    { date: "20/12", time: "03:00", PM25: 88, PM10: 60, label: "15/12 12h" },
    { date: "20/12", time: "04:00", PM25: 62, PM10: 45, label: "16/12 0h" },
    { date: "20/12", time: "05:00", PM25: 70, PM10: 50, label: "16/12 12h" },
    { date: "20/12", time: "06:00", PM25: 95, PM10: 68, label: "17/12 0h" },
    { date: "20/12", time: "07:00", PM25: 105, PM10: 75, label: "17/12 12h" },
    { date: "18/12", time: "08:00", PM25: 85, PM10: 62, label: "18/12 0h" },
    { date: "18/12", time: "09:00", PM25: 78, PM10: 55, label: "18/12 12h" },
    { date: "19/12", time: "10:00", PM25: 72, PM10: 50, label: "19/12 0h" },
    { date: "19/12", time: "11:00", PM25: 65, PM10: 45, label: "19/12 12h" },
    { date: "20/12", time: "12:00", PM25: 58, PM10: 40, label: "20/12 0h" },
    { date: "20/12", time: "13:00", PM25: 75, PM10: 52, label: "Bây giờ" },
    { date: "20/12", time: "14:00", PM25: 80, PM10: 55, label: "20/12 6h" },
    { date: "20/12", time: "15:00", PM25: 90, PM10: 60, label: "20/12 12h" },
    { date: "20/12", time: "16:00", PM25: 100, PM10: 70, label: "20/12 18h" },
  ];

  // Dữ liệu mock chỉ trong ngày 20/12, từ 00:00 đến 16:00 (mỗi 2 giờ một điểm)
  // Giả sử giờ hiện tại là 12:00 → điểm hiện tại là { time: '12:00', temp: 33 }
  const temperatureData = [
    { date: "20/12", time: "00:00", temp: 24, dayName: "Sat" },
    { date: "20/12", time: "01:00", temp: 23.2, dayName: "Sat" },
    { date: "20/12", time: "02:00", temp: 22.9, dayName: "Sat" },
    { date: "20/12", time: "03:00", temp: 22.7, dayName: "Sat" },
    { date: "20/12", time: "04:00", temp: 22.4, dayName: "Sat" },
    { date: "20/12", time: "05:00", temp: 21.9, dayName: "Sat" },
    { date: "20/12", time: "06:00", temp: 22.3, dayName: "Sat" },
    { date: "20/12", time: "07:00", temp: 22.5, dayName: "Sat" },
    { date: "20/12", time: "08:00", temp: 23.5, dayName: "Sat" },
    { date: "20/12", time: "09:00", temp: 24.5, dayName: "Sat" },
    { date: "20/12", time: "10:00", temp: 25.5, dayName: "Sat" },
    { date: "20/12", time: "11:00", temp: 26.5, dayName: "Sat" },
    { date: "20/12", time: "12:00", temp: 27.5, dayName: "Sat" },
    { date: "20/12", time: "13:00", temp: 28.5, dayName: "Sat" },
    { date: "20/12", time: "14:00", temp: 29.5, dayName: "Sat" },
    { date: "20/12", time: "15:00", temp: 29, dayName: "Sat" },
    { date: "20/12", time: "16:00", temp: 28, dayName: "Sat" },
  ];

  const currentTime = "16:00";

  const dataUpToNow = React.useMemo(() => {
    const index = temperatureData.findIndex(
      (item) => item.time === currentTime,
    );
    if (index === -1) return temperatureData;
    return temperatureData.slice(0, index + 1);
  }, []);

  const averageTemp = React.useMemo(() => {
    if (dataUpToNow.length === 0) return 28;
    const sum = dataUpToNow.reduce((acc, item) => acc + item.temp, 0);
    return Math.round((sum / dataUpToNow.length) * 10) / 10;
  }, [dataUpToNow]);

  // Rainfall Data
  const rainfallData = [
    { time: "0:00", rainfall: 5 },
    { time: "3:00", rainfall: 0 },
    { time: "6:00", rainfall: 18 },
    { time: "9:00", rainfall: 12 },
    { time: "12:00", rainfall: 8 },
    { time: "15:00", rainfall: 0 },
    { time: "18:00", rainfall: 14 },
  ];

  // Dữ liệu mẫu: Độ ẩm theo giờ trong 7 ngày gần nhất (từ 14/12 đến 20/12/2025)
  // Chỉ lấy một số giờ chính để biểu đồ dễ đọc: 0h, 6h, 12h, 18h mỗi ngày
  const humidityData2 = [
    { date: "14/12", time: "0:00", humidity: 82, dayName: "Sun" },
    { date: "14/12", time: "12:00", humidity: 68, dayName: "Sun" },
    { date: "15/12", time: "0:00", humidity: 85, dayName: "Mon" },
    { date: "15/12", time: "12:00", humidity: 72, dayName: "Mon" },
    { date: "16/12", time: "0:00", humidity: 80, dayName: "Tue" },
    { date: "16/12", time: "12:00", humidity: 65, dayName: "Tue" },
    { date: "17/12", time: "0:00", humidity: 88, dayName: "Wed" },
    { date: "17/12", time: "12:00", humidity: 70, dayName: "Wed" },
    { date: "18/12", time: "0:00", humidity: 83, dayName: "Thu" },
    { date: "18/12", time: "12:00", humidity: 75, dayName: "Thu" },
    { date: "19/12", time: "0:00", humidity: 81, dayName: "Fri" },
    { date: "19/12", time: "12:00", humidity: 73, dayName: "Fri" },
    { date: "20/12", time: "0:00", humidity: 78, dayName: "Sat" },
    { date: "20/12", time: "12:00", humidity: 70, dayName: "Sat" }, // ← Hôm nay, giờ hiện tại (giả sử 12:00)
  ];

  const uvIndex = 8;
  const windSpeed = 8;
  const windGust = 15;
  const windDirection = "55°SW";
  const currentHumidity = 70;
  const totalRainfall = 50;

  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.dashboardHeader}>
        <h1 className={styles.dashboardTitle}>Dashboard</h1>
        <div className={styles.locationSelector}>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            <option>Ho Chi Minh City</option>
            <option>Ha Noi</option>
            <option>Da Nang</option>
          </select>
        </div>
      </div>

      <div className={styles.dateHeader}>
        <div className={styles.currentDateTime}>
          <h3>Today: {format(new Date(), "HH:mm, dd MMMM yyyy")}</h3>
          <p>Updated at: {format(new Date(), "HH:mm")}</p>
        </div>
        {/* <div className={styles.datePicker}>
          <label>Select date: </label>
          <input
            type="date"
            value={format(selectedDate, 'yyyy-MM-dd')}
            onChange={(e) => setSelectedDate(new Date(e.target.value))}
          />
        </div> */}
      </div>

      <div className={styles.dashboardGrid}>
        {/* Air Quality */}
        <div className={`${styles.card} ${styles.cardLarge}`}>
          <div className={styles.cardHeader}>
            <h2>Air Quality</h2>
            <select
              value={airQualityPeriod}
              onChange={(e) => setAirQualityPeriod(e.target.value)}
              className={styles.periodSelect}
            >
              <option>Today</option>
              <option>Weekly (Daily)</option>
            </select>
          </div>
          <div className={styles.descriptionText}>
            <span>PM2.5 Good: &lt;35 | Medium: 35-75 | Bad: &gt;75</span>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={airQualityData2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="time"
                stroke="#666"
                style={{ fontSize: "12px" }}
                angle={-30}
                tick={{ fontSize: 12 }}
                height={60}
              />
              <YAxis
                stroke="#666"
                style={{ fontSize: "12px" }}
                domain={[0, 150]}
              />
              <Tooltip
                labelFormatter={(label, payload) => {
                  if (payload && payload[0]) {
                    const data = payload[0].payload;
                    return `${data.date} - ${label} (${data.time === '16:00' ? 'Now' : 'Past'})`;
                  }
                  return label;
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="PM25"
                stroke="#2D3748"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload.time === '16:00') {
                    return <circle cx={cx} cy={cy} r={7} fill="#ED8936" stroke="#fff" strokeWidth={3} />;
                  }
                  return (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill="#2D3748"
                      opacity={0.7}
                    />
                  );
                }}
                name="PM2.5"
              />
                <Line 
                type="monotone" 
                dataKey="PM10" 
                stroke="#48BB78" 
                strokeWidth={2} 
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload.time === '16:00') {
                    return <circle cx={cx} cy={cy} r={7} fill="#ED8936" stroke="#fff" strokeWidth={3} />;
                  }
                  return <circle cx={cx} cy={cy} r={4} fill="#2D3748" opacity={0.7} />;
                }} 
                name="PM10" 
              />
              <Line 
                type="monotone" 
                dataKey="PM10" 
                stroke="#48BB78" 
                strokeWidth={2} 
                dot={{ r: 4 }} 
                name="PM10" 
              />
              {/* Đánh dấu giờ hiện tại (hôm nay) */}
              <ReferenceLine
                x="16:00"
                stroke="#ED8936"
                strokeWidth={2}
                strokeDasharray="5 5"
                label={{
                  value: "Now",
                  position: "top",
                  fill: "#ED8936",
                  fontSize: 12,
                  offset: 10,
                }}
              />
              {/* Vùng nền nhẹ cho toàn bộ ngày hôm nay */}
              <ReferenceArea
                x1="0:00"
                x2="16:00"
                fill="#ED8936"
                fillOpacity={0.08}
                label={{
                  value: "Today",
                  position: "insideTopLeft",
                  fill: "#ED8936",
                  fontSize: 11,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Temperature */}
        <div className={`${styles.card} ${styles.cardLarge}`}>
          <div className={styles.cardHeader}>
            <h2>Temperature</h2>
            <select
              value={tempPeriod}
              onChange={(e) => setTempPeriod(e.target.value)}
              className={styles.periodSelect}
            >
              <option>Today</option>
              <option>Weekly (Daily)</option>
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
              <XAxis
                dataKey="time"
                stroke="#666"
                style={{ fontSize: "12px" }}
                angle={-30}
                tick={{ fontSize: 12 }}
                height={60}
              />
              <YAxis
                stroke="#666"
                style={{ fontSize: "12px" }}
                domain={[20, 35]}
              />
              <Tooltip
                labelFormatter={(label, payload) => {
                  if (payload && payload[0]) {
                    const data = payload[0].payload;
                    return `${data.date} - ${label} (${data.date === "20/12" ? "Now" : "Past"})`;
                  }
                  return label;
                }}
              />
              <Area
                type="monotone"
                dataKey="temp"
                stroke="#4299E1"
                fillOpacity={1}
                fill="url(#colorTemp)"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload.date === "20/12" && payload.time === "16:00") {
                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={7}
                        fill="#ED8936"
                        stroke="#fff"
                        strokeWidth={3}
                      />
                    );
                  }
                  return (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill="#4299E1"
                      opacity={0.7}
                    />
                  );
                }}
              />
              <ReferenceLine
                y={averageTemp}
                stroke="#ED8936"
                strokeDasharray="5 5"
                label={{
                  value: `Average: ${averageTemp}°C`,
                  position: "insideTopRight",
                  fill: "#ED8936",
                  fontSize: 12,
                }}
              />
              {/* Đánh dấu giờ hiện tại (hôm nay) */}
              <ReferenceLine
                x="16:00"
                stroke="#ED8936"
                strokeWidth={2}
                strokeDasharray="5 5"
                label={{
                  value: "Now",
                  position: "top",
                  fill: "#ED8936",
                  fontSize: 12,
                  offset: 10,
                }}
              />
              {/* Vùng nền nhẹ cho toàn bộ ngày hôm nay */}
              <ReferenceArea
                x1="0:00"
                x2="16:00"
                fill="#ED8936"
                fillOpacity={0.08}
                label={{
                  value: "Hôm nay",
                  position: "insideTopLeft",
                  fill: "#ED8936",
                  fontSize: 11,
                }}
              />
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
              <WindCompass windSpeed={windSpeed} direction={55} />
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
            <select
              value={humidityPeriod}
              onChange={(e) => setHumidityPeriod(e.target.value)}
              className={styles.periodSelect}
            >
              <option>Daily</option>
              <option>Weekly</option>
            </select>
          </div>
          <div className={styles.currentValue}>
            <span className={styles.currentLabel}>Current Humidity</span>
            <span className={styles.currentNumber}>{currentHumidity}%</span>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={humidityData2}>
              <defs>
                <linearGradient id="colorHumidity" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#48BB78" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#48BB78" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="time"
                tickFormatter={(value) => value}
                stroke="#666"
                style={{ fontSize: "11px" }}
              />
              <YAxis
                stroke="#666"
                style={{ fontSize: "11px" }}
                domain={[50, 100]}
              />
              <Tooltip
                labelFormatter={(label, payload) => {
                  if (payload && payload[0]) {
                    return `${payload[0].payload.date} (${payload[0].payload.dayName}) - ${label}`;
                  }
                  return label;
                }}
              />
              <Area
                type="monotone"
                dataKey="humidity"
                stroke="#48BB78"
                fillOpacity={1}
                fill="url(#colorHumidity)"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload.date === "20/12" && payload.time === "12:00") {
                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={7}
                        fill="#ED8936"
                        stroke="#fff"
                        strokeWidth={3}
                      />
                    );
                  }
                  return (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill="#48BB78"
                      opacity={0.6}
                    />
                  );
                }}
              />
              {/* Đánh dấu hôm nay bằng đường dọc + vùng nền nhẹ */}
              <ReferenceLine
                x="12:00"
                stroke="#ED8936"
                strokeWidth={2}
                strokeDasharray="5 5"
                ifOverflow="extendDomain"
                label={{
                  value: "Hôm nay (20/12)",
                  position: "top",
                  fill: "#ED8936",
                  fontSize: 12,
                  offset: 10,
                }}
              />
              {/* Vùng nền nhẹ cho ngày hôm nay (từ 0:00 đến 12:00 của 20/12) */}
              <ReferenceArea
                x1="0:00"
                x2="12:00"
                y1={50}
                y2={100}
                fill="#ED8936"
                fillOpacity={0.1}
                ifOverflow="extendDomain"
              />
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
              <div className={styles.uvWarning}>
                Very high, you should stay in house to 4pm
              </div>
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
            <select
              value={rainfallPeriod}
              onChange={(e) => setRainfallPeriod(e.target.value)}
              className={styles.periodSelect}
            >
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
              <XAxis
                dataKey="time"
                stroke="#666"
                style={{ fontSize: "11px" }}
              />
              <YAxis stroke="#666" style={{ fontSize: "11px" }} />
              <Tooltip />
              <Bar dataKey="rainfall" radius={[8, 8, 0, 0]}>
                {rainfallData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.time === "12:00" ? "#ED8936" : "#48BB78"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
