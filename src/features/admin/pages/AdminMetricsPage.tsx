import React, { useMemo, useState } from 'react';
import {
    FiActivity,
    FiClock,
    FiExternalLink,
    FiRefreshCw,
} from 'react-icons/fi';
import GrafanaEmbed from '../../../components/GrafanaEmbed';
import GRAFANA_BASE_URL from '../../../config/grafana.config';
import styles from './AdminMetricsPage.module.css';

const DASHBOARD_UID = 'envirolytics-swarm-overview';
const DASHBOARD_SLUG = 'envirolytics-swarm-overview';

type TimeRangeOption = {
    label: string;
    from: string;
    to: string;
};

const TIME_RANGES: TimeRangeOption[] = [
    { label: 'Last 1h', from: 'now-1h', to: 'now' },
    { label: 'Last 6h', from: 'now-6h', to: 'now' },
    { label: 'Last 24h', from: 'now-24h', to: 'now' },
    { label: 'Last 7d', from: 'now-7d', to: 'now' },
];

const AdminMetricsPage: React.FC = () => {
    const [selectedRangeIndex, setSelectedRangeIndex] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const selectedRange = TIME_RANGES[selectedRangeIndex] ?? TIME_RANGES[1];

    const embedProps = useMemo(
        () => ({
            dashboardUid: DASHBOARD_UID,
            dashboardSlug: DASHBOARD_SLUG,
            from: selectedRange.from,
            to: selectedRange.to,
            refresh: '30s',
        }),
        [selectedRange.from, selectedRange.to]
    );

    const openFullDashboard = () => {
        const baseUrl = GRAFANA_BASE_URL.replace(/\/$/, '');
        window.open(
            `${baseUrl}/d/${DASHBOARD_UID}/${DASHBOARD_SLUG}?orgId=1&from=${selectedRange.from}&to=${selectedRange.to}`,
            '_blank',
            'noopener,noreferrer'
        );
    };

    const refreshPanels = () => {
        setRefreshKey((currentKey) => currentKey + 1);
    };

    return (
        <div className={styles.adminMetricsPage}>
            <header className={styles.header}>
                <div>
                    <span className={styles.eyebrow}>Prometheus + Grafana</span>
                    <h1 className={styles.title}>System Metrics</h1>
                    <p className={styles.subtitle}>
                        Embedded Grafana panels backed by Prometheus telemetry
                        for service availability, traffic, latency, errors,
                        memory, and CPU usage.
                    </p>
                </div>

                <div className={styles.headerActions}>
                    <div className={styles.timeRangeControl}>
                        <FiClock aria-hidden="true" />
                        <select
                            aria-label="Select metrics time range"
                            value={selectedRangeIndex}
                            onChange={(event) =>
                                setSelectedRangeIndex(
                                    Number(event.target.value)
                                )
                            }
                        >
                            {TIME_RANGES.map((range, index) => (
                                <option key={range.label} value={index}>
                                    {range.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        className={styles.secondaryButton}
                        type="button"
                        onClick={openFullDashboard}
                    >
                        <FiExternalLink aria-hidden="true" />
                        Open Grafana
                    </button>

                    <button
                        className={styles.refreshButton}
                        type="button"
                        onClick={refreshPanels}
                    >
                        <FiRefreshCw aria-hidden="true" />
                        Refresh
                    </button>
                </div>
            </header>

            <section className={styles.infoBanner}>
                <FiActivity aria-hidden="true" />
                <div>
                    <strong>Live telemetry view</strong>
                    <p>
                        Panels refresh automatically every 30 seconds. If a
                        panel is empty or shows the Grafana home page, confirm
                        that the Grafana dashboard UID and panel IDs are
                        provisioned behind the `/grafana/` subpath.
                    </p>
                </div>
            </section>

            <div className={styles.metricsGrid} key={refreshKey}>
                <GrafanaEmbed
                    {...embedProps}
                    panelId={1}
                    title="Service Availability"
                    height={300}
                    className={`${styles.metricPanel} ${styles.fullWidth}`}
                />
                <GrafanaEmbed
                    {...embedProps}
                    panelId={2}
                    title="Request Rate"
                    height={340}
                    className={styles.metricPanel}
                />
                <GrafanaEmbed
                    {...embedProps}
                    panelId={3}
                    title="Request Latency P95"
                    height={340}
                    className={styles.metricPanel}
                />
                <GrafanaEmbed
                    {...embedProps}
                    panelId={4}
                    title="5xx Error Ratio"
                    height={340}
                    className={styles.metricPanel}
                />
                <GrafanaEmbed
                    {...embedProps}
                    panelId={5}
                    title="Process Memory"
                    height={340}
                    className={styles.metricPanel}
                />
                <GrafanaEmbed
                    {...embedProps}
                    panelId={6}
                    title="CPU Usage Rate"
                    height={340}
                    className={`${styles.metricPanel} ${styles.fullWidth}`}
                />
            </div>
        </div>
    );
};

export default AdminMetricsPage;
