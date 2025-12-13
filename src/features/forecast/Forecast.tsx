import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import "./Forecast.css"
import { VIETNAM_PROVINCES } from '../../config/vietnam-province';
import { useState } from 'react';

const rainfallData = [
  { time: '0:00', value: 2 },
  { time: '3:00', value: 5 },
  { time: '6:00', value: 12 },
  { time: '9:00', value: 15 },
  { time: '12:00', value: 13 },
  { time: '15:00', value: 8 },
  { time: '18:00', value: 6 },
];

const weeklyForecast = [
  { day: 'Tue', chance: 80, weather: 'cloudy-rain' },
  { day: 'Tue', chance: 80, weather: 'cloudy-rain' },
  { day: 'Tue', chance: 80, weather: 'thunder' },
  { day: 'Tue', chance: 80, weather: 'cloudy-rain' },
  { day: 'Tue', chance: 80, weather: 'cloudy-rain' },
  { day: 'Tue', chance: 80, weather: 'cloudy-rain' },
];

const weeklyTemperature = [
  { day: 'Mon', high: 32, low: 25 },
  { day: 'Tue', high: 31, low: 24 },
  { day: 'Wed', high: 30, low: 23 },
  { day: 'Thu', high: 29, low: 24 },
  { day: 'Fri', high: 31, low: 25 },
  { day: 'Sat', high: 32, low: 24 },
  { day: 'Sun', high: 33, low: 25 },
];

const nearbyCities = [
  { name: 'Đà Lạt', chance: 5, weather: 'sunny' },
  { name: 'Đà Lạt', chance: 5, weather: 'thunder' },
  { name: 'Đà Lạt', chance: 5, weather: 'rain' },
  { name: 'Đà Lạt', chance: 5, weather: 'rain' },
];

const SunIcon = () => (
  <svg viewBox="0 0 100 100" className="weather-icon-large">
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
  <svg viewBox="0 0 60 50" className={small ? 'weather-icon-small' : 'weather-icon'}>
    <ellipse cx="35" cy="20" rx="15" ry="12" fill="#E0E0E0" />
    <ellipse cx="25" cy="22" rx="12" ry="10" fill="#BDBDBD" />
    <ellipse cx="42" cy="24" rx="10" ry="8" fill="#BDBDBD" />
    {[15, 25, 35, 45].map((x, i) => (
      <ellipse key={i} cx={x} cy={38 + (i % 2) * 4} rx="2" ry="4" fill="#64B5F6" />
    ))}
  </svg>
);

const ThunderIcon = ({ small }: { small?: boolean }) => (
  <svg viewBox="0 0 60 50" className={small ? 'weather-icon-small' : 'weather-icon'}>
    <ellipse cx="35" cy="18" rx="15" ry="12" fill="#78909C" />
    <ellipse cx="25" cy="20" rx="12" ry="10" fill="#546E7A" />
    <ellipse cx="42" cy="22" rx="10" ry="8" fill="#546E7A" />
    <polygon points="30,25 25,38 32,36 28,50 38,32 31,34" fill="#FFD54F" />
    <polygon points="38,28 35,38 40,37 37,48 44,35 39,36" fill="#FFCA28" />
  </svg>
);

const RainIcon = ({ small }: { small?: boolean }) => (
  <svg viewBox="0 0 60 50" className={small ? 'weather-icon-small' : 'weather-icon'}>
    <ellipse cx="35" cy="18" rx="15" ry="12" fill="#90A4AE" />
    <ellipse cx="25" cy="20" rx="12" ry="10" fill="#78909C" />
    <ellipse cx="42" cy="22" rx="10" ry="8" fill="#78909C" />
    {[15, 22, 30, 38, 45].map((x, i) => (
      <ellipse key={i} cx={x} cy={35 + (i % 2) * 5} rx="3" ry="5" fill="#42A5F5" />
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
    case 'sunny':
      return <SunIcon />;
    case 'cloudy-rain':
      return <CloudyRainIcon small={small} />;
    case 'thunder':
      return <ThunderIcon small={small} />;
    case 'rain':
      return <RainIcon small={small} />;
    default:
      return <SunIcon />;
  }
};

const CityWeatherIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'sunny':
      return <SunnyCityIcon />;
    case 'thunder':
      return <ThunderIcon />;
    case 'rain':
      return <RainIcon />;
    default:
      return <SunnyCityIcon />;
  }
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rainfall-tooltip">
        {payload[0].value}mm
      </div>
    );
  }
  return null;
};

const Forecast = () => {
  // Use state to manage selected province. Defaulting to '79' for Ho Chi Minh City.
  const [selectedProvince, setSelectedProvince] = useState('79');

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedProvince(e.target.value);
  };

  return (
    <div className="weather-container">
      {/* Header Tabs */}
      <div className="header-tabs">
        <span className="tab-title">Forecast</span>
        <span className="tab">Environmental Quality</span>
        <span className="tab active">Weather Forecast</span>
        <span className="tab">Hazard Forecast</span>
      </div>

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

      {/* Weekly Forecast */}
      <div className="forecast-cards">
        {/* Today's Card */}
        <div className="today-card">
          <div className="today-header">
            <span>Monday</span>
            <span>1/12</span>
          </div>
          <div className="today-content">
            <span className="today-percentage">5%</span>
            <div className="today-icon">
              <SunIcon />
            </div>
          </div>
        </div>

        {/* Other Days */}
        {weeklyForecast.map((day, index) => (
          <div key={index} className="day-card">
            <span className="day-name">{day.day}</span>
            <WeatherIcon type={day.weather} small />
            <span className="day-percentage">{day.chance}%</span>
          </div>
        ))}
      </div>
      <div className="temperature-section">
        <h2 className="temperature-title">Temperature Forecast</h2>
        <div className="temperature-cards">
          {/* Today Temperature Card */}
          <div className="today-temp-card">
            <div className="today-temp-header">
              <span>Hôm nay</span>
              <span>Mon 13/12</span>
            </div>
            <div className="today-temp-main">
              <div>
                <div className="today-current-temp">32°</div>
                <div className="today-low-temp">Thấp nhất 25°</div>
              </div>
              <div className="today-temp-icon">
                <SunIcon />
              </div>
            </div>
          </div>

          {/* Next 6 days temperature */}
          {weeklyTemperature.slice(1).map((item, idx) => (
            <div key={idx} className="day-temp-card">
              <div className="day-temp-name">{item.day}</div>
              <div className="day-temp-values">
                {item.high}° <span className="day-temp-low">/ {item.low}°</span>
              </div>
              <div className="day-temp-icon">
                <SunIcon />
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Bottom Section */}
      <div className="bottom-section">
        {/* Rainfall Chart */}
        <div className="rainfall-section">
          <h3 className="rainfall-title">Rainfall</h3>
          <div className="rainfall-chart">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={rainfallData} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#666' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#666' }} domain={[0, 20]} />
                <Tooltip content={<CustomTooltip />} cursor={false} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={20}>
                  {rainfallData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.value === Math.max(...rainfallData.map(d => d.value)) ? '#1B5E20' : '#A5D6A7'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Nearby Cities */}
        <div className="nearby-section">
          <h3 className="nearby-title">Nearby Cities</h3>
          <div className="nearby-grid">
            {nearbyCities.map((city, index) => (
              <div key={index} className="city-card">
                <span className="city-name">{city.name}</span>
                <div className="city-content">
                  <span className="city-percentage">{city.chance}%</span>
                  <CityWeatherIcon type={city.weather} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Forecast;