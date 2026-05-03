import type { AdminDashboardPipelineEntry } from '../../../types/adminDashboard';

const NON_MONITORED_ACTIVITY_SOURCES = new Set([
    'campaign_domain_tables_and_audit_logs',
    'feedback_domain_tables_and_audit_logs',
    'feedback_domain_tables',
]);

const READ_ONLY_DOMAIN_AGGREGATES = new Set(['campaign', 'feedback']);

export const hasMonitoredActivitySemantics = (
    pipeline: AdminDashboardPipelineEntry
): boolean => {
    const freshnessSource = pipeline.data_freshness.source.toLowerCase();
    const serviceDomain = pipeline.service_domain.toLowerCase();
    const pipelineDomain = pipeline.pipeline_domain.toLowerCase();

    if (NON_MONITORED_ACTIVITY_SOURCES.has(freshnessSource)) {
        return false;
    }

    return !(
        READ_ONLY_DOMAIN_AGGREGATES.has(serviceDomain) ||
        READ_ONLY_DOMAIN_AGGREGATES.has(pipelineDomain)
    );
};
