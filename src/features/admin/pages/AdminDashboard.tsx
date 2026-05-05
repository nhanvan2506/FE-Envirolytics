import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FiAlertCircle,
    FiArrowDownRight,
    FiArrowRight,
    FiArrowUpRight,
    FiRefreshCw,
    FiShield,
    FiUserCheck,
    FiUsers,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import {
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from 'recharts';
import {
    fetchAdminUsers,
    fetchAdminUsersSummary,
    type AdminUserRecord,
    type AdminUsersSummaryResponse,
} from '../../../services/adminUsersService';
import { fetchPendingModerationFeedbackCount } from '../../../services/approveFeedbackService';
import { fetchCentralizedAuditLogs } from '../../../services/auditLogService';
import type { CentralizedAuditLog } from '../../../types/auditLog';
import styles from './AdminDashboard.module.css';

type DashboardSectionErrors = {
    users: string | null;
    auditLogs: string | null;
    feedback: string | null;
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

type AuditDashboardRecord = CentralizedAuditLog & {
    actorEmail: string | null;
    targetEmail: string | null;
};

type UserDirectory = Record<string, AdminUserRecord>;

const ROLE_COLORS = ['#00724c', '#8cd895', '#bdfbc6'];

const formatNumber = (value: number | null | undefined): string => {
    if (typeof value !== 'number') {
        return '—';
    }

    return new Intl.NumberFormat('en-US').format(value);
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

const createAuditLogFilters = (): Parameters<
    typeof fetchCentralizedAuditLogs
>[0] => {
    const createdTo = new Date();
    const createdFrom = new Date(createdTo);
    createdFrom.setDate(createdFrom.getDate() - 7);

    return {
        actorQuery: '',
        actionQuery: '',
        serviceName: 'all',
        createdFrom: createdFrom.toISOString(),
        createdTo: createdTo.toISOString(),
        dateRangeMode: 'latest',
    };
};

const buildUserDirectory = (users: AdminUserRecord[]): UserDirectory => {
    return users.reduce<UserDirectory>((accumulator, user) => {
        accumulator[user.id] = user;
        return accumulator;
    }, {});
};

const getActorEmail = (
    record: CentralizedAuditLog,
    userDirectory: UserDirectory
): string | null => {
    if (record.actor_email) {
        return record.actor_email;
    }

    if (!record.actor_id) {
        return null;
    }

    return userDirectory[record.actor_id]?.email ?? null;
};

const getTargetEmail = (
    record: CentralizedAuditLog,
    userDirectory: UserDirectory
): string | null => {
    if (record.target_entity !== 'User') {
        return null;
    }

    if (record.target_email) {
        return record.target_email;
    }

    if (!record.target_id) {
        return null;
    }

    return userDirectory[record.target_id]?.email ?? null;
};

const getActorPrimaryText = (record: AuditDashboardRecord): string => {
    if (record.actorEmail) {
        return record.actorEmail;
    }

    if (!record.actor_id) {
        return 'System';
    }

    return 'Unknown user';
};

const getActorSecondaryText = (record: AuditDashboardRecord): string => {
    if (!record.actor_id) {
        return 'System event';
    }

    return `Actor ID: ${record.actor_id}`;
};

const getTargetPrimaryText = (record: AuditDashboardRecord): string => {
    if (!record.target_id) {
        return 'N/A';
    }

    if (record.target_entity === 'User') {
        return record.targetEmail ?? 'Unknown user';
    }

    if (record.target_entity === 'UserSession') {
        return 'User session';
    }

    if (record.target_entity === 'Agency') {
        return 'Agency';
    }

    return toTitleCase(record.target_entity || 'Target');
};

const getTargetSecondaryText = (record: AuditDashboardRecord): string => {
    if (!record.target_id) {
        return 'No target';
    }

    return `${toTitleCase(record.target_entity || 'Target')} ID: ${
        record.target_id
    }`;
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
            </div>
        </div>
    );
};

const AdminDashboard: React.FC = () => {
    const [usersSummary, setUsersSummary] =
        useState<AdminUsersSummaryResponse | null>(null);
    const [recentAuditLogs, setRecentAuditLogs] = useState<
        AuditDashboardRecord[]
    >([]);
    const [pendingFeedbackCount, setPendingFeedbackCount] = useState<
        number | null
    >(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [sectionErrors, setSectionErrors] = useState<DashboardSectionErrors>({
        users: null,
        auditLogs: null,
        feedback: null,
    });
    const [lastRequestedAt, setLastRequestedAt] = useState<string | null>(null);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError(null);
        setLastRequestedAt(new Date().toISOString());

        const results = await Promise.allSettled([
            fetchAdminUsersSummary(),
            fetchCentralizedAuditLogs(createAuditLogFilters(), {
                includeSummary: false,
                maxPages: 1,
            }),
            fetchPendingModerationFeedbackCount(),
            fetchAdminUsers(),
        ]);

        const nextSectionErrors: DashboardSectionErrors = {
            users: null,
            auditLogs: null,
            feedback: null,
        };

        let hasSuccessfulSection = false;

        const [usersResult, auditLogsResult, feedbackResult, userListResult] =
            results;

        if (usersResult.status === 'fulfilled') {
            setUsersSummary(usersResult.value);
            hasSuccessfulSection = true;
        } else {
            setUsersSummary(null);
            nextSectionErrors.users =
                'User analytics data is temporarily unavailable.';
        }

        if (auditLogsResult.status === 'fulfilled') {
            const userDirectory =
                userListResult.status === 'fulfilled'
                    ? buildUserDirectory(userListResult.value)
                    : {};

            setRecentAuditLogs(
                auditLogsResult.value.records
                    .sort(
                        (left, right) =>
                            right.createdAtTimestamp - left.createdAtTimestamp
                    )
                    .slice(0, 10)
                    .map((record) => ({
                        ...record,
                        actorEmail: getActorEmail(record, userDirectory),
                        targetEmail: getTargetEmail(record, userDirectory),
                    }))
            );
            hasSuccessfulSection = true;
        } else {
            setRecentAuditLogs([]);
            nextSectionErrors.auditLogs =
                'Recent audit logs are temporarily unavailable.';
        }

        if (feedbackResult.status === 'fulfilled') {
            setPendingFeedbackCount(feedbackResult.value);
            hasSuccessfulSection = true;
        } else {
            setPendingFeedbackCount(null);
            nextSectionErrors.feedback =
                'Feedback moderation data is temporarily unavailable.';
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

    const statCards = useMemo<StatCardConfig[]>(() => {
        const pendingFeedback = pendingFeedbackCount ?? null;
        const activeUsers = usersSummary?.totals.active_users ?? null;

        return [
            {
                id: 'users',
                title: 'Total Users',
                value: formatNumber(usersSummary?.totals.total_users),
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
                id: 'feedback',
                title: 'Pending Feedback',
                value: formatNumber(pendingFeedback),
                change:
                    pendingFeedback === null
                        ? 'Moderation queue unavailable'
                        : 'Awaiting admin moderation',
                isPositive: pendingFeedback === 0,
                icon: FiShield,
                color: '#f59e0b',
            },
            {
                id: 'audit-logs',
                title: 'Recent Audit Logs',
                value: formatNumber(recentAuditLogs.length),
                change:
                    recentAuditLogs.length > 0
                        ? `Latest ${formatRelativeTime(recentAuditLogs[0].created_at)}`
                        : 'No recent logs loaded',
                isPositive: sectionErrors.auditLogs === null,
                icon: FiAlertCircle,
                color: '#ef4444',
            },
        ];
    }, [
        pendingFeedbackCount,
        recentAuditLogs,
        sectionErrors.auditLogs,
        usersSummary,
    ]);

    const roleStatisticsData = useMemo(() => {
        return [
            {
                name: 'Admin',
                value: usersSummary?.counts_by_role.admin ?? 0,
                color: ROLE_COLORS[0],
            },
            {
                name: 'Local Government',
                value: usersSummary?.counts_by_role.local_government ?? 0,
                color: ROLE_COLORS[1],
            },
            {
                name: 'Civilian',
                value: usersSummary?.counts_by_role.civilian ?? 0,
                color: ROLE_COLORS[2],
            },
        ].filter((entry) => entry.value > 0);
    }, [usersSummary]);

    const issueMessages = useMemo(() => {
        const collectedMessages = new Set<string>();

        Object.values(sectionErrors).forEach((message) => {
            if (message) {
                collectedMessages.add(message);
            }
        });

        return Array.from(collectedMessages).slice(0, 4);
    }, [sectionErrors]);

    if (loading && !usersSummary) {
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

    if (
        !usersSummary &&
        recentAuditLogs.length === 0 &&
        pendingFeedbackCount === null
    ) {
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
                    <h1 className={styles.title}>Admin Overview</h1>
                    <p className={styles.subtitle}>
                        Operational overview for user activity, audit trails,
                        and feedback moderation queues using existing admin data
                        sources.
                    </p>
                    <p className={styles.lastUpdated}>
                        Last updated:{' '}
                        {formatDateTime(
                            usersSummary?.generated_at ?? lastRequestedAt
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
                    <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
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

            <div className={styles.overviewGrid}>
                <div className={`${styles.card} ${styles.auditLogCard}`}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h2 className={styles.cardTitle}>
                                Recent Audit Logs
                            </h2>
                            <p className={styles.cardDescription}>
                                Latest events from the centralized audit trail.
                            </p>
                        </div>
                        <Link
                            to="/admin/audit-logs"
                            className={styles.quickActionLabel}
                        >
                            View audit logs <FiArrowRight />
                        </Link>
                    </div>
                    {recentAuditLogs.length > 0 ? (
                        <div className={styles.auditLogList}>
                            {recentAuditLogs.map((record) => (
                                <article
                                    key={`${record.original_service_name}-${record.id}`}
                                    className={styles.auditLogItem}
                                >
                                    <div className={styles.auditLogTime}>
                                        <span>
                                            {formatRelativeTime(
                                                record.created_at
                                            )}
                                        </span>
                                        <strong>
                                            {formatDateTime(record.created_at)}
                                        </strong>
                                    </div>
                                    <div className={styles.auditLogDetails}>
                                        <div className={styles.auditLogMainRow}>
                                            <span className={styles.typeBadge}>
                                                {record.actionLabel}
                                            </span>
                                            <span
                                                className={
                                                    styles.auditLogService
                                                }
                                            >
                                                {record.serviceLabel}
                                            </span>
                                        </div>
                                        <div
                                            className={styles.auditLogMetaGrid}
                                        >
                                            <div>
                                                <span>Actor</span>
                                                <strong>
                                                    {getActorPrimaryText(
                                                        record
                                                    )}
                                                </strong>
                                                <small>
                                                    {getActorSecondaryText(
                                                        record
                                                    )}
                                                </small>
                                            </div>
                                            <div>
                                                <span>Target</span>
                                                <strong>
                                                    {getTargetPrimaryText(
                                                        record
                                                    )}
                                                </strong>
                                                <small>
                                                    {getTargetSecondaryText(
                                                        record
                                                    )}
                                                </small>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className={styles.emptyBlock}>
                            <FiShield />
                            <span>
                                Recent audit logs are not currently available.
                            </span>
                        </div>
                    )}
                </div>

                <div className={styles.overviewSideStack}>
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>
                                    Role Distribution
                                </h2>
                                <p className={styles.cardDescription}>
                                    Current users grouped by application role.
                                </p>
                            </div>
                        </div>
                        <div className={styles.chartContainer}>
                            {roleStatisticsData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={260}>
                                    <PieChart>
                                        <Pie
                                            data={roleStatisticsData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={58}
                                            outerRadius={86}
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
                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>
                                Feedback Moderation Overview
                            </h2>
                            <Link
                                to="/admin/approve-feedback"
                                className={styles.quickActionLabel}
                            >
                                Open queue <FiArrowRight />
                            </Link>
                        </div>
                        <div className={styles.storageContent}>
                            <div className={styles.queueStatBlock}>
                                <div className={styles.queueNumberWrapper}>
                                    <div
                                        className={styles.queueIndicator}
                                        style={{ backgroundColor: '#f59e0b' }}
                                    />
                                    {/* Phân tách riêng con số ra để CSS làm to */}
                                    <span className={styles.queueValue}>
                                        {formatNumber(pendingFeedbackCount)}
                                    </span>
                                </div>
                                <span className={styles.queueLabel}>
                                    Pending Item{pendingFeedbackCount !== 1 ? 's' : ''}
                                </span>
                            </div>
                            
                            <div className={styles.storageWarning}>
                                <FiShield />
                                <span>
                                    {pendingFeedbackCount === null
                                        ? 'Pending feedback data is currently unavailable.'
                                        : 'Pending feedback items are ready for admin review.'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>
                                    Authentication Summary
                                </h2>
                                <p className={styles.cardDescription}>
                                    Account state counts from the admin user
                                    summary.
                                </p>
                            </div>
                            <span className={styles.quickActionLabel}>
                                Snapshot {formatRelativeTime(lastRequestedAt)}
                            </span>
                        </div>
                        {usersSummary ? (
                            <div className={styles.accountSummaryGrid}>
                                {[
                                    [
                                        'Active',
                                        usersSummary.totals.active_users,
                                    ],
                                    [
                                        'Inactive',
                                        usersSummary.totals.inactive_users,
                                    ],
                                    [
                                        'Suspended',
                                        usersSummary.totals.suspended_users,
                                    ],
                                    [
                                        'Locked',
                                        usersSummary.totals.locked_users,
                                    ],
                                ].map(([label, value]) => (
                                    <div
                                        key={label as string}
                                        className={styles.accountSummaryItem}
                                    >
                                        <span>{label}</span>
                                        <strong>
                                            {formatNumber(
                                                value as number | null
                                            )}
                                        </strong>
                                    </div>
                                ))}
                                <div className={styles.accountSummarySource}>
                                    Source: {usersSummary.source}
                                </div>
                            </div>
                        ) : (
                            <div className={styles.emptyBlock}>
                                <FiUserCheck />
                                <span>
                                    User account summary is not currently
                                    available.
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
