import React, { useMemo } from 'react';
import { FiAlertCircle } from 'react-icons/fi';
import type { AdminDashboardIssue } from '../../../types/adminDashboard';
import sharedStyles from './AdminShared.module.css';
import { groupIssues } from './systemAlertBannerUtils';

interface SystemAlertBannerProps {
    issues: AdminDashboardIssue[];
}

const SystemAlertBanner: React.FC<SystemAlertBannerProps> = ({ issues }) => {
    const groupedIssues = useMemo(() => groupIssues(issues), [issues]);

    if (groupedIssues.length === 0) {
        return null;
    }

    return (
        <section
            className={sharedStyles.alertBanner}
            aria-label="System alerts"
        >
            <div className={sharedStyles.alertHeader}>
                <FiAlertCircle
                    className={sharedStyles.alertHeaderIcon}
                    aria-hidden="true"
                />
                <div>
                    <h2>System alerts</h2>
                    <p>
                        Repeated warnings are grouped to surface the
                        highest-signal issues first.
                    </p>
                </div>
            </div>

            <div className={sharedStyles.alertGroupList}>
                {groupedIssues.map((group) => {
                    if (group.details.length > 1) {
                        return (
                            <details
                                key={group.key}
                                className={sharedStyles.alertDisclosure}
                            >
                                <summary>
                                    <span>{group.summary}</span>
                                    <span className={sharedStyles.alertCount}>
                                        {group.count}
                                    </span>
                                </summary>
                                <div
                                    className={sharedStyles.alertDisclosureBody}
                                >
                                    <ul
                                        className={sharedStyles.alertDetailList}
                                    >
                                        {group.details.map((detail) => (
                                            <li
                                                key={`${group.key}-${detail}`}
                                                className={
                                                    sharedStyles.alertDetailItem
                                                }
                                            >
                                                <div>
                                                    <strong>{detail}</strong>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </details>
                        );
                    }

                    return (
                        <div
                            key={group.key}
                            className={sharedStyles.alertGroup}
                        >
                            <div className={sharedStyles.alertSummaryRow}>
                                <span className={sharedStyles.alertSummaryText}>
                                    {group.summary}
                                </span>
                                {group.count > 1 ? (
                                    <span className={sharedStyles.alertCount}>
                                        {group.count}
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
};

export default SystemAlertBanner;
