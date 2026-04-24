import React from 'react';
import type {
    AdminDashboardDependencyEntry,
    AdminDashboardServiceManagementEntry,
} from '../../../types/adminDashboard';
import {
    formatDateTime,
    formatLatency,
    formatNumber,
    formatUptime,
    getServiceLabel,
    toTitleCase,
} from '../pages/adminDashboardPageUtils';
import sharedStyles from './AdminShared.module.css';
import StatusBadge from './StatusBadge';

interface ServicesDataGridProps {
    services: AdminDashboardServiceManagementEntry[];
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

    if (backendAdvertisesSupport) {
        return 'Planned';
    }

    return 'Read only';
};

const formatErrorRate = (value: number | null): string => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return 'Planned';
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

const renderDependencyDetails = (
    dependencies: AdminDashboardDependencyEntry[]
): React.ReactNode => {
    if (dependencies.length === 0) {
        return (
            <span className={sharedStyles.subduedValue}>
                No dependency telemetry is currently reported.
            </span>
        );
    }

    return (
        <ul className={sharedStyles.detailList}>
            {dependencies.map((dependency) => (
                <li key={`${dependency.name}-${dependency.status}`}>
                    <div>
                        <strong className={sharedStyles.detailItemTitle}>
                            {toTitleCase(dependency.name)}
                        </strong>
                        <span className={sharedStyles.detailItemMeta}>
                            Latency: {formatLatency(dependency.latency_ms)}
                        </span>
                        {dependency.error ? (
                            <span className={sharedStyles.detailItemMeta}>
                                {dependency.error}
                            </span>
                        ) : null}
                    </div>
                    <StatusBadge status={dependency.status} />
                </li>
            ))}
        </ul>
    );
};

const ServicesDataGrid: React.FC<ServicesDataGridProps> = ({ services }) => {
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
                        <th scope="col">Status</th>
                        <th scope="col">Uptime</th>
                        <th scope="col">Response Time</th>
                        <th scope="col">Dependencies</th>
                        <th scope="col">Error Rate</th>
                        <th scope="col">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {services.map((service) => {
                        const issueMessages = getIssueMessages(service);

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
                                    <StatusBadge
                                        status={service.availability}
                                    />
                                    <div
                                        className={
                                            sharedStyles.dependencySummary
                                        }
                                    >
                                        Health: {toTitleCase(service.status)}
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
                                <td>
                                    <StatusBadge
                                        status={service.health_dependency_state}
                                    />
                                    <div
                                        className={
                                            sharedStyles.dependencySummary
                                        }
                                    >
                                        {formatNumber(
                                            service.control_actions
                                                .healthy_dependency_count
                                        )}
                                        /
                                        {formatNumber(
                                            service.control_actions
                                                .dependency_count
                                        )}{' '}
                                        dependencies healthy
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
                                        {formatErrorRate(
                                            service.error_rate.error_rate
                                        )}
                                    </span>
                                    <div
                                        className={sharedStyles.serviceCellMeta}
                                    >
                                        Window: {service.error_rate.window}
                                    </div>
                                </td>
                                <td className={sharedStyles.notesCell}>
                                    <div className={sharedStyles.filterActions}>
                                        <button
                                            type="button"
                                            className={
                                                sharedStyles.filterButton
                                            }
                                            disabled
                                        >
                                            Maintenance
                                        </button>
                                        <button
                                            type="button"
                                            className={
                                                sharedStyles.filterButton
                                            }
                                            disabled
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
