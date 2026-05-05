import { format, startOfDay, subDays } from 'date-fns';
import React, { Suspense, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    ReferenceArea,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    VIETNAM_PROVINCES,
    type Province,
} from '../../config/vietnam-province';
import CustomSelect from '../../components/CustomSelect';
import { useUser } from '../../context/UserContext';
import apiClient from '../../services/apiClient';
import styles from './dashboard.module.css';
import WindCompass from './WindCompass';

interface DashboardDataRecord {
    observed_at: string;
    pm2_5?: number | string | null;
    pm10?: number | string | null;
    temp_c?: number | string | null;
    humidity_pct?: number | string | null;
    uv?: number | string | null;
    wind_speed_mps?: number | string | null;
    wind_gust_mps?: number | string | null;
    wind_dir_deg?: number | string | null;
    rainfall_mm?: number | string | null;
}

interface DashboardResponse {
    results?: DashboardDataRecord[];
}

interface DashboardQueryParams {
    observed_after: string;
    region_id?: number;
}

const normalizeDashboardResponse = (
    data: DashboardResponse | DashboardDataRecord[]
): DashboardDataRecord[] => {
    return Array.isArray(data) ? data : (data.results ?? []);
};

const DEFAULT_DASHBOARD_LOCATION = 'Ho Chi Minh City';

const findProvinceByRegionId = (regionId?: number | null): Province | null => {
    if (typeof regionId !== 'number' || !Number.isInteger(regionId)) {
        return null;
    }

    return (
        VIETNAM_PROVINCES.find((province) => province.code === regionId) ?? null
    );
};

const getDashboardLocationFromRegionId = (
    regionId?: number | null
): string | null => {
    return findProvinceByRegionId(regionId)?.name ?? null;
};

const getSelectedProvince = (locationName: string): Province | null => {
    return (
        VIETNAM_PROVINCES.find((province) => province.name === locationName) ??
        null
    );
};

// Lazy-load the map component to avoid blocking initial page render
const WeatherMap = React.lazy(() => import('./WeatherMap'));

const Dashboard: React.FC = () => {
    const { user, loading: userLoading } = useUser();
    const userRegionId = user?.region_id ?? null;
    const hasUser = Boolean(user);
    const [location, setLocation] = useState(DEFAULT_DASHBOARD_LOCATION);
    const [profileRegionResolved, setProfileRegionResolved] = useState(false);
    const [airQualityPeriod, setAirQualityPeriod] = useState('Today');
    const [tempPeriod, setTempPeriod] = useState('Today');
    const [humidityPeriod, setHumidityPeriod] = useState('Today');
    const [rainfallPeriod, setRainfallPeriod] = useState('Today');

    const [weatherData, setWeatherData] = React.useState<DashboardDataRecord[]>(
        []
    );
    const [airData, setAirData] = React.useState<DashboardDataRecord[]>([]);
    const [rainfallData, setRainfallData] = React.useState<
        DashboardDataRecord[]
    >([]);
    // No custom loading state for now

    React.useEffect(() => {
        if (userLoading && !hasUser) {
            return;
        }

        const profileLocation = getDashboardLocationFromRegionId(userRegionId);

        if (profileLocation) {
            setLocation(profileLocation);
        }

        setProfileRegionResolved(true);
    }, [hasUser, userLoading, userRegionId]);

    React.useEffect(() => {
        const fetchDashboardData = async () => {
            if (!profileRegionResolved) {
                return;
            }

            try {
                const province = getSelectedProvince(location);
                const params: DashboardQueryParams = {
                    observed_after: subDays(new Date(), 7).toISOString(),
                };

                if (province) {
                    params.region_id = province.code;
                }

                const [weatherRes, airRes, rainRes] = await Promise.all([
                    apiClient.get<DashboardResponse | DashboardDataRecord[]>(
                        '/weather/',
                        { params }
                    ),
                    apiClient.get<DashboardResponse | DashboardDataRecord[]>(
                        '/weather/air/',
                        { params }
                    ),
                    apiClient.get<DashboardResponse | DashboardDataRecord[]>(
                        '/weather/rainfall/',
                        { params }
                    ),
                ]);

                setWeatherData(normalizeDashboardResponse(weatherRes.data));
                setAirData(normalizeDashboardResponse(airRes.data));
                setRainfallData(normalizeDashboardResponse(rainRes.data));
            } catch (error) {
                console.error('Failed to fetch dashboard data:', error);
            }
        };
        fetchDashboardData();
    }, [location, profileRegionResolved]);

    const airQualityData2 = React.useMemo(() => {
        if (!airData.length) return [];

        let filteredData = airData;
        if (airQualityPeriod === 'Today') {
            const start = startOfDay(new Date());
            filteredData = airData.filter(
                (a) => new Date(a.observed_at) >= start
            );
        }

        return [...filteredData].reverse().map((a: DashboardDataRecord) => {
            const d = new Date(a.observed_at);
            return {
                date: format(d, 'dd/MM'),
                time: format(d, 'HH:mm'),
                PM25: a.pm2_5 ? Number(a.pm2_5) : 0,
                PM10: a.pm10 ? Number(a.pm10) : 0,
                label: format(d, 'dd/MM HH:mm'),
            };
        });
    }, [airData, airQualityPeriod]);

    const temperatureData = React.useMemo(() => {
        if (!weatherData.length) return [];

        let filteredData = weatherData;
        if (tempPeriod === 'Today') {
            const start = startOfDay(new Date());
            filteredData = weatherData.filter(
                (w) => new Date(w.observed_at) >= start
            );
        }

        return [...filteredData].reverse().map((w: DashboardDataRecord) => {
            const d = new Date(w.observed_at);
            return {
                date: format(d, 'dd/MM'),
                time: format(d, 'HH:mm'),
                temp: w.temp_c ? Number(w.temp_c) : 0,
                dayName: format(d, 'EEE'),
            };
        });
    }, [weatherData, tempPeriod]);

    const rainfallChartData = React.useMemo(() => {
        if (!rainfallData.length) return [];

        let filteredData = rainfallData;
        if (rainfallPeriod === 'Today') {
            const start = startOfDay(new Date());
            filteredData = rainfallData.filter(
                (r) => new Date(r.observed_at) >= start
            );
        }

        return [...filteredData].reverse().map((r: DashboardDataRecord) => {
            const d = new Date(r.observed_at);
            return {
                time: format(d, 'HH:mm'),
                rainfall: r.rainfall_mm ? Number(r.rainfall_mm) : 0,
            };
        });
    }, [rainfallData, rainfallPeriod]);

    const humidityData2 = React.useMemo(() => {
        if (!weatherData.length) return [];

        let filteredData = weatherData;
        if (humidityPeriod === 'Today') {
            const start = startOfDay(new Date());
            filteredData = weatherData.filter(
                (w) => new Date(w.observed_at) >= start
            );
        }

        return [...filteredData].reverse().map((w: DashboardDataRecord) => {
            const d = new Date(w.observed_at);
            return {
                date: format(d, 'dd/MM'),
                time: format(d, 'HH:mm'),
                humidity: w.humidity_pct ? Number(w.humidity_pct) : 0,
                dayName: format(d, 'EEE'),
            };
        });
    }, [weatherData, humidityPeriod]);

    const dataUpToNow = temperatureData;

    const averageTemp = React.useMemo(() => {
        if (dataUpToNow.length === 0) return 0;
        const sum = dataUpToNow.reduce((acc, item) => acc + item.temp, 0);
        return Math.round((sum / dataUpToNow.length) * 10) / 10;
    }, [dataUpToNow]);

    const current = weatherData[0];
    const uvIndex = current?.uv ? Number(current.uv) : 0;
    const windSpeed = current?.wind_speed_mps
        ? Number(current.wind_speed_mps)
        : 0;
    const windGust = current?.wind_gust_mps ? Number(current.wind_gust_mps) : 0;
    const windDirection =
        current?.wind_dir_deg != null ? `${current.wind_dir_deg}°` : 'N/A';
    const currentHumidity = current?.humidity_pct
        ? Number(current.humidity_pct)
        : 0;
    const totalRainfall = Number(
        rainfallChartData
            .reduce((acc, item) => acc + item.rainfall, 0)
            .toFixed(2)
    );

    let uvWarningTitle = '';
    let uvWarningDesc = '';
    if (uvIndex < 3) {
        uvWarningTitle = 'Low';
        uvWarningDesc =
            'No protection needed. You can safely stay outside using minimal sun protection.';
    } else if (uvIndex < 8) {
        uvWarningTitle = 'Moderate to High';
        uvWarningDesc =
            'Protection needed. Seek shade during late morning through mid-afternoon. When outside, generously apply broad-spectrum SPF-15 or higher sunscreen on exposed skin, and wear protective clothing, a wide-brimmed hat, and sunglasses.';
    } else {
        uvWarningTitle = 'Very High to Extreme';
        uvWarningDesc =
            'Extra protection needed. Be careful outside, especially during late morning through mid-afternoon. If your shadow is shorter than you, seek shade and wear protective clothing, a wide-brimmed hat, and sunglasses, and generously apply a minimum of SPF-15, broad-spectrum sunscreen on exposed skin.';
    }

    return (
        <div className={styles.dashboardContainer}>
            <div className={styles.dashboardHeader}>
                <h1 className={styles.dashboardTitle}>Dashboard</h1>
                <div className={styles.locationSelector}>
                    <CustomSelect
                        value={location}
                        onChange={setLocation}
                        options={VIETNAM_PROVINCES.map((province) => ({
                            value: province.name,
                            label: province.name,
                        }))}
                        ariaLabel="Dashboard location"
                    />
                </div>
            </div>

            <div className={styles.dateHeader}>
                <div className={styles.currentDateTime}>
                    <h3>Today: {format(new Date(), 'HH:mm, dd MMMM yyyy')}</h3>
                    <p>Updated at: {format(new Date(), 'HH:mm')}</p>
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

            {/* Interactive Choropleth Map */}
            <div className={styles.mapSection}>
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2>Vietnam Weather Map</h2>
                    </div>
                    <Suspense
                        fallback={
                            <div className={styles.mapLoading}>
                                Loading map…
                            </div>
                        }
                    >
                        <WeatherMap
                            currentLocation={location}
                            onLocationSelect={setLocation}
                            airQualityData={airData}
                            weatherData={weatherData}
                            rainfallData={rainfallData}
                        />
                    </Suspense>
                </div>
            </div>

            <div className={styles.dashboardGrid}>
                {/* Air Quality */}
                <div className={`${styles.card} ${styles.cardLarge}`}>
                    <div className={styles.cardHeader}>
                        <h2>Air Quality</h2>
                        <CustomSelect
                            value={airQualityPeriod}
                            onChange={setAirQualityPeriod}
                            options={[
                                { value: 'Today', label: 'Today' },
                                { value: 'Weekly (Daily)', label: 'Weekly (Daily)' },
                            ]}
                            className={styles.periodSelect}
                            ariaLabel="Air quality period"
                        />
                    </div>
                    <div className={styles.descriptionText}>
                        <span>
                            PM2.5 Good: &lt;35 | Medium: 35-75 | Bad: &gt;75
                        </span>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={airQualityData2}>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#f0f0f0"
                            />
                            <XAxis
                                dataKey="time"
                                stroke="#666"
                                style={{ fontSize: '12px' }}
                                angle={-30}
                                tick={{ fontSize: 12 }}
                                height={60}
                            />
                            <YAxis
                                stroke="#666"
                                style={{ fontSize: '12px' }}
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
                                            fill="#2D3748"
                                            opacity={0.7}
                                        />
                                    );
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
                                    value: 'Now',
                                    position: 'top',
                                    fill: '#ED8936',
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
                                    value: 'Today',
                                    position: 'insideTopLeft',
                                    fill: '#ED8936',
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
                        <CustomSelect
                            value={tempPeriod}
                            onChange={setTempPeriod}
                            options={[
                                { value: 'Today', label: 'Today' },
                                { value: 'Weekly (Daily)', label: 'Weekly (Daily)' },
                            ]}
                            className={styles.periodSelect}
                            ariaLabel="Temperature period"
                        />
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={temperatureData}>
                            <defs>
                                <linearGradient
                                    id="colorTemp"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="5%"
                                        stopColor="#4299E1"
                                        stopOpacity={0.3}
                                    />
                                    <stop
                                        offset="95%"
                                        stopColor="#4299E1"
                                        stopOpacity={0}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#f0f0f0"
                            />
                            <XAxis
                                dataKey="time"
                                stroke="#666"
                                style={{ fontSize: '12px' }}
                                angle={-30}
                                tick={{ fontSize: 12 }}
                                height={60}
                            />
                            <YAxis
                                stroke="#666"
                                style={{ fontSize: '12px' }}
                                domain={[20, 35]}
                            />
                            <Tooltip
                                labelFormatter={(label, payload) => {
                                    if (payload && payload[0]) {
                                        const data = payload[0].payload;
                                        return `${data.date} - ${label} (${data.date === '20/12' ? 'Now' : 'Past'})`;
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
                                    if (
                                        payload.date === '20/12' &&
                                        payload.time === '16:00'
                                    ) {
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
                                    position: 'insideTopRight',
                                    fill: '#ED8936',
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
                                    value: 'Now',
                                    position: 'top',
                                    fill: '#ED8936',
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
                                    value: 'Hôm nay',
                                    position: 'insideTopLeft',
                                    fill: '#ED8936',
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
                                <span className={styles.windLabel}>
                                    Wind Speed
                                </span>
                                <span className={styles.windValue}>
                                    {windSpeed} km/h
                                </span>
                            </div>
                            <div className={styles.windRow}>
                                <span className={styles.windLabel}>
                                    Wind Gust
                                </span>
                                <span className={styles.windValue}>
                                    {windGust} km/h
                                </span>
                            </div>
                            <div className={styles.windRow}>
                                <span className={styles.windLabel}>
                                    Direction
                                </span>
                                <span className={styles.windValue}>
                                    {windDirection}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Humidity */}
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2>Humidity</h2>
                        <CustomSelect
                            value={humidityPeriod}
                            onChange={setHumidityPeriod}
                            options={[
                                { value: 'Today', label: 'Today' },
                                { value: 'Weekly', label: 'Weekly' },
                            ]}
                            className={styles.periodSelect}
                            ariaLabel="Humidity period"
                        />
                    </div>
                    <div className={styles.currentValue}>
                        <span className={styles.currentLabel}>
                            Current Humidity
                        </span>
                        <span className={styles.currentNumber}>
                            {currentHumidity}%
                        </span>
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <AreaChart data={humidityData2}>
                            <defs>
                                <linearGradient
                                    id="colorHumidity"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="5%"
                                        stopColor="#48BB78"
                                        stopOpacity={0.4}
                                    />
                                    <stop
                                        offset="95%"
                                        stopColor="#48BB78"
                                        stopOpacity={0.05}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#f0f0f0"
                            />
                            <XAxis
                                dataKey="time"
                                tickFormatter={(value) => value}
                                stroke="#666"
                                style={{ fontSize: '11px' }}
                            />
                            <YAxis
                                stroke="#666"
                                style={{ fontSize: '11px' }}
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
                                    if (
                                        payload.date === '20/12' &&
                                        payload.time === '12:00'
                                    ) {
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
                                    value: 'Hôm nay (20/12)',
                                    position: 'top',
                                    fill: '#ED8936',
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
                            <div className={styles.uvCurrent}>
                                Current UV Index: {uvIndex} ({uvWarningTitle})
                            </div>
                            <div className={styles.uvWarning}>
                                {uvWarningDesc}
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
                        <CustomSelect
                            value={rainfallPeriod}
                            onChange={setRainfallPeriod}
                            options={[
                                { value: 'Today', label: 'Today' },
                                { value: 'Weekly', label: 'Weekly' },
                            ]}
                            className={styles.periodSelect}
                            ariaLabel="Rainfall period"
                        />
                    </div>
                    <div className={styles.currentValue}>
                        <span className={styles.currentLabel}>
                            Total Rainfall
                        </span>
                        <span className={styles.currentNumber}>
                            {totalRainfall}mm
                        </span>
                    </div>
                    <ResponsiveContainer width="100%" height={180}>
                        <BarChart data={rainfallChartData}>
                            <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="#f0f0f0"
                            />
                            <XAxis
                                dataKey="time"
                                stroke="#666"
                                style={{ fontSize: '11px' }}
                            />
                            <YAxis stroke="#666" style={{ fontSize: '11px' }} />
                            <Tooltip />
                            <Bar dataKey="rainfall" radius={[8, 8, 0, 0]}>
                                {rainfallChartData.map((entry, index) => (
                                    <Cell
                                        key={`cell-${index}`}
                                        fill={
                                            entry.time === '12:00'
                                                ? '#ED8936'
                                                : '#48BB78'
                                        }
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
