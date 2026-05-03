export type AuditServiceName =
    | 'auth-service'
    | 'campaign-service'
    | 'feedback-service'
    | 'weather-service';

export type AuditServiceFilterValue = 'all' | AuditServiceName;

export interface AuditLogApiRecord {
    id: string;
    service_name?: string | null;
    actor_id?: string | null;
    actor_email?: string | null;
    action_code: string;
    target_entity: string;
    target_id?: string | null;
    target_email?: string | null;
    changes_json?: Record<string, unknown> | null;
    ip_address?: string | null;
    created_at: string;
}

export interface AuditLogsOverview {
    status: string;
    total_logs: number | null;
    returned_logs: number | null;
    source_count: number | null;
    available_source_count: number | null;
    unavailable_source_count: number | null;
    latest_log_at: string | null;
    duplicate_logs_removed?: number | null;
}

export interface AuditLogActivityOverview {
    total_logs: number | null;
    login_success_logs: number | null;
    login_failure_logs: number | null;
    logout_logs: number | null;
    latest_log_at: string | null;
    latest_login_activity_at: string | null;
}

export interface AuditLogIssue {
    code: string;
    message: string;
    service_name: string | null;
    details: string | null;
}

export interface AuditLogsSource {
    service_name: string;
    service_domain: string | null;
    available: boolean;
    status: string;
    latency_ms: number | null;
    fetched_at: string | null;
    source: string | null;
    error: string | null;
}

export interface AdminLogsSummary {
    status: string;
    audit_overview: AuditLogActivityOverview;
    centralized_overview: AuditLogsOverview;
    sources: AuditLogsSource[];
    unavailable_services: AuditServiceName[];
    issues: {
        errors: AuditLogIssue[];
        warnings: AuditLogIssue[];
    };
    generated_at: string | null;
    stale_after: string | null;
    partial_data: boolean;
    unavailable_dependencies: string[];
}

export interface CentralizedAuditLog {
    id: string;
    service_name: AuditServiceName;
    original_service_name: string;
    actor_id: string | null;
    actorLabel: string;
    actor_email: string | null;
    action_code: string;
    actionLabel: string;
    target_entity: string;
    target_id: string | null;
    target_email: string | null;
    changes_json: Record<string, unknown>;
    payloadSummary: string;
    ip_address: string | null;
    created_at: string;
    createdAtTimestamp: number;
    serviceLabel: string;
}

export type AuditLogDateRangeMode = 'latest' | 'custom';

export interface AuditLogFilters {
    actorQuery: string;
    actionQuery: string;
    serviceName: AuditServiceFilterValue;
    createdFrom: string;
    createdTo: string;
    dateRangeMode: AuditLogDateRangeMode;
}

export interface FetchCentralizedAuditLogsResult {
    records: CentralizedAuditLog[];
    unavailableServices: AuditServiceName[];
    overview: AuditLogsOverview;
    generatedAt: string | null;
    summary: AdminLogsSummary;
}
