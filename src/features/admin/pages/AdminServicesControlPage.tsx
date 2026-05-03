import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FiActivity,
    FiAlertCircle,
    FiDatabase,
    FiRefreshCw,
    FiServer,
    FiShield,
} from 'react-icons/fi';
import {
    fetchAdminServiceManagement,
    updateAdminServiceRateLimit,
    updateAdminServiceStatus,
} from '../../../services/adminDashboardService';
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
    const [updatingServiceName, setUpdatingServiceName] = useState<
        string | null
    >(null);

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

    const handleToggleServiceStatus = useCallback(
        async (service: AdminDashboardServiceManagementEntry) => {
            const nextEnabled = !service.admin_control.is_enabled;
            setUpdatingServiceName(service.service_name);
            setError(null);

            try {
                await updateAdminServiceStatus(
                    service.service_name,
                    nextEnabled
                );
                await loadPage();
            } catch (updateError) {
                console.error('Failed to update service status:', updateError);
                setError('Unable to update service status right now.');
            } finally {
                setUpdatingServiceName(null);
            }
        },
        [loadPage]
    );

    const handleUpdateRateLimit = useCallback(
        async (service: AdminDashboardServiceManagementEntry) => {
            const currentValue =
                service.admin_control.rate_limit_per_minute?.toString() ?? '';
            const nextValue = window.prompt(
                `Set rate limit for ${service.service_name}. Leave empty for unlimited.`,
                currentValue
            );

            if (nextValue === null) {
                return;
            }

            const trimmedValue = nextValue.trim();
            const nextRateLimit =
                trimmedValue.length === 0 ? null : Number(trimmedValue);

            if (
                nextRateLimit !== null &&
                (!Number.isInteger(nextRateLimit) || nextRateLimit <= 0)
            ) {
                setError('Rate limit must be a positive integer or empty.');
                return;
            }

            setUpdatingServiceName(service.service_name);
            setError(null);

            try {
                await updateAdminServiceRateLimit(
                    service.service_name,
                    nextRateLimit
                );
                await loadPage();
            } catch (updateError) {
                console.error(
                    'Failed to update service rate limit:',
                    updateError
                );
                setError('Unable to update rate limit right now.');
            } finally {
                setUpdatingServiceName(null);
            }
        },
        [loadPage]
    );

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
            'Unavailable dependency checks',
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

    const dependencyHealthStats = useMemo(() => {
        return orderedServices.reduce(
            (accumulator, service) => {
                const tone = getStatusTone(service.health_dependency_state);
                const hasReplicaTelemetry =
                    service.replicas.ready !== null ||
                    service.replicas.desired !== null;

                if (tone === 'healthy') {
                    accumulator.healthy += 1;
                } else if (tone === 'degraded') {
                    accumulator.degraded += 1;
                } else if (tone === 'unhealthy') {
                    accumulator.unhealthy += 1;
                } else {
                    accumulator.unknown += 1;
                }

                if (hasReplicaTelemetry) {
                    accumulator.replicasReported += 1;
                }

                return accumulator;
            },
            {
                healthy: 0,
                degraded: 0,
                unhealthy: 0,
                unknown: 0,
                replicasReported: 0,
            }
        );
    }, [orderedServices]);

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

        return [
            {
                title: 'Overall health',
                value: getStatusLabel(summary.overview.status),
                helper: `${formatNumber(summary.overview.available_service_count)}/${formatNumber(summary.overview.service_count)} services reachable`,
                icon: FiShield,
                tone: getStatusTone(summary.overview.status),
            },
            {
                title: 'Dependencies health',
                value: `${formatNumber(dependencyHealthStats.healthy)}/${formatNumber(orderedServices.length)}`,
                helper:
                    dependencyHealthStats.unhealthy > 0
                        ? `${formatNumber(dependencyHealthStats.unhealthy)} error • ${formatNumber(dependencyHealthStats.degraded)} degraded`
                        : dependencyHealthStats.degraded > 0
                          ? `${formatNumber(dependencyHealthStats.degraded)} degraded checks`
                          : dependencyHealthStats.unknown > 0
                            ? `${formatNumber(dependencyHealthStats.unknown)} services without dependency telemetry`
                            : 'All reported dependency checks are healthy',
                icon: FiDatabase,
                tone:
                    dependencyHealthStats.unhealthy > 0
                        ? 'unhealthy'
                        : dependencyHealthStats.degraded > 0
                          ? 'degraded'
                          : dependencyHealthStats.healthy > 0
                            ? 'healthy'
                            : 'unknown',
            },
            {
                title: 'Replica telemetry',
                value: formatNumber(dependencyHealthStats.replicasReported),
                helper:
                    dependencyHealthStats.replicasReported > 0
                        ? 'Services already reporting ready or desired replicas'
                        : 'Replica counts are not reported by the current backend payload',
                icon: FiServer,
                tone:
                    dependencyHealthStats.replicasReported > 0
                        ? 'healthy'
                        : 'unknown',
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
        ];
    }, [dependencyHealthStats, orderedServices, summary]);

    return (
        <div className={styles.adminDashboard}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Services Control</h1>
                    <p className={styles.subtitle}>
                        Runtime and dependency health dashboard for managed
                        backend services, focused on DB/S3-style connectivity,
                        replicas, response time, and planned control-plane
                        actions.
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
                                triage, separating runtime health from
                                dependency health and surfacing replica
                                telemetry only when it is actually reported.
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
                            <span>Runtime healthy</span>
                            <strong>
                                {formatNumber(
                                    summary.overview.available_service_count
                                )}
                            </strong>
                        </div>
                        <div className={styles.metricCard}>
                            <span>Dependency degraded</span>
                            <strong>
                                {formatNumber(dependencyHealthStats.degraded)}
                            </strong>
                        </div>
                        <div className={styles.metricCard}>
                            <span>Dependency errors</span>
                            <strong>
                                {formatNumber(dependencyHealthStats.unhealthy)}
                            </strong>
                        </div>
                        <div className={styles.metricCard}>
                            <span>Replicas reported</span>
                            <strong>
                                {formatNumber(
                                    dependencyHealthStats.replicasReported
                                )}
                            </strong>
                        </div>
                    </div>

                    <ServicesDataGrid
                        services={orderedServices}
                        updatingServiceName={updatingServiceName}
                        onToggleServiceStatus={handleToggleServiceStatus}
                        onUpdateRateLimit={handleUpdateRateLimit}
                    />
                </section>
            ) : null}
        </div>
    );
};

export default AdminServicesControlPage;
