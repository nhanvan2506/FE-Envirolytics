import React from 'react';
import type {
    AdminDashboardDependencyEntry,
    AdminDashboardServiceManagementEntry,
} from '../../../types/adminDashboard';
import {
    buildDependencyMetadataEntries,
    formatDateTime,
    formatLatency,
    formatNumber,
    formatUptime,
    getServiceLabel,
    getStatusLabel,
    toTitleCase,
} from '../pages/adminDashboardPageUtils';
import sharedStyles from './AdminShared.module.css';
import StatusBadge from './StatusBadge';

interface ServicesDataGridProps {
    services: AdminDashboardServiceManagementEntry[];
    updatingServiceName?: string | null;
    onToggleServiceStatus?: (
        service: AdminDashboardServiceManagementEntry
    ) => void;
    onUpdateRateLimit?: (service: AdminDashboardServiceManagementEntry) => void;
}

const getControlActionLabel = (
    service: AdminDashboardServiceManagementEntry
): string => {
    const actions = [
        service.control_actions.enable,
        service.control_actions.disable,
        service.control_actions.rate_limit,
        service.control_actions.maintenance,
    ];
    const backendAdvertisesSupport =
        service.control_actions.supported ||
        actions.some(
            (action) => action.available || action.status !== 'unknown'
        );

    if (service.control_actions.supported) {
        return service.admin_control.is_enabled ? 'Enabled' : 'Disabled';
    }

    if (backendAdvertisesSupport) {
        return 'Planned';
    }

    return 'Read only';
};

const formatErrorRate = (value: number | null): string => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return 'Not reported';
    }

    return `${(value * 100).toFixed(2)}%`;
};

const getIssueMessages = (
    service: AdminDashboardServiceManagementEntry
): string[] => {
    return [
        ...service.issues.errors.map((issue) => issue.message),
        ...service.issues.warnings.map((issue) => issue.message),
    ];
};

const getDependencyTotals = (service: AdminDashboardServiceManagementEntry) => {
    const reportedDependencyCount = service.health_dependencies.length;
    const fallbackDependencyCount = service.control_actions.dependency_count;
    const dependencyCount =
        reportedDependencyCount > 0
            ? reportedDependencyCount
            : fallbackDependencyCount > 0
              ? fallbackDependencyCount
              : null;

    const healthyDependencyCount =
        reportedDependencyCount > 0
            ? service.health_dependencies.filter((dependency) => {
                  return (
                      dependency.status === 'healthy' ||
                      dependency.status === 'available'
                  );
              }).length
            : dependencyCount !== null
              ? service.control_actions.healthy_dependency_count
              : null;

    return {
        dependencyCount,
        healthyDependencyCount,
    };
};

const formatReplicaSummary = (
    service: AdminDashboardServiceManagementEntry
): string => {
    const { ready, desired } = service.replicas;

    if (ready === null && desired === null) {
        return 'Not reported';
    }

    if (ready !== null && desired !== null) {
        return `${formatNumber(ready)}/${formatNumber(desired)}`;
    }

    if (ready !== null) {
        return `${formatNumber(ready)} ready`;
    }

    return `${formatNumber(desired)} desired`;
};

const formatReplicaDetail = (
    service: AdminDashboardServiceManagementEntry
): string => {
    const { ready, desired } = service.replicas;

    if (ready === null && desired === null) {
        return 'Replica telemetry is not reported by the current backend payload.';
    }

    if (ready !== null && desired !== null) {
        return `${formatNumber(ready)} ready of ${formatNumber(desired)} desired replicas`;
    }

    if (ready !== null) {
        return `${formatNumber(ready)} ready replicas reported`;
    }

    return `${formatNumber(desired)} desired replicas reported`;
};

const renderDependencyDetails = (
    dependencies: AdminDashboardDependencyEntry[]
): React.ReactNode => {
    if (dependencies.length === 0) {
        return (
            <span className={sharedStyles.subduedValue}>
                Dependency telemetry is not reported by the current backend
                payload.
            </span>
        );
    }

    return (
        <ul className={sharedStyles.detailList}>
            {dependencies.map((dependency) => {
                const metadataEntries =
                    buildDependencyMetadataEntries(dependency);

                return (
                    <li key={`${dependency.name}-${dependency.status}`}>
                        <div>
                            <strong className={sharedStyles.detailItemTitle}>
                                {toTitleCase(dependency.name)}
                            </strong>
                            <span className={sharedStyles.detailItemMeta}>
                                Latency: {formatLatency(dependency.latency_ms)}
                            </span>
                            {metadataEntries.map(([label, value]) => (
                                <span
                                    key={`${dependency.name}-${label}`}
                                    className={sharedStyles.detailItemMeta}
                                >
                                    {label}: {value}
                                </span>
                            ))}
                            {dependency.error ? (
                                <span className={sharedStyles.detailItemMeta}>
                                    {dependency.error}
                                </span>
                            ) : null}
                        </div>
                        <StatusBadge status={dependency.status} />
                    </li>
                );
            })}
        </ul>
    );
};

const ServicesDataGrid: React.FC<ServicesDataGridProps> = ({
    services,
    updatingServiceName = null,
    onToggleServiceStatus,
    onUpdateRateLimit,
}) => {
    if (services.length === 0) {
        return (
            <div className={sharedStyles.emptyFilterState}>
                No managed services are currently available.
            </div>
        );
    }

    return (
        <div className={sharedStyles.servicesGridWrapper}>
            <table className={sharedStyles.servicesTable}>
                <thead>
                    <tr>
                        <th scope="col">Service Name</th>
                        <th scope="col">Runtime Health</th>
                        <th scope="col">Dependencies Health</th>
                        <th scope="col">Replicas</th>
                        <th scope="col">Uptime</th>
                        <th scope="col">Response Time</th>
                        <th scope="col">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {services.map((service) => {
                        const issueMessages = getIssueMessages(service);
                        const { dependencyCount, healthyDependencyCount } =
                            getDependencyTotals(service);

                        const isUpdating =
                            updatingServiceName === service.service_name;

                        return (
                            <tr key={service.service_name}>
                                <td>
                                    <div
                                        className={
                                            sharedStyles.serviceCellTitle
                                        }
                                    >
                                        {getServiceLabel(service.service_name)}
                                    </div>
                                    <div
                                        className={sharedStyles.serviceCellMeta}
                                    >
                                        {service.service_domain}
                                    </div>
                                </td>
                                <td>
                                    <StatusBadge status={service.status} />
                                    <div
                                        className={
                                            sharedStyles.dependencySummary
                                        }
                                    >
                                        Reachability:{' '}
                                        {getStatusLabel(service.availability)}
                                    </div>
                                </td>
                                <td>
                                    <StatusBadge
                                        status={service.health_dependency_state}
                                    />
                                    <div
                                        className={
                                            sharedStyles.dependencySummary
                                        }
                                    >
                                        {dependencyCount === null ||
                                        healthyDependencyCount === null
                                            ? 'Dependency checks not reported'
                                            : `${formatNumber(healthyDependencyCount)}/${formatNumber(dependencyCount)} healthy checks`}
                                    </div>
                                    <details
                                        className={sharedStyles.disclosure}
                                    >
                                        <summary>Dependency details</summary>
                                        <div
                                            className={
                                                sharedStyles.disclosureBody
                                            }
                                        >
                                            {renderDependencyDetails(
                                                service.health_dependencies
                                            )}
                                        </div>
                                    </details>
                                </td>
                                <td>
                                    <span className={sharedStyles.latencyValue}>
                                        {formatReplicaSummary(service)}
                                    </span>
                                    <div
                                        className={sharedStyles.serviceCellMeta}
                                    >
                                        {formatReplicaDetail(service)}
                                    </div>
                                </td>
                                <td>
                                    <span className={sharedStyles.latencyValue}>
                                        {formatUptime(
                                            service.uptime.uptime_seconds,
                                            'Unavailable'
                                        )}
                                    </span>
                                    <div
                                        className={sharedStyles.serviceCellMeta}
                                    >
                                        Since{' '}
                                        {formatDateTime(
                                            service.uptime.started_at
                                        )}
                                    </div>
                                </td>
                                <td>
                                    <span className={sharedStyles.latencyValue}>
                                        {formatLatency(service.latency_ms)}
                                    </span>
                                </td>
                                <td className={sharedStyles.notesCell}>
                                    <div className={sharedStyles.filterActions}>
                                        <button
                                            type="button"
                                            className={
                                                sharedStyles.filterButton
                                            }
                                            disabled={
                                                isUpdating ||
                                                !service.control_actions
                                                    .supported ||
                                                !onToggleServiceStatus
                                            }
                                            onClick={() => {
                                                onToggleServiceStatus?.(
                                                    service
                                                );
                                            }}
                                        >
                                            {service.admin_control.is_enabled
                                                ? 'Disable'
                                                : 'Enable'}
                                        </button>
                                        <button
                                            type="button"
                                            className={
                                                sharedStyles.filterButton
                                            }
                                            disabled={
                                                isUpdating ||
                                                !service.control_actions
                                                    .rate_limit.available ||
                                                !onUpdateRateLimit
                                            }
                                            onClick={() => {
                                                onUpdateRateLimit?.(service);
                                            }}
                                        >
                                            Rate limit
                                        </button>
                                    </div>
                                    <span className={sharedStyles.italicNote}>
                                        {getControlActionLabel(service)}
                                    </span>
                                    {issueMessages.length > 0 ? (
                                        <span
                                            className={sharedStyles.inlineNotes}
                                        >
                                            {issueMessages.join(' • ')}
                                        </span>
                                    ) : null}
                                    <details
                                        className={sharedStyles.disclosure}
                                    >
                                        <summary>Service details</summary>
                                        <div
                                            className={
                                                sharedStyles.disclosureBody
                                            }
                                        >
                                            <div
                                                className={
                                                    sharedStyles.detailStack
                                                }
                                            >
                                                <div
                                                    className={
                                                        sharedStyles.detailGrid
                                                    }
                                                >
                                                    <div
                                                        className={
                                                            sharedStyles.detailItem
                                                        }
                                                    >
                                                        <strong
                                                            className={
                                                                sharedStyles.detailItemTitle
                                                            }
                                                        >
                                                            Last updated
                                                        </strong>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            {formatDateTime(
                                                                service.last_updated_at
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className={
                                                            sharedStyles.detailItem
                                                        }
                                                    >
                                                        <strong
                                                            className={
                                                                sharedStyles.detailItemTitle
                                                            }
                                                        >
                                                            Upstream fetched
                                                        </strong>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            {formatDateTime(
                                                                service.upstream
                                                                    .fetched_at
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className={
                                                            sharedStyles.detailItem
                                                        }
                                                    >
                                                        <strong
                                                            className={
                                                                sharedStyles.detailItemTitle
                                                            }
                                                        >
                                                            Upstream generated
                                                        </strong>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            {formatDateTime(
                                                                service.upstream
                                                                    .reported_generated_at
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className={
                                                            sharedStyles.detailItem
                                                        }
                                                    >
                                                        <strong
                                                            className={
                                                                sharedStyles.detailItemTitle
                                                            }
                                                        >
                                                            Error rate
                                                        </strong>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            {formatErrorRate(
                                                                service
                                                                    .error_rate
                                                                    .error_rate
                                                            )}
                                                        </span>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            Window:{' '}
                                                            {
                                                                service
                                                                    .error_rate
                                                                    .window
                                                            }
                                                        </span>
                                                    </div>
                                                    <div
                                                        className={
                                                            sharedStyles.detailItem
                                                        }
                                                    >
                                                        <strong
                                                            className={
                                                                sharedStyles.detailItemTitle
                                                            }
                                                        >
                                                            Rate limit
                                                        </strong>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            {service
                                                                .admin_control
                                                                .rate_limit_per_minute ===
                                                            null
                                                                ? 'Unlimited'
                                                                : `${formatNumber(service.admin_control.rate_limit_per_minute)} requests/minute`}
                                                        </span>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            Updated:{' '}
                                                            {formatDateTime(
                                                                service
                                                                    .admin_control
                                                                    .updated_at
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className={
                                                            sharedStyles.detailItem
                                                        }
                                                    >
                                                        <strong
                                                            className={
                                                                sharedStyles.detailItemTitle
                                                            }
                                                        >
                                                            Source
                                                        </strong>
                                                        <span
                                                            className={
                                                                sharedStyles.detailItemMeta
                                                            }
                                                        >
                                                            {toTitleCase(
                                                                service.upstream
                                                                    .source
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </details>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default ServicesDataGrid;
