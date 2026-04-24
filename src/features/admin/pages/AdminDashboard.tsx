import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FiAlertCircle,
    FiArrowDownRight,
    FiArrowRight,
    FiArrowUpRight,
    FiClock,
    FiDatabase,
    FiRefreshCw,
    FiServer,
    FiShield,
    FiTrendingUp,
    FiUserCheck,
    FiUsers,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import {
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    fetchAdminDashboardSummary,
    fetchAdminPipelineMonitoring,
    fetchAdminServiceManagement,
} from '../../../services/adminDashboardService';
import type {
    AdminDashboardIssue,
    AdminDashboardPipelineMonitoringResponse,
    AdminDashboardServiceManagementResponse,
    AdminDashboardSummaryResponse,
    LoginSummaryWindow,
    SecurityAlertRecord,
    UsageMetricsWindow,
} from '../../../types/adminDashboard';
import styles from './AdminDashboard.module.css';

interface CustomTooltipProps {
    active?: boolean;
    label?: string;
    payload?: Array<{
        value?: number | string;
        payload?: {
            label: string;
        };
    }>;
}

type TrendMetric = 'usage' | 'success' | 'failure';

type DashboardSectionErrors = {
    summary: string | null;
    pipelines: string | null;
    services: string | null;
};

type ChartPoint = {
    label: string;
    value: number;
};

type StatCardConfig = {
    id: string;
    title: string;
    value: string;
    change: string;
    isPositive: boolean;
    icon: React.ComponentType;
    color: string;
};

const SERVICE_DISPLAY_ORDER = [
    'auth-service',
    'weather-service',
    'campaign-service',
    'feedback-service',
    'forecast-service',
];

const SERVICE_LABELS: Record<string, string> = {
    'auth-service': 'Authentication Service',
    'weather-service': 'Weather Service',
    'campaign-service': 'Campaign Service',
    'feedback-service': 'Feedback Service',
    'forecast-service': 'Forecast Service',
};

const ROLE_COLORS = ['#00724c', '#8cd895', '#bdfbc6'];

const TREND_OPTIONS: Array<{ value: TrendMetric; label: string }> = [
    { value: 'usage', label: 'Usage Events' },
    { value: 'success', label: 'Successful Logins' },
    { value: 'failure', label: 'Failed Logins' },
];

const getServiceOrder = (serviceName: string): number => {
    const index = SERVICE_DISPLAY_ORDER.indexOf(serviceName);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
};

const formatNumber = (value: number | null | undefined): string => {
    if (typeof value !== 'number') {
        return '—';
    }

    return new Intl.NumberFormat('en-US').format(value);
};

const formatPercent = (value: number | null | undefined): string => {
    if (typeof value !== 'number') {
        return '—';
    }

    return `${value.toFixed(1)}%`;
};

const formatDateTime = (value: string | null | undefined): string => {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).format(date);
};

const formatRelativeTime = (value: string | null | undefined): string => {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    const diffInMinutes = Math.round((Date.now() - date.getTime()) / 60000);

    if (diffInMinutes < 1) {
        return 'just now';
    }

    if (diffInMinutes < 60) {
        return `${diffInMinutes} min ago`;
    }

    const diffInHours = Math.round(diffInMinutes / 60);

    if (diffInHours < 24) {
        return `${diffInHours} hr ago`;
    }

    const diffInDays = Math.round(diffInHours / 24);
    return `${diffInDays} day${diffInDays === 1 ? '' : 's'} ago`;
};

const toTitleCase = (value: string | null | undefined): string => {
    if (!value) {
        return 'Unknown';
    }

    return value
        .replace(/[_-]+/g, ' ')
        .split(' ')
        .filter(Boolean)
        .map(
            (part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
        )
        .join(' ');
};

const getServiceLabel = (serviceName: string): string => {
    return SERVICE_LABELS[serviceName] ?? toTitleCase(serviceName);
};

const getStatusTone = (
    status: string | null | undefined
): 'healthy' | 'degraded' | 'unhealthy' | 'unknown' => {
    const normalizedStatus = (status ?? '').toLowerCase();

    if (
        ['healthy', 'available', 'resolved', 'success'].includes(
            normalizedStatus
        )
    ) {
        return 'healthy';
    }

    if (['degraded', 'warning', 'pending'].includes(normalizedStatus)) {
        return 'degraded';
    }

    if (
        [
            'unhealthy',
            'critical',
            'failed',
            'failure',
            'high',
            'error',
        ].includes(normalizedStatus)
    ) {
        return 'unhealthy';
    }

    return 'unknown';
};

const getBadgeClassName = (tone: string): string => {
    switch (getStatusTone(tone)) {
        case 'healthy':
            return styles['badge-resolved'];
        case 'degraded':
            return styles['badge-warning'];
        case 'unhealthy':
            return styles['badge-critical'];
        default:
            return styles['badge-pending'];
    }
};

const getUsageWindowTotal = (windowValue: UsageMetricsWindow): number => {
    return Object.values(windowValue.authentication).reduce(
        (total, currentValue) => {
            return (
                total + (typeof currentValue === 'number' ? currentValue : 0)
            );
        },
        0
    );
};

const sortWindowEntries = <T extends { started_at: string | null }>(
    entries: Array<[string, T]>
): Array<[string, T]> => {
    return [...entries].sort((leftEntry, rightEntry) => {
        const leftValue = leftEntry[1].started_at
            ? new Date(leftEntry[1].started_at as string).getTime()
            : 0;
        const rightValue = rightEntry[1].started_at
            ? new Date(rightEntry[1].started_at as string).getTime()
            : 0;

        return leftValue - rightValue;
    });
};

const getAlertSummary = (alert: SecurityAlertRecord): string => {
    const firstEntity = alert.affected_entities[0];

    if (firstEntity?.identity) {
        return `Identity ${firstEntity.identity}`;
    }

    if (firstEntity?.ip_address) {
        return `Source IP ${firstEntity.ip_address}`;
    }

    if (typeof alert.threshold === 'number') {
        return `Threshold ${alert.threshold}`;
    }

    if (typeof alert.window_minutes === 'number') {
        return `${alert.window_minutes} minute window`;
    }

    return 'Live security event';
};

const buildIssueMessages = (issues: AdminDashboardIssue[]): string[] => {
    return issues.map((issue) => issue.message).filter(Boolean);
};

const StatCard: React.FC<StatCardConfig> = ({
    title,
    value,
    change,
    isPositive,
    icon: Icon,
    color,
}) => {
    return (
        <div className={styles.statCard}>
            <div className={styles.statHeader}>
                <h3 className={styles.statTitle}>{title}</h3>
                <div className={styles.statIcon} style={{ color }}>
                    <Icon />
                </div>
            </div>
            <div className={styles.statValue}>{value}</div>
            <div className={styles.statFooter}>
                <span
                    className={`${styles.statChange} ${
                        isPositive ? styles.positive : styles.negative
                    }`}
                >
                    {isPositive ? <FiArrowUpRight /> : <FiArrowDownRight />}
                    {change}
                </span>
                <span className={styles.statChangeText}>live monitoring</span>
            </div>
        </div>
    );
};

const CustomTooltip: React.FC<CustomTooltipProps> = ({
    active,
    payload,
    label,
}) => {
    if (!active || !payload || payload.length === 0) {
        return null;
    }

    return (
        <div className={styles.customTooltip}>
            <p>{label}</p>
            <p>{formatNumber(Number(payload[0].value ?? 0))}</p>
        </div>
    );
};

const AdminDashboard: React.FC = () => {
    const [summary, setSummary] =
        useState<AdminDashboardSummaryResponse | null>(null);
    const [pipelineSummary, setPipelineSummary] =
        useState<AdminDashboardPipelineMonitoringResponse | null>(null);
    const [serviceManagementSummary, setServiceManagementSummary] =
        useState<AdminDashboardServiceManagementResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [sectionErrors, setSectionErrors] = useState<DashboardSectionErrors>({
        summary: null,
        pipelines: null,
        services: null,
    });
    const [lastRequestedAt, setLastRequestedAt] = useState<string | null>(null);
    const [trendMetric, setTrendMetric] = useState<TrendMetric>('usage');

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError(null);
        setLastRequestedAt(new Date().toISOString());

        const results = await Promise.allSettled([
            fetchAdminDashboardSummary(),
            fetchAdminPipelineMonitoring(),
            fetchAdminServiceManagement(),
        ]);

        const nextSectionErrors: DashboardSectionErrors = {
            summary: null,
            pipelines: null,
            services: null,
        };

        let hasSuccessfulSection = false;

        const [summaryResult, pipelinesResult, servicesResult] = results;

        if (summaryResult.status === 'fulfilled') {
            setSummary(summaryResult.value);
            hasSuccessfulSection = true;
        } else {
            setSummary(null);
            nextSectionErrors.summary = 'Overview data could not be loaded.';
        }

        if (pipelinesResult.status === 'fulfilled') {
            setPipelineSummary(pipelinesResult.value);
            hasSuccessfulSection = true;
        } else {
            setPipelineSummary(null);
            nextSectionErrors.pipelines =
                'Pipeline monitoring data is temporarily unavailable.';
        }

        if (servicesResult.status === 'fulfilled') {
            setServiceManagementSummary(servicesResult.value);
            hasSuccessfulSection = true;
        } else {
            setServiceManagementSummary(null);
            nextSectionErrors.services =
                'Service management data is temporarily unavailable.';
        }

        setSectionErrors(nextSectionErrors);

        if (!hasSuccessfulSection) {
            setError('Unable to load the admin dashboard at the moment.');
        } else if (Object.values(nextSectionErrors).some(Boolean)) {
            setError(
                'Some live dashboard sections are unavailable. Available sections are still shown.'
            );
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        const loadTimer = window.setTimeout(() => {
            void loadDashboard();
        }, 0);

        return () => {
            window.clearTimeout(loadTimer);
        };
    }, [loadDashboard]);

    const orderedPipelines = useMemo(() => {
        if (!pipelineSummary) {
            return [];
        }

        return [...pipelineSummary.pipelines].sort(
            (leftPipeline, rightPipeline) => {
                return (
                    getServiceOrder(leftPipeline.service_name) -
                        getServiceOrder(rightPipeline.service_name) ||
                    leftPipeline.pipeline_name.localeCompare(
                        rightPipeline.pipeline_name
                    )
                );
            }
        );
    }, [pipelineSummary]);

    const orderedServiceManagementEntries = useMemo(() => {
        if (!serviceManagementSummary) {
            return [];
        }

        return [...serviceManagementSummary.services].sort(
            (leftService, rightService) => {
                return (
                    getServiceOrder(leftService.service_name) -
                        getServiceOrder(rightService.service_name) ||
                    leftService.service_name.localeCompare(
                        rightService.service_name
                    )
                );
            }
        );
    }, [serviceManagementSummary]);

    const usageWindows = useMemo(() => {
        return sortWindowEntries(
            Object.entries(
                summary?.analytics.usage_metrics.windows ?? {}
            ) as Array<[string, UsageMetricsWindow]>
        );
    }, [summary]);

    const loginWindows = useMemo(() => {
        return sortWindowEntries(
            Object.entries(
                summary?.analytics.login_summary.windows ?? {}
            ) as Array<[string, LoginSummaryWindow]>
        );
    }, [summary]);

    const statCards = useMemo<StatCardConfig[]>(() => {
        const availableServices =
            summary?.overview.available_service_count ?? null;
        const totalServices = summary?.overview.service_count ?? null;
        const unavailableServices =
            summary?.overview.unavailable_service_count ?? null;
        const availablePipelines =
            pipelineSummary?.overview.available_pipeline_count ?? null;
        const degradedPipelines =
            pipelineSummary?.overview.degraded_pipeline_count ?? 0;
        const unavailablePipelines =
            pipelineSummary?.overview.unavailable_pipeline_count ?? 0;
        const totalAlerts =
            summary?.analytics.security_alerts.total_open_alerts ?? null;
        const activeUsers = summary?.auth_domain_counts.active_users ?? null;

        return [
            {
                id: 'users',
                title: 'Total Users',
                value: formatNumber(summary?.auth_domain_counts.users),
                change:
                    activeUsers !== null
                        ? `Current Active User: ${formatNumber(activeUsers)}`
                        : 'Current active user data unavailable',
                isPositive:
                    typeof activeUsers === 'number' ? activeUsers > 0 : true,
                icon: FiUsers,
                color: '#1b7b4f',
            },
            {
                id: 'services',
                title: 'Services Reachable',
                value:
                    availableServices !== null && totalServices !== null
                        ? `${formatNumber(availableServices)} / ${formatNumber(totalServices)}`
                        : '—',
                change:
                    unavailableServices !== null
                        ? `${formatNumber(unavailableServices)} unreachable`
                        : 'Service reachability unavailable',
                isPositive:
                    typeof unavailableServices === 'number'
                        ? unavailableServices === 0
                        : false,
                icon: FiDatabase,
                color: '#3b82f6',
            },
            {
                id: 'pipelines',
                title: 'Fresh Pipelines',
                value: formatNumber(availablePipelines),
                change:
                    typeof degradedPipelines === 'number' &&
                    typeof unavailablePipelines === 'number'
                        ? `${formatNumber(degradedPipelines + unavailablePipelines)} need attention`
                        : 'Pipeline freshness unavailable',
                isPositive: degradedPipelines + unavailablePipelines === 0,
                icon: FiTrendingUp,
                color: '#f59e0b',
            },
            {
                id: 'alerts',
                title: 'Open Security Alerts',
                value: formatNumber(totalAlerts),
                change:
                    totalAlerts === 0
                        ? 'No active alerts reported'
                        : `Latest ${formatRelativeTime(
                              summary?.analytics.security_alerts
                                  .latest_security_event_at
                          )}`,
                isPositive: totalAlerts === 0,
                icon: FiAlertCircle,
                color: '#ef4444',
            },
        ];
    }, [pipelineSummary, summary]);

    const trendData = useMemo<ChartPoint[]>(() => {
        if (trendMetric === 'usage') {
            return usageWindows.map(([windowLabel, windowValue]) => ({
                label: toTitleCase(windowLabel),
                value: getUsageWindowTotal(windowValue),
            }));
        }

        return loginWindows.map(([windowLabel, windowValue]) => ({
            label: toTitleCase(windowLabel),
            value:
                trendMetric === 'success'
                    ? (windowValue.success_count ?? 0)
                    : (windowValue.failure_count ?? 0),
        }));
    }, [loginWindows, trendMetric, usageWindows]);

    const roleStatisticsData = useMemo(() => {
        const authDomainCounts = summary?.auth_domain_counts;

        return [
            {
                name: 'Local Government',
                value: authDomainCounts?.local_government_users ?? 0,
                color: ROLE_COLORS[0],
            },
            {
                name: 'Citizen',
                value: authDomainCounts?.civilians ?? 0,
                color: ROLE_COLORS[1],
            },
            {
                name: 'IT/Admin',
                value: authDomainCounts?.admins ?? 0,
                color: ROLE_COLORS[2],
            },
        ].filter((entry) => entry.value > 0);
    }, [summary]);

    const dependencyHealthMetrics = useMemo(() => {
        const totalServices = orderedServiceManagementEntries.length;
        const healthyServices = orderedServiceManagementEntries.filter(
            (service) =>
                getStatusTone(service.health_dependency_state) === 'healthy'
        ).length;
        const degradedServices = orderedServiceManagementEntries.filter(
            (service) =>
                getStatusTone(service.health_dependency_state) === 'degraded'
        ).length;
        const unhealthyServices = orderedServiceManagementEntries.filter(
            (service) =>
                getStatusTone(service.health_dependency_state) === 'unhealthy'
        ).length;
        const unknownServices = Math.max(
            totalServices -
                healthyServices -
                degradedServices -
                unhealthyServices,
            0
        );
        const healthyPercent =
            totalServices > 0
                ? Math.round((healthyServices / totalServices) * 100)
                : 0;

        return {
            totalServices,
            healthyServices,
            degradedServices,
            unhealthyServices,
            unknownServices,
            healthyPercent,
        };
    }, [orderedServiceManagementEntries]);

    const recentAlerts = useMemo(() => {
        return (
            summary?.analytics.security_alerts.recent_alerts.slice(0, 4) ?? []
        );
    }, [summary]);

    const serviceSnapshotRows = useMemo(() => {
        return orderedServiceManagementEntries.slice(0, 4);
    }, [orderedServiceManagementEntries]);

    const issueMessages = useMemo(() => {
        const collectedMessages = new Set<string>();

        buildIssueMessages(summary?.issues.errors ?? []).forEach((message) => {
            collectedMessages.add(message);
        });

        buildIssueMessages(summary?.issues.warnings ?? []).forEach(
            (message) => {
                collectedMessages.add(message);
            }
        );

        buildIssueMessages(summary?.analytics.warnings ?? []).forEach(
            (message) => {
                collectedMessages.add(message);
            }
        );

        buildIssueMessages(pipelineSummary?.issues.errors ?? []).forEach(
            (message) => {
                collectedMessages.add(message);
            }
        );

        buildIssueMessages(pipelineSummary?.issues.warnings ?? []).forEach(
            (message) => {
                collectedMessages.add(message);
            }
        );

        buildIssueMessages(
            serviceManagementSummary?.issues.errors ?? []
        ).forEach((message) => {
            collectedMessages.add(message);
        });

        buildIssueMessages(
            serviceManagementSummary?.issues.warnings ?? []
        ).forEach((message) => {
            collectedMessages.add(message);
        });

        Object.values(sectionErrors).forEach((message) => {
            if (message) {
                collectedMessages.add(message);
            }
        });

        return Array.from(collectedMessages).slice(0, 4);
    }, [pipelineSummary, sectionErrors, serviceManagementSummary, summary]);

    if (loading && !summary) {
        return (
            <div className={styles.adminDashboard}>
                <div className={styles.stateCard}>
                    <div className={styles.loadingBlock}>
                        <FiRefreshCw className={styles.spinningIcon} />
                        <span>Loading live admin dashboard data...</span>
                    </div>
                </div>
            </div>
        );
    }

    if (!summary) {
        return (
            <div className={styles.adminDashboard}>
                <div className={styles.stateCard}>
                    <div className={styles.emptyBlock}>
                        <FiAlertCircle />
                        <span>
                            {error ??
                                'The admin dashboard could not be rendered because overview data is unavailable.'}
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.adminDashboard}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>IT/Admin Dashboard</h1>
                    <p className={styles.subtitle}>
                        Live system overview for users, services, pipelines, and
                        security activity using aggregated monitoring endpoints
                        with separate runtime reachability and dependency health
                        signals.
                    </p>
                    <p className={styles.lastUpdated}>
                        Last updated:{' '}
                        {formatDateTime(
                            summary.generated_at ?? lastRequestedAt
                        )}
                    </p>
                </div>

                <button
                    type="button"
                    className={styles.refreshButton}
                    onClick={() => void loadDashboard()}
                    disabled={loading}
                >
                    <FiRefreshCw
                        className={loading ? styles.spinningIcon : undefined}
                    />
                    Refresh
                </button>
            </div>

            {error ? (
                <div className={styles.errorBanner}>
                    <div>
                        <strong>Live data warning</strong>
                        <p>{error}</p>
                    </div>
                    <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => void loadDashboard()}
                        disabled={loading}
                    >
                        Retry
                    </button>
                </div>
            ) : null}

            {issueMessages.length > 0 ? (
                <div className={styles.warningList}>
                    {issueMessages.map((message) => (
                        <div key={message} className={styles.warningItem}>
                            <FiAlertCircle />
                            <span>{message}</span>
                        </div>
                    ))}
                </div>
            ) : null}

            <div className={styles.statsGrid}>
                {statCards.map((stat) => (
                    <StatCard key={stat.id} {...stat} />
                ))}
            </div>

            <div className={styles.chartsGrid}>
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>
                            Authentication Trend
                        </h2>
                        <select
                            value={trendMetric}
                            onChange={(event) => {
                                setTrendMetric(
                                    event.target.value as TrendMetric
                                );
                            }}
                            className={styles.periodSelect}
                        >
                            {TREND_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.chartContainer}>
                        {trendData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <LineChart
                                    data={trendData}
                                    margin={{
                                        top: 5,
                                        right: 24,
                                        left: 0,
                                        bottom: 5,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="#e8e8e8"
                                    />
                                    <XAxis dataKey="label" stroke="#718096" />
                                    <YAxis
                                        stroke="#718096"
                                        allowDecimals={false}
                                    />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Line
                                        type="monotone"
                                        dataKey="value"
                                        stroke="#1b7b4f"
                                        strokeWidth={3}
                                        dot={{ fill: '#1b7b4f', r: 5 }}
                                        activeDot={{ r: 7 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.emptyBlock}>
                                <FiTrendingUp />
                                <span>
                                    No trend data is currently available.
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>Role Distribution</h2>
                    </div>
                    <div className={styles.chartContainer}>
                        {roleStatisticsData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie
                                        data={roleStatisticsData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={70}
                                        outerRadius={100}
                                        paddingAngle={0}
                                        dataKey="value"
                                    >
                                        {roleStatisticsData.map(
                                            (entry, index) => (
                                                <Cell
                                                    key={`${entry.name}-${index}`}
                                                    fill={entry.color}
                                                />
                                            )
                                        )}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value) =>
                                            formatNumber(Number(value))
                                        }
                                        contentStyle={{
                                            backgroundColor: '#37375C',
                                            border: 'none',
                                            borderRadius: '6px',
                                            color: '#ffffff',
                                        }}
                                    />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.emptyBlock}>
                                <FiUserCheck />
                                <span>
                                    No role distribution data is currently
                                    available.
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                <div className={`${styles.card} ${styles.storageCard}`}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>
                            Dependencies Health
                        </h2>
                    </div>
                    <div className={styles.storageContent}>
                        <div style={{ width: '100%', marginBottom: '16px' }}>
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '8px',
                                }}
                            >
                                <span
                                    style={{
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: '#1a202c',
                                    }}
                                >
                                    Healthy dependency checks
                                </span>
                                <span
                                    style={{
                                        fontSize: '13px',
                                        color: '#718096',
                                    }}
                                >
                                    {formatNumber(
                                        dependencyHealthMetrics.healthyServices
                                    )}{' '}
                                    /{' '}
                                    {formatNumber(
                                        dependencyHealthMetrics.totalServices
                                    )}{' '}
                                    ({dependencyHealthMetrics.healthyPercent}%)
                                </span>
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    height: '12px',
                                    backgroundColor: '#e8e8e8',
                                    borderRadius: '6px',
                                    overflow: 'hidden',
                                    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                                }}
                            >
                                <div
                                    style={{
                                        width: `${dependencyHealthMetrics.healthyPercent}%`,
                                        backgroundColor: '#1b7b4f',
                                        transition: 'all 0.3s ease',
                                    }}
                                />
                            </div>
                        </div>

                        <div className={styles.storageStats}>
                            <div className={styles.storageStat}>
                                <div
                                    className={styles.storageIndicator}
                                    style={{ backgroundColor: '#1b7b4f' }}
                                />
                                <span>
                                    Healthy:{' '}
                                    {formatNumber(
                                        dependencyHealthMetrics.healthyServices
                                    )}
                                </span>
                            </div>
                            <div className={styles.storageStat}>
                                <div
                                    className={styles.storageIndicator}
                                    style={{ backgroundColor: '#f59e0b' }}
                                />
                                <span>
                                    Degraded:{' '}
                                    {formatNumber(
                                        dependencyHealthMetrics.degradedServices
                                    )}
                                </span>
                            </div>
                            <div className={styles.storageStat}>
                                <div
                                    className={styles.storageIndicator}
                                    style={{ backgroundColor: '#ef4444' }}
                                />
                                <span>
                                    Errors:{' '}
                                    {formatNumber(
                                        dependencyHealthMetrics.unhealthyServices
                                    )}
                                </span>
                            </div>
                        </div>

                        <div className={styles.storageWarning}>
                            <FiDatabase />
                            <span>
                                Dependency snapshot generated{' '}
                                {formatRelativeTime(summary.generated_at)}.
                                {dependencyHealthMetrics.unknownServices > 0
                                    ? ` ${formatNumber(dependencyHealthMetrics.unknownServices)} services still have no dependency telemetry.`
                                    : ''}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className={styles.tablesGrid}>
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>Recent Alerts</h2>
                        <Link
                            to="/admin/audit-logs"
                            className={styles.quickActionLabel}
                        >
                            View audit logs <FiArrowRight />
                        </Link>
                    </div>
                    <div className={styles.tableContainer}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Alert</th>
                                    <th>Severity</th>
                                    <th>Status</th>
                                    <th>Detected</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentAlerts.length > 0 ? (
                                    recentAlerts.map((alert) => (
                                        <tr
                                            key={`${alert.code}-${alert.detected_at}`}
                                        >
                                            <td>
                                                <div
                                                    className={styles.userName}
                                                >
                                                    {toTitleCase(alert.code)}
                                                </div>
                                                <div
                                                    className={styles.timeText}
                                                >
                                                    {getAlertSummary(alert)}
                                                </div>
                                            </td>
                                            <td>
                                                <span
                                                    className={`${styles.badge} ${getBadgeClassName(
                                                        alert.severity
                                                    )}`}
                                                >
                                                    {toTitleCase(
                                                        alert.severity
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={`${styles.badge} ${getBadgeClassName(
                                                        alert.status
                                                    )}`}
                                                >
                                                    {toTitleCase(alert.status)}
                                                </span>
                                            </td>
                                            <td className={styles.dateText}>
                                                {formatRelativeTime(
                                                    alert.detected_at
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4}>
                                            <div className={styles.emptyBlock}>
                                                <FiShield />
                                                <span>
                                                    No recent security alerts
                                                    are currently available.
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>
                            Service Control Snapshot
                        </h2>
                        <Link
                            to="/admin/services"
                            className={styles.quickActionLabel}
                        >
                            Open services <FiArrowRight />
                        </Link>
                    </div>
                    <div className={styles.tableContainer}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Service</th>
                                    <th>Runtime</th>
                                    <th>Dependencies Health</th>
                                    <th>Updated</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {serviceSnapshotRows.length > 0 ? (
                                    serviceSnapshotRows.map((service) => {
                                        const reportedDependencyCount =
                                            service.health_dependencies.length;
                                        const fallbackDependencyCount =
                                            service.control_actions
                                                .dependency_count;
                                        const dependencyCount =
                                            reportedDependencyCount > 0
                                                ? reportedDependencyCount
                                                : fallbackDependencyCount > 0
                                                  ? fallbackDependencyCount
                                                  : null;
                                        const healthyDependencyCount =
                                            reportedDependencyCount > 0
                                                ? service.health_dependencies.filter(
                                                      (dependency) => {
                                                          return (
                                                              dependency.status ===
                                                                  'healthy' ||
                                                              dependency.status ===
                                                                  'available'
                                                          );
                                                      }
                                                  ).length
                                                : dependencyCount !== null
                                                  ? service.control_actions
                                                        .healthy_dependency_count
                                                  : null;

                                        return (
                                            <tr key={service.service_name}>
                                                <td>
                                                    <div
                                                        className={
                                                            styles.userName
                                                        }
                                                    >
                                                        {getServiceLabel(
                                                            service.service_name
                                                        )}
                                                    </div>
                                                    <div
                                                        className={
                                                            styles.timeText
                                                        }
                                                    >
                                                        {service.service_domain}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={`${styles.badge} ${getBadgeClassName(
                                                            service.status
                                                        )}`}
                                                    >
                                                        {toTitleCase(
                                                            service.status
                                                        )}
                                                    </span>
                                                    <div
                                                        className={
                                                            styles.timeText
                                                        }
                                                    >
                                                        Reachability{' '}
                                                        {toTitleCase(
                                                            service.availability
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={`${styles.badge} ${getBadgeClassName(
                                                            service.health_dependency_state
                                                        )}`}
                                                    >
                                                        {toTitleCase(
                                                            service.health_dependency_state
                                                        )}
                                                    </span>
                                                    <div
                                                        className={
                                                            styles.timeText
                                                        }
                                                    >
                                                        {dependencyCount ===
                                                            null ||
                                                        healthyDependencyCount ===
                                                            null
                                                            ? 'Dependency telemetry not reported'
                                                            : `${formatNumber(healthyDependencyCount)}/${formatNumber(dependencyCount)} healthy checks`}
                                                    </div>
                                                </td>
                                                <td className={styles.dateText}>
                                                    {formatRelativeTime(
                                                        service.last_updated_at
                                                    )}
                                                </td>
                                                <td>
                                                    <div
                                                        className={
                                                            styles.actionButtons
                                                        }
                                                    >
                                                        <Link
                                                            to="/admin/services"
                                                            className={`${styles.actionBtn} ${styles.approveBtn}`}
                                                        >
                                                            Review
                                                        </Link>
                                                        <Link
                                                            to="/admin/audit-logs"
                                                            className={`${styles.actionBtn} ${styles.rejectBtn}`}
                                                        >
                                                            Logs
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={5}>
                                            <div className={styles.emptyBlock}>
                                                <FiServer />
                                                <span>
                                                    Service management data is
                                                    currently unavailable.
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className={styles.tablesGrid}>
                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>Pipeline Overview</h2>
                        <Link
                            to="/admin/pipelines"
                            className={styles.quickActionLabel}
                        >
                            Monitor pipelines <FiArrowRight />
                        </Link>
                    </div>
                    <div className={styles.tableContainer}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Pipeline</th>
                                    <th>Availability</th>
                                    <th>Freshness</th>
                                    <th>Last Sync</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orderedPipelines.slice(0, 4).length > 0 ? (
                                    orderedPipelines
                                        .slice(0, 4)
                                        .map((pipeline) => (
                                            <tr key={pipeline.pipeline_key}>
                                                <td>
                                                    <div
                                                        className={
                                                            styles.userName
                                                        }
                                                    >
                                                        {pipeline.pipeline_name}
                                                    </div>
                                                    <div
                                                        className={
                                                            styles.timeText
                                                        }
                                                    >
                                                        {getServiceLabel(
                                                            pipeline.service_name
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={`${styles.badge} ${getBadgeClassName(
                                                            pipeline.availability
                                                        )}`}
                                                    >
                                                        {toTitleCase(
                                                            pipeline.availability
                                                        )}
                                                    </span>
                                                </td>
                                                <td
                                                    className={styles.typeBadge}
                                                >
                                                    {toTitleCase(
                                                        pipeline.data_freshness
                                                            .status
                                                    )}
                                                </td>
                                                <td className={styles.dateText}>
                                                    {formatRelativeTime(
                                                        pipeline.data_freshness
                                                            .last_sync_at
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                ) : (
                                    <tr>
                                        <td colSpan={4}>
                                            <div className={styles.emptyBlock}>
                                                <FiClock />
                                                <span>
                                                    Pipeline monitoring data is
                                                    currently unavailable.
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className={styles.card}>
                    <div className={styles.cardHeader}>
                        <h2 className={styles.cardTitle}>
                            Authentication Summary
                        </h2>
                        <span className={styles.quickActionLabel}>
                            Snapshot {formatRelativeTime(lastRequestedAt)}
                        </span>
                    </div>
                    <div className={styles.tableContainer}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Metric</th>
                                    <th>Current Value</th>
                                    <th>Source</th>
                                    <th>Reference</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className={styles.userName}>
                                        Current Active User
                                    </td>
                                    <td className={styles.typeBadge}>
                                        {formatNumber(
                                            summary.analytics.online_users
                                                .approximate_online_users
                                        )}
                                    </td>
                                    <td className={styles.timeText}>
                                        Online activity
                                    </td>
                                    <td className={styles.dateText}>
                                        {formatDateTime(
                                            summary.analytics.online_users
                                                .latest_activity_at
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className={styles.userName}>
                                        Latest successful login
                                    </td>
                                    <td className={styles.typeBadge}>
                                        {formatDateTime(
                                            summary.analytics.login_summary
                                                .latest_success_at
                                        )}
                                    </td>
                                    <td className={styles.timeText}>
                                        Login summary
                                    </td>
                                    <td className={styles.dateText}>
                                        {formatPercent(
                                            loginWindows[
                                                loginWindows.length - 1
                                            ]?.[1]?.success_rate ?? null
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className={styles.userName}>
                                        Latest failed login
                                    </td>
                                    <td className={styles.typeBadge}>
                                        {formatDateTime(
                                            summary.analytics.login_summary
                                                .latest_failure_at
                                        )}
                                    </td>
                                    <td className={styles.timeText}>
                                        Login summary
                                    </td>
                                    <td className={styles.dateText}>
                                        Threshold{' '}
                                        {formatNumber(
                                            summary.analytics.security_alerts
                                                .thresholds
                                                .login_failure_burst_count
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className={styles.userName}>
                                        Audit coverage end
                                    </td>
                                    <td className={styles.typeBadge}>
                                        {formatDateTime(
                                            summary.analytics.snapshot
                                                .coverage_ended_at
                                        )}
                                    </td>
                                    <td className={styles.timeText}>
                                        Snapshot metadata
                                    </td>
                                    <td className={styles.dateText}>
                                        {
                                            summary.analytics.online_users
                                                .confidence
                                        }
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
