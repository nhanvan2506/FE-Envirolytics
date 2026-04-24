import type { AdminDashboardIssue } from '../../../types/adminDashboard';
import { getServiceLabel, toTitleCase } from '../pages/adminDashboardPageUtils';

const TELEMETRY_CONFIGURATION_FRAGMENT = 'telemetry is not configured';

export interface GroupedIssue {
    key: string;
    summary: string;
    count: number;
    details: string[];
}

const getIssueKey = (issue: AdminDashboardIssue): string => {
    return [
        issue.code,
        issue.message,
        issue.service_name ?? '',
        issue.pipeline_key ?? '',
        issue.field ?? '',
        issue.details ?? '',
    ].join('|');
};

const formatIssueDetail = (issue: AdminDashboardIssue): string => {
    const prefixes = [
        issue.service_name ? getServiceLabel(issue.service_name) : null,
        issue.pipeline_key ? toTitleCase(issue.pipeline_key) : null,
    ].filter(Boolean);
    const detail = issue.details ? ` (${issue.details})` : '';
    const prefix = prefixes.length > 0 ? `${prefixes.join(' • ')}: ` : '';

    return `${prefix}${issue.message}${detail}`;
};

const isTelemetryConfigurationIssue = (issue: AdminDashboardIssue): boolean => {
    return issue.message
        .toLowerCase()
        .includes(TELEMETRY_CONFIGURATION_FRAGMENT);
};

export const groupIssues = (issues: AdminDashboardIssue[]): GroupedIssue[] => {
    const uniqueIssues = Array.from(
        new Map(issues.map((issue) => [getIssueKey(issue), issue])).values()
    );
    const telemetryIssues = uniqueIssues.filter(isTelemetryConfigurationIssue);
    const groupedIssues: GroupedIssue[] = [];

    if (telemetryIssues.length > 0) {
        const affectedServices = Array.from(
            new Set(
                telemetryIssues.map((issue) =>
                    issue.service_name
                        ? getServiceLabel(issue.service_name)
                        : formatIssueDetail(issue)
                )
            )
        ).sort((left, right) => left.localeCompare(right));

        groupedIssues.push({
            key: 'missing-telemetry-configuration',
            summary: `${affectedServices.length} services are missing telemetry configuration`,
            count: affectedServices.length,
            details: affectedServices.map(
                (serviceLabel) => `${serviceLabel}: telemetry is not configured`
            ),
        });
    }

    const remainingIssues = uniqueIssues.filter(
        (issue) => !isTelemetryConfigurationIssue(issue)
    );
    const regularGroups = new Map<string, GroupedIssue>();

    remainingIssues.forEach((issue) => {
        const detail = formatIssueDetail(issue);
        const existingGroup = regularGroups.get(detail);

        if (existingGroup) {
            existingGroup.count += 1;
            return;
        }

        regularGroups.set(detail, {
            key: detail,
            summary: detail,
            count: 1,
            details: [detail],
        });
    });

    return [...groupedIssues, ...regularGroups.values()];
};
