import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FiActivity,
    FiAlertCircle,
    FiDatabase,
    FiRefreshCw,
    FiServer,
    FiShield,
} from 'react-icons/fi';
import { fetchAdminServiceManagement } from '../../../services/adminDashboardService';
import type {
    AdminDashboardServiceManagementEntry,
    AdminDashboardServiceManagementResponse,
} from '../../../types/adminDashboard';
import ServicesDataGrid from '../components/ServicesDataGrid';
import styles from './AdminDashboard.module.css';
import {
    buildDependencyWarning,
    formatDateTime,
    formatLatency,
    formatNumber,
    getServiceSortWeight,
    getStatusLabel,
    getStatusTone,
    type AdminStatusTone,
} from './adminDashboardPageUtils';

const AdminServicesControlPage: React.FC = () => {
    const [summary, setSummary] =
        useState<AdminDashboardServiceManagementResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastRequestedAt, setLastRequestedAt] = useState<string | null>(null);

    const loadPage = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetchAdminServiceManagement();
            setSummary(response);
        } catch (loadError) {
            console.error(
                'Failed to load service management summary:',
                loadError
            );
            setSummary(null);
            setError(
                'Unable to load service management data right now. Please try again.'
            );
        } finally {
            setLastRequestedAt(new Date().toISOString());
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadPage();
    }, [loadPage]);

    const orderedServices = useMemo(() => {
        if (!summary) {
            return [] as AdminDashboardServiceManagementEntry[];
        }

        return [...summary.services].sort((left, right) => {
            return (
                getServiceSortWeight(left.service_name) -
                getServiceSortWeight(right.service_name)
            );
        });
    }, [summary]);

    const warningMessages = useMemo(() => {
        if (!summary) {
            return [] as string[];
        }

        const issueMessages = [
            ...summary.issues.errors.map((issue) => issue.message),
            ...summary.issues.warnings.map((issue) => issue.message),
        ];

        const dependencyWarning = buildDependencyWarning(
            'Unavailable dependencies',
            summary.unavailable_dependencies
        );

        return Array.from(
            new Set([
                ...(dependencyWarning ? [dependencyWarning] : []),
                ...(summary.partial_data
                    ? ['Service management data is marked as partial data.']
                    : []),
                ...issueMessages,
            ])
        );
    }, [summary]);

    const statCards = useMemo(() => {
        if (!summary) {
            return [] as Array<{
                title: string;
                value: string;
                helper: string;
                icon: React.ComponentType;
                tone: AdminStatusTone;
            }>;
        }

        const latencyValues = orderedServices
            .map((service) => service.latency_ms)
            .filter(
                (value): value is number =>
                    typeof value === 'number' && Number.isFinite(value)
            );
        const averageLatency =
            latencyValues.length > 0
                ? latencyValues.reduce((sum, value) => sum + value, 0) /
                  latencyValues.length
                : null;

        const errorRateValues = orderedServices
            .map((service) => service.error_rate.error_rate)
            .filter(
                (value): value is number =>
                    typeof value === 'number' && Number.isFinite(value)
            );
        const averageErrorRate =
            errorRateValues.length > 0
                ? errorRateValues.reduce((sum, value) => sum + value, 0) /
                  errorRateValues.length
                : null;

        return [
            {
                title: 'Overall health',
                value: getStatusLabel(summary.overview.status),
                helper: `${formatNumber(summary.overview.available_service_count)}/${formatNumber(summary.overview.service_count)} services reachable`,
                icon: FiShield,
                tone: getStatusTone(summary.overview.status),
            },
            {
                title: 'Total services',
                value: formatNumber(summary.overview.service_count),
                helper: `${formatNumber(summary.overview.degraded_service_count)} degraded • ${formatNumber(summary.overview.unavailable_service_count)} unavailable`,
                icon: FiServer,
                tone: 'healthy',
            },
            {
                title: 'Avg response time',
                value: formatLatency(averageLatency),
                helper:
                    latencyValues.length > 0
                        ? 'Average upstream monitoring latency across reachable services'
                        : 'Response-time telemetry is unavailable',
                icon: FiActivity,
                tone:
                    averageLatency === null
                        ? 'unknown'
                        : averageLatency > 1000
                          ? 'unhealthy'
                          : averageLatency > 300
                            ? 'degraded'
                            : 'healthy',
            },
            {
                title: 'System error rate',
                value:
                    averageErrorRate === null
                        ? 'Planned'
                        : `${(averageErrorRate * 100).toFixed(2)}%`,
                helper:
                    averageErrorRate === null
                        ? 'Error-rate telemetry is reserved for a later telemetry integration'
                        : `Average across ${formatNumber(errorRateValues.length)} services with error telemetry`,
                icon: FiAlertCircle,
                tone:
                    averageErrorRate === null
                        ? 'unknown'
                        : averageErrorRate > 0.05
                          ? 'unhealthy'
                          : averageErrorRate > 0.01
                            ? 'degraded'
                            : 'healthy',
            },
        ];
    }, [orderedServices, summary]);

    return (
        <div className={styles.adminDashboard}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Services Control</h1>
                    <p className={styles.subtitle}>
                        Infrastructure health dashboard for managed backend
                        services, focused on uptime, dependency status, response
                        time, and planned control-plane actions.
                    </p>
                </div>

                <div className={styles.headerActions}>
                    <div className={styles.timestampCard}>
                        <span className={styles.timestampLabel}>Generated</span>
                        <strong className={styles.timestampValue}>
                            {formatDateTime(summary?.generated_at)}
                        </strong>
                        <span className={styles.timestampMeta}>
                            Last requested: {formatDateTime(lastRequestedAt)}
                        </span>
                    </div>

                    <button
                        type="button"
                        className={styles.refreshButton}
                        onClick={() => {
                            void loadPage();
                        }}
                        disabled={loading}
                    >
                        <FiRefreshCw
                            className={loading ? styles.spinningIcon : ''}
                        />
                        <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
                    </button>
                </div>
            </div>

            {error ? (
                <div className={styles.errorBanner}>
                    <div>
                        <strong>Service management load failed.</strong>
                        <p>{error}</p>
                    </div>
                    <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => {
                            void loadPage();
                        }}
                    >
                        Retry
                    </button>
                </div>
            ) : null}

            {warningMessages.length > 0 ? (
                <div className={styles.warningList}>
                    {warningMessages.map((warningMessage) => (
                        <div
                            key={warningMessage}
                            className={styles.warningItem}
                        >
                            <FiAlertCircle />
                            <span>{warningMessage}</span>
                        </div>
                    ))}
                </div>
            ) : null}

            {summary ? (
                <div className={styles.statsGrid}>
                    {statCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <article
                                key={card.title}
                                className={styles.statCard}
                            >
                                <div className={styles.statHeader}>
                                    <span className={styles.statTitle}>
                                        {card.title}
                                    </span>
                                    <div
                                        className={`${styles.statIcon} ${styles[`tone-${card.tone}`]}`}
                                    >
                                        <Icon />
                                    </div>
                                </div>
                                <strong className={styles.statValue}>
                                    {card.value}
                                </strong>
                                <span className={styles.statHelper}>
                                    {card.helper}
                                </span>
                            </article>
                        );
                    })}
                </div>
            ) : null}

            {loading && !summary ? (
                <section className={styles.stateCard}>
                    <div className={styles.loadingBlock}>
                        <FiRefreshCw className={styles.spinningIcon} />
                        <span>Loading service management data...</span>
                    </div>
                </section>
            ) : null}

            {!loading && !summary && !error ? (
                <section className={styles.stateCard}>
                    <div className={styles.emptyBlock}>
                        <FiDatabase />
                        <span>
                            No service management data is available yet.
                        </span>
                    </div>
                </section>
            ) : null}

            {summary ? (
                <section className={styles.cardSection}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h2 className={styles.cardTitle}>
                                Managed services
                            </h2>
                            <p className={styles.cardDescription}>
                                Service inventory optimized for operational
                                triage, highlighting uptime, latency,
                                dependencies, error-rate placeholders, and
                                planned actions.
                            </p>
                        </div>
                        <div className={styles.inlineMeta}>
                            <FiServer />
                            <span>
                                {formatNumber(summary.overview.service_count)}{' '}
                                services
                            </span>
                        </div>
                    </div>

                    <div className={styles.metricGridCompact}>
                        <div className={styles.metricCard}>
                            <span>Reachable</span>
                            <strong>
                                {formatNumber(
                                    summary.overview.available_service_count
                                )}
                            </strong>
                        </div>
                        <div className={styles.metricCard}>
                            <span>Degraded</span>
                            <strong>
                                {formatNumber(
                                    summary.overview.degraded_service_count
                                )}
                            </strong>
                        </div>
                        <div className={styles.metricCard}>
                            <span>Unavailable</span>
                            <strong>
                                {formatNumber(
                                    summary.overview.unavailable_service_count
                                )}
                            </strong>
                        </div>
                        <div className={styles.metricCard}>
                            <span>Actions</span>
                            <strong>Planned</strong>
                        </div>
                    </div>

                    <ServicesDataGrid services={orderedServices} />
                </section>
            ) : null}
        </div>
    );
};

export default AdminServicesControlPage;
