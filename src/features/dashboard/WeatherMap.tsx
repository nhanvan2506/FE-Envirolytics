import type { Feature, FeatureCollection, MultiPolygon } from 'geojson';
import type {
    LatLngBoundsExpression,
    Layer,
    LeafletMouseEvent,
    PathOptions,
} from 'leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GeoJSON, MapContainer, TileLayer, useMap } from 'react-leaflet';
import geoJsonUrl from '../../assets/geo/vietnam-provinces.geojson';
import { VIETNAM_PROVINCES } from '../../config/vietnam-province';
import styles from './WeatherMap.module.css';

// ── Types ─────────────────────────────────────────────
interface WeatherRecord {
    pm2_5?: number | string | null;
    temp_c?: number | string | null;
    humidity_pct?: number | string | null;
}

interface RainfallRecord {
    rainfall_mm?: number | string | null;
}

type MetricKey = 'air_quality' | 'temperature' | 'humidity' | 'rainfall';

interface WeatherMapProps {
    currentLocation: string;
    onLocationSelect: (name: string) => void;
    airQualityData: WeatherRecord[];
    weatherData: WeatherRecord[];
    rainfallData: RainfallRecord[];
}

interface ProvinceProperties {
    code: number;
    name: string;
}

type ProvincePolygonCoordinates = MultiPolygon['coordinates'][number];

type GeoJsonFeatureLayer = Layer & {
    feature?: Feature;
};

type TooltipFeatureLayer = GeoJsonFeatureLayer & {
    setTooltipContent?: (content: string) => void;
};

// ── Vietnam Bounds ────────────────────────────────────
const VIETNAM_BOUNDS: LatLngBoundsExpression = [
    [7.0, 100.0], // Southwest
    [24.5, 115.5], // Northeast
];

// ── Metric Definitions ────────────────────────────────
const METRIC_OPTIONS: { key: MetricKey; label: string }[] = [
    { key: 'air_quality', label: 'Air Quality (PM2.5)' },
    { key: 'temperature', label: 'Temperature' },
    { key: 'humidity', label: 'Humidity' },
    { key: 'rainfall', label: 'Rainfall' },
];

// ── Color Scales ──────────────────────────────────────
function getColorAirQuality(v: number | null): string {
    if (v === null) return '#CBD5E0';
    if (v <= 12) return '#38A169';
    if (v <= 35) return '#68D391';
    if (v <= 55) return '#ECC94B';
    if (v <= 75) return '#ED8936';
    if (v <= 150) return '#E53E3E';
    return '#9B2C2C';
}

function getColorTemperature(v: number | null): string {
    if (v === null) return '#CBD5E0';
    if (v <= 15) return '#2B6CB0'; // cold — dark blue
    if (v <= 20) return '#4299E1'; // cool — blue
    if (v <= 25) return '#48BB78'; // mild — green
    if (v <= 30) return '#ECC94B'; // warm — yellow
    if (v <= 35) return '#ED8936'; // hot — orange
    return '#E53E3E'; // very hot — red
}

function getColorHumidity(v: number | null): string {
    if (v === null) return '#CBD5E0';
    if (v <= 30) return '#C4A35A'; // very dry — brown
    if (v <= 50) return '#D4A843'; // dry — tan
    if (v <= 65) return '#68D391'; // moderate — green
    if (v <= 80) return '#4299E1'; // humid — blue
    return '#2B6CB0'; // very humid — dark blue
}

function getColorRainfall(v: number | null): string {
    if (v === null) return '#CBD5E0';
    if (v <= 0) return '#E2E8F0'; // none — very light
    if (v <= 2) return '#BEE3F8'; // light — light cyan
    if (v <= 10) return '#63B3ED'; // moderate — sky blue
    if (v <= 30) return '#3182CE'; // heavy — blue
    return '#1A365D'; // very heavy — dark blue
}

const COLOR_FN: Record<MetricKey, (v: number | null) => string> = {
    air_quality: getColorAirQuality,
    temperature: getColorTemperature,
    humidity: getColorHumidity,
    rainfall: getColorRainfall,
};

// ── Legend Items per Metric ───────────────────────────
const LEGEND_ITEMS: Record<MetricKey, { color: string; label: string }[]> = {
    air_quality: [
        { color: '#38A169', label: 'Good (0–12)' },
        { color: '#68D391', label: 'Moderate (12–35)' },
        { color: '#ECC94B', label: 'USG (35–55)' },
        { color: '#ED8936', label: 'Unhealthy-S (55–75)' },
        { color: '#E53E3E', label: 'Unhealthy (75–150)' },
        { color: '#9B2C2C', label: 'Hazardous (>150)' },
        { color: '#CBD5E0', label: 'No data' },
    ],
    temperature: [
        { color: '#2B6CB0', label: 'Cold (≤15°C)' },
        { color: '#4299E1', label: 'Cool (15–20°C)' },
        { color: '#48BB78', label: 'Mild (20–25°C)' },
        { color: '#ECC94B', label: 'Warm (25–30°C)' },
        { color: '#ED8936', label: 'Hot (30–35°C)' },
        { color: '#E53E3E', label: 'Very Hot (>35°C)' },
        { color: '#CBD5E0', label: 'No data' },
    ],
    humidity: [
        { color: '#C4A35A', label: 'Very Dry (≤30%)' },
        { color: '#D4A843', label: 'Dry (30–50%)' },
        { color: '#68D391', label: 'Moderate (50–65%)' },
        { color: '#4299E1', label: 'Humid (65–80%)' },
        { color: '#2B6CB0', label: 'Very Humid (>80%)' },
        { color: '#CBD5E0', label: 'No data' },
    ],
    rainfall: [
        { color: '#E2E8F0', label: 'None (0 mm)' },
        { color: '#BEE3F8', label: 'Light (0–2 mm)' },
        { color: '#63B3ED', label: 'Moderate (2–10 mm)' },
        { color: '#3182CE', label: 'Heavy (10–30 mm)' },
        { color: '#1A365D', label: 'Very Heavy (>30 mm)' },
        { color: '#CBD5E0', label: 'No data' },
    ],
};

const LEGEND_TITLES: Record<MetricKey, string> = {
    air_quality: 'PM2.5 (μg/m³)',
    temperature: 'Temperature (°C)',
    humidity: 'Humidity (%)',
    rainfall: 'Rainfall (mm)',
};

const TOOLTIP_UNITS: Record<MetricKey, string> = {
    air_quality: 'μg/m³',
    temperature: '°C',
    humidity: '%',
    rainfall: 'mm',
};

const getProvinceDisplayName = (properties?: ProvinceProperties): string => {
    if (!properties) return '';
    return (
        VIETNAM_PROVINCES.find((province) => province.code === properties.code)
            ?.name ?? properties.name
    );
};

// ── MapUpdater Component ──────────────────────────────
function MapUpdater({
    currentLocation,
    geoData,
    geoJsonRef,
    activeMetric,
    getStyle,
}: {
    currentLocation: string;
    geoData: FeatureCollection | null;
    geoJsonRef: React.RefObject<L.GeoJSON | null>;
    activeMetric: MetricKey;
    getStyle: (feature?: Feature) => L.PathOptions;
}) {
    const map = useMap();

    useEffect(() => {
        if (!geoData || !currentLocation) return;

        // 1. Zoom to selected province
        const feature = geoData.features.find((f) => {
            return (
                getProvinceDisplayName(f.properties as ProvinceProperties) ===
                currentLocation
            );
        });

        if (feature) {
            let bounds = L.geoJSON(feature).getBounds();

            // Fix for provinces with distant islands (like Khanh Hoa) causing extreme zoom-out:
            // We isolate the largest mainland polygon by point count and zoom to its bounds instead.
            if (feature.geometry && feature.geometry.type === 'MultiPolygon') {
                let maxPoints = 0;
                let largestPoly: ProvincePolygonCoordinates | null = null;

                for (const polygon of feature.geometry.coordinates) {
                    const pointsNumber = polygon[0]?.length || 0;
                    if (pointsNumber > maxPoints) {
                        maxPoints = pointsNumber;
                        largestPoly = polygon;
                    }
                }

                if (largestPoly && largestPoly[0]) {
                    const latLngs = largestPoly[0].map(
                        (coord) => [coord[1], coord[0]] as [number, number]
                    );
                    bounds = L.polygon(latLngs).getBounds();
                }
            }

            if (bounds.isValid()) {
                map.fitBounds(bounds, { padding: [20, 20], maxZoom: 8 });
            }
        } else {
            map.setView([16.0, 106.0], 6);
        }
    }, [currentLocation, geoData, map]);

    useEffect(() => {
        if (!geoJsonRef.current) return;

        // Update styles for all layers
        geoJsonRef.current.setStyle(getStyle as L.StyleFunction);

        if (!currentLocation) return;

        // 2. Bring selected province to front immediately
        geoJsonRef.current.eachLayer((layer: L.Layer) => {
            const feature = (layer as GeoJsonFeatureLayer).feature;
            if (
                getProvinceDisplayName(
                    feature?.properties as ProvinceProperties | undefined
                ) === currentLocation &&
                layer instanceof L.Path
            ) {
                layer.bringToFront();
            }
        });
    }, [currentLocation, activeMetric, geoJsonRef, getStyle]);

    return null;
}

// ── Component ─────────────────────────────────────────
const WeatherMap: React.FC<WeatherMapProps> = ({
    currentLocation,
    onLocationSelect,
    airQualityData,
    weatherData,
    rainfallData,
}) => {
    const [geoData, setGeoData] = useState<FeatureCollection | null>(null);
    const [activeMetric, setActiveMetric] = useState<MetricKey>('air_quality');
    const geoJsonRef = useRef<import('leaflet').GeoJSON | null>(null);

    const currentLocationRef = useRef(currentLocation);
    useEffect(() => {
        currentLocationRef.current = currentLocation;
    }, [currentLocation]);

    // Load the GeoJSON lazily via fetch (Vite gives us a URL for the asset)
    useEffect(() => {
        fetch(geoJsonUrl)
            .then((res) => res.json())
            .then((data) => setGeoData(data as FeatureCollection))
            .catch((err) =>
                console.error('Failed to load Vietnam GeoJSON:', err)
            );
    }, []);

    // Build a lookup: province code → metric value for the selected province
    const valueByCode = React.useMemo<Record<number, number>>(() => {
        const map: Record<number, number> = {};
        const selectedProv = VIETNAM_PROVINCES.find(
            (p) => p.name === currentLocation
        );
        if (!selectedProv) return map;

        if (activeMetric === 'air_quality') {
            if (airQualityData.length > 0) {
                const latest = airQualityData[0];
                if (latest?.pm2_5 != null) {
                    map[selectedProv.code] = Number(latest.pm2_5);
                }
            }
        } else if (activeMetric === 'temperature') {
            if (weatherData.length > 0) {
                const latest = weatherData[0];
                if (latest?.temp_c != null) {
                    map[selectedProv.code] = Number(latest.temp_c);
                }
            }
        } else if (activeMetric === 'humidity') {
            if (weatherData.length > 0) {
                const latest = weatherData[0];
                if (latest?.humidity_pct != null) {
                    map[selectedProv.code] = Number(latest.humidity_pct);
                }
            }
        } else if (activeMetric === 'rainfall') {
            if (rainfallData.length > 0) {
                const latest = rainfallData[0];
                if (latest?.rainfall_mm != null) {
                    map[selectedProv.code] = Number(latest.rainfall_mm);
                }
            }
        }
        return map;
    }, [
        airQualityData,
        weatherData,
        rainfallData,
        currentLocation,
        activeMetric,
    ]);

    const getColorForMetric = COLOR_FN[activeMetric];

    // Style each province polygon
    const getStyle = useCallback(
        (feature?: Feature): PathOptions => {
            const props = feature?.properties as ProvinceProperties | undefined;
            const code = props?.code ?? 0;
            const name = getProvinceDisplayName(props);
            const isSelected = name === currentLocation;
            const value = valueByCode[code] ?? null;

            return {
                fillColor: getColorForMetric(value),
                fillOpacity: isSelected ? 0.85 : 0.55,
                color: isSelected ? '#1B7B4F' : '#fff',
                weight: isSelected ? 3 : 1.5,
                opacity: 1,
            };
        },
        [currentLocation, valueByCode, getColorForMetric]
    );

    const getStyleRef = useRef(getStyle);
    useEffect(() => {
        getStyleRef.current = getStyle;
    }, [getStyle]);

    // Update tooltips when data changes
    useEffect(() => {
        if (!geoJsonRef.current) return;
        geoJsonRef.current.eachLayer((layer: L.Layer) => {
            const tooltipLayer = layer as TooltipFeatureLayer;
            const feature = tooltipLayer.feature;
            const props = feature?.properties as ProvinceProperties | undefined;
            const code = props?.code ?? 0;
            const provinceName = getProvinceDisplayName(props);
            const value = valueByCode[code];
            const unit = TOOLTIP_UNITS[activeMetric];
            const metricLabel =
                METRIC_OPTIONS.find((m) => m.key === activeMetric)?.label ?? '';
            const tooltipContent =
                value != null
                    ? `<strong>${provinceName}</strong><br/>${metricLabel}: ${value} ${unit}`
                    : `<strong>${provinceName}</strong>`;

            if (tooltipLayer.setTooltipContent) {
                tooltipLayer.setTooltipContent(tooltipContent);
            }
        });
    }, [valueByCode, activeMetric]);

    // Interactions per feature
    const onEachFeature = useCallback(
        (feature: Feature, layer: Layer) => {
            const props = feature.properties as ProvinceProperties;
            const code = props.code;
            const provinceName = getProvinceDisplayName(props);
            const value = valueByCode[code];
            const unit = TOOLTIP_UNITS[activeMetric];
            const metricLabel =
                METRIC_OPTIONS.find((m) => m.key === activeMetric)?.label ?? '';
            const tooltipContent =
                value != null
                    ? `<strong>${provinceName}</strong><br/>${metricLabel}: ${value} ${unit}`
                    : `<strong>${provinceName}</strong>`;

            layer.bindTooltip(tooltipContent, {
                sticky: true,
                className: 'leaflet-tooltip-custom',
            });

            layer.on({
                mouseover: (e: LeafletMouseEvent) => {
                    const target = e.target;
                    target.setStyle({
                        weight: 3,
                        color: '#1B7B4F',
                        fillOpacity: 0.8,
                    });
                    if (
                        'bringToFront' in target &&
                        typeof target.bringToFront === 'function'
                    ) {
                        target.bringToFront();
                    }
                },
                mouseout: (e: LeafletMouseEvent) => {
                    const target = e.target;
                    target.setStyle(getStyleRef.current(target.feature));

                    if (geoJsonRef.current) {
                        geoJsonRef.current.eachLayer((layer: L.Layer) => {
                            const feature = (layer as GeoJsonFeatureLayer)
                                .feature;
                            if (
                                getProvinceDisplayName(
                                    feature?.properties as
                                        | ProvinceProperties
                                        | undefined
                                ) === currentLocationRef.current &&
                                layer instanceof L.Path
                            ) {
                                layer.bringToFront();
                            }
                        });
                    }
                },
                click: () => {
                    if (provinceName) {
                        onLocationSelect(provinceName);
                    }
                },
            });
        },
        [onLocationSelect, valueByCode, activeMetric]
    );

    if (!geoData) {
        return <div className={styles.mapLoading}>Loading map…</div>;
    }

    const legendItems = LEGEND_ITEMS[activeMetric];
    const legendTitle = LEGEND_TITLES[activeMetric];

    return (
        <div className={styles.mapWrapper}>
            {/* Floating Metric Selector */}
            <div className={styles.metricSelector}>
                <select
                    value={activeMetric}
                    onChange={(e) =>
                        setActiveMetric(e.target.value as MetricKey)
                    }
                    className={styles.metricSelect}
                >
                    {METRIC_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                            {opt.label}
                        </option>
                    ))}
                </select>
            </div>

            <MapContainer
                center={[16.0, 106.0]}
                zoom={6}
                minZoom={5}
                maxBounds={VIETNAM_BOUNDS}
                maxBoundsViscosity={1.0}
                scrollWheelZoom={true}
                zoomControl={true}
                style={{ width: '100%', height: '100%' }}
                attributionControl={false}
            >
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png"
                    subdomains="abcd"
                    maxZoom={19}
                />
                <GeoJSON
                    key="vietnam-geojson"
                    ref={geoJsonRef}
                    data={geoData}
                    style={getStyle}
                    onEachFeature={onEachFeature}
                />
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png"
                    subdomains="abcd"
                    maxZoom={19}
                />
                <MapUpdater
                    currentLocation={currentLocation}
                    geoData={geoData}
                    geoJsonRef={geoJsonRef}
                    activeMetric={activeMetric}
                    getStyle={getStyle}
                />
            </MapContainer>

            {/* Floating Legend */}
            <div className={styles.legend}>
                <div className={styles.legendTitle}>{legendTitle}</div>
                <div className={styles.legendItems}>
                    {legendItems.map((item) => (
                        <div key={item.label} className={styles.legendItem}>
                            <span
                                className={styles.legendColor}
                                style={{ background: item.color }}
                            />
                            {item.label}
                        </div>
                    ))}
                </div>
            </div>

            {Object.keys(valueByCode).length === 0 && (
                <div className={styles.noDataBadge}>
                    Select a province to view data
                </div>
            )}
        </div>
    );
};

export default WeatherMap;
