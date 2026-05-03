import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FiAlertCircle,
    FiBarChart2,
    FiDatabase,
    FiLayers,
    FiRefreshCw,
    FiTrendingUp,
} from 'react-icons/fi';
import { fetchAdminPipelineMonitoring } from '../../../services/adminDashboardService';
import type {
    AdminDashboardPipelineEntry,
    AdminDashboardPipelineMonitoringResponse,
} from '../../../types/adminDashboard';
import sharedStyles from '../components/AdminShared.module.css';
import PipelineFlowCard from '../components/PipelineFlowCard';
import styles from './AdminDashboard.module.css';
import {
    buildDependencyWarning,
    formatDateTime,
    formatNumber,
    getServiceSortWeight,
    getStatusTone,
    type AdminStatusTone,
} from './adminDashboardPageUtils';
import { hasMonitoredActivitySemantics } from './adminPipelineMonitoringUtils';

type PipelineFilter = 'all' | 'degraded' | 'healthy';

const calculateQualityScore = (
    pipelines: AdminDashboardPipelineEntry[]
): number | null => {
    const totals = pipelines.reduce(
        (accumulator, pipeline) => {
            const total = pipeline.ingestion_summary.total_records_ingested;
            const flagged = pipeline.quality_summary.total_flagged_records;

            if (typeof total === 'number' && total > 0) {
                accumulator.total += total;

                if (typeof flagged === 'number') {
                    accumulator.flagged += flagged;
                } else {
                    accumulator.hasUnavailableFlaggedCount = true;
                }
            }

            return accumulator;
        },
        { total: 0, flagged: 0, hasUnavailableFlaggedCount: false }
    );

    if (totals.total <= 0 || totals.hasUnavailableFlaggedCount) {
        return null;
    }

    return Math.max(0, 1 - totals.flagged / totals.total);
};

const AdminPipelinesMonitoringPage: React.FC = () => {
    const [summary, setSummary] =
        useState<AdminDashboardPipelineMonitoringResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastRequestedAt, setLastRequestedAt] = useState<string | null>(null);
    const [pipelineFilter, setPipelineFilter] = useState<PipelineFilter>('all');

    const loadPage = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetchAdminPipelineMonitoring();
            setSummary(response);
        } catch (loadError) {
            console.error(
                'Failed to load pipeline monitoring summary:',
                loadError
            );
            setSummary(null);
            setError(
                'Unable to load pipeline monitoring data right now. Please try again.'
            );
        } finally {
            setLastRequestedAt(new Date().toISOString());
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadPage();
    }, [loadPage]);

    const orderedPipelines = useMemo(() => {
        if (!summary) {
            return [] as AdminDashboardPipelineEntry[];
        }

        return [...summary.pipelines].sort((left, right) => {
            const serviceWeightDifference =
                getServiceSortWeight(left.service_name) -
                getServiceSortWeight(right.service_name);

            if (serviceWeightDifference !== 0) {
                return serviceWeightDifference;
            }

            return left.pipeline_key.localeCompare(right.pipeline_key);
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
            'Unavailable upstream services',
            summary.unavailable_dependencies
        );

        return Array.from(
            new Set([
                ...(dependencyWarning ? [dependencyWarning] : []),
                ...(summary.partial_data
                    ? ['Pipeline monitoring data is marked as partial data.']
                    : []),
                ...issueMessages,
            ])
        );
    }, [summary]);

    const filterCounts = useMemo(() => {
        const degradedCount = orderedPipelines.filter(
            (pipeline) => getStatusTone(pipeline.status) !== 'healthy'
        ).length;
        const healthyCount = orderedPipelines.filter(
            (pipeline) => getStatusTone(pipeline.status) === 'healthy'
        ).length;

        return {
            all: orderedPipelines.length,
            degraded: degradedCount,
            healthy: healthyCount,
        };
    }, [orderedPipelines]);

    const filteredPipelines = useMemo(() => {
        return orderedPipelines.filter((pipeline) => {
            const tone = getStatusTone(pipeline.status);

            if (pipelineFilter === 'healthy') {
                return tone === 'healthy';
            }

            if (pipelineFilter === 'degraded') {
                return tone !== 'healthy';
            }

            return true;
        });
    }, [orderedPipelines, pipelineFilter]);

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

        const monitoredActivityPipelines = orderedPipelines.filter(
            hasMonitoredActivitySemantics
        );
        const recentActivityCount = monitoredActivityPipelines.filter(
            (pipeline) => pipeline.data_freshness.is_stale === false
        ).length;
        const totalRecentIngestion = orderedPipelines.reduce(
            (total, pipeline) =>
                total +
                (pipeline.ingestion_summary.recent_ingestion_count ?? 0),
            0
        );
        const totalFailedRecords = orderedPipelines.reduce(
            (total, pipeline) =>
                total +
                (pipeline.ingestion_summary.recent_failed_record_count ?? 0),
            0
        );
        const qualityScore = calculateQualityScore(orderedPipelines);

        return [
            {
                title: 'Monitored activity',
                value: `${formatNumber(recentActivityCount)}/${formatNumber(monitoredActivityPipelines.length)}`,
                helper: 'Pipelines with real sync or activity SLA semantics that are not stale',
                icon: FiLayers,
                tone:
                    monitoredActivityPipelines.length === 0
                        ? 'unknown'
                        : recentActivityCount ===
                            monitoredActivityPipelines.length
                          ? 'healthy'
                          : recentActivityCount > 0
                            ? 'degraded'
                            : 'unhealthy',
            },
            {
                title: 'Recent ingestion',
                value: formatNumber(totalRecentIngestion),
                helper: 'Records ingested in the latest reported windows',
                icon: FiTrendingUp,
                tone: totalRecentIngestion > 0 ? 'healthy' : 'unknown',
            },
            {
                title: 'Quality score',
                value:
                    qualityScore === null
                        ? 'Unavailable'
                        : `${(qualityScore * 100).toFixed(1)}%`,
                helper: 'Estimated pass rate from flagged records and ingested totals',
                icon: FiBarChart2,
                tone:
                    qualityScore === null
                        ? 'unknown'
                        : qualityScore >= 0.95
                          ? 'healthy'
                          : qualityScore >= 0.8
                            ? 'degraded'
                            : 'unhealthy',
            },
            {
                title: 'Failed records',
                value: formatNumber(totalFailedRecords),
                helper: 'Recent failed records reported by pipeline ingestion summaries',
                icon: FiAlertCircle,
                tone:
                    totalFailedRecords > 0
                        ? totalFailedRecords > 10
                            ? 'unhealthy'
                            : 'degraded'
                        : 'healthy',
            },
        ];
    }, [orderedPipelines, summary]);

    return (
        <div className={styles.adminDashboard}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Pipelines Monitoring</h1>
                    <p className={styles.subtitle}>
                        Data-flow health dashboard focused on freshness,
                        ingestion throughput, quality flags, and pipeline
                        stages.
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
                        <strong>Pipeline monitoring load failed.</strong>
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
                        <span>Loading pipeline monitoring data...</span>
                    </div>
                </section>
            ) : null}

            {!loading && !summary && !error ? (
                <section className={styles.stateCard}>
                    <div className={styles.emptyBlock}>
                        <FiDatabase />
                        <span>
                            No pipeline monitoring data is available yet.
                        </span>
                    </div>
                </section>
            ) : null}

            {summary ? (
                <section className={styles.cardSection}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h2 className={styles.cardTitle}>
                                Data-flow pipelines
                            </h2>
                            <p className={styles.cardDescription}>
                                Flow cards show source, processing, and sink
                                stages with freshness, ingestion, and quality
                                signals. Infrastructure dependency details are
                                handled on Services Control.
                            </p>
                        </div>
                        <div className={styles.inlineMeta}>
                            <FiLayers />
                            <span>
                                {formatNumber(summary.overview.pipeline_count)}{' '}
                                pipelines
                            </span>
                        </div>
                    </div>

                    <div className={sharedStyles.filterBar}>
                        <div className={sharedStyles.filterActions}>
                            {(
                                [
                                    ['all', 'All'],
                                    ['degraded', 'Degraded pipelines'],
                                    ['healthy', 'Healthy pipelines'],
                                ] as Array<[PipelineFilter, string]>
                            ).map(([filterValue, label]) => (
                                <button
                                    key={filterValue}
                                    type="button"
                                    className={`${sharedStyles.filterButton} ${pipelineFilter === filterValue ? sharedStyles.filterButtonActive : ''}`}
                                    onClick={() => {
                                        setPipelineFilter(filterValue);
                                    }}
                                >
                                    <span>{label}</span>
                                    <span className={sharedStyles.filterCount}>
                                        {filterCounts[filterValue]}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <span className={sharedStyles.resultMeta}>
                            Showing {filteredPipelines.length} of{' '}
                            {orderedPipelines.length} pipelines
                        </span>
                    </div>

                    {filteredPipelines.length === 0 ? (
                        <div className={sharedStyles.emptyFilterState}>
                            No pipelines match the selected filter.
                        </div>
                    ) : (
                        <div className={styles.pipelineGrid}>
                            {filteredPipelines.map((pipeline) => (
                                <PipelineFlowCard
                                    key={pipeline.pipeline_key}
                                    pipeline={pipeline}
                                />
                            ))}
                        </div>
                    )}
                </section>
            ) : null}
        </div>
    );
};

export default AdminPipelinesMonitoringPage;
