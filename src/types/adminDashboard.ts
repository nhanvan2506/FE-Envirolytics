export type AdminDashboardStatus =
    | 'healthy'
    | 'degraded'
    | 'unhealthy'
    | 'unknown';

export type AdminServiceName =
    | 'auth-service'
    | 'campaign-service'
    | 'feedback-service'
    | 'forecast-service'
    | 'solutions-service'
    | 'weather-service'
    | string;

export type AdminServiceDomain =
    | 'auth'
    | 'campaign'
    | 'feedback'
    | 'forecast'
    | 'solutions'
    | 'weather'
    | string;

export type AdminDashboardMetadataValue = string | number | boolean | null;

export interface AdminDashboardIssue {
    code: string;
    message: string;
    service_name?: string | null;
    pipeline_key?: string | null;
    field?: string | null;
    details?: string | null;
}

export interface AdminDashboardMonitoringIssues {
    errors: AdminDashboardIssue[];
    warnings: AdminDashboardIssue[];
}

export interface AdminDashboardOverview {
    status: AdminDashboardStatus;
    service_count: number | null;
    available_service_count: number | null;
    unavailable_service_count: number | null;
}

export interface AdminDashboardServiceDependency {
    status: string;
    latency_ms: number | null;
    error?: string;
    metadata: Record<string, AdminDashboardMetadataValue>;
}

export interface AdminDashboardDependencyEntry extends AdminDashboardServiceDependency {
    name: string;
}

export interface AdminMonitoringServiceIdentity {
    service_name: string;
    service_domain: string;
    service_version: string | null;
}

export interface AdminMonitoringHealth {
    status: string;
    dependencies?: Record<string, AdminDashboardServiceDependency>;
}

export interface AdminDashboardAuthDomainCounts {
    users: number | null;
    active_users: number | null;
    admins: number | null;
    local_government_users: number | null;
    civilians: number | null;
    audit_logs: number | null;
}

export interface AdminDashboardAuditOverview {
    total_logs: number | null;
    login_success_logs: number | null;
    login_failure_logs: number | null;
    logout_logs: number | null;
    latest_log_at: string | null;
    latest_login_activity_at: string | null;
}

export interface OnlineUsersByRole {
    admin: number | null;
    local_government: number | null;
    civilian: number | null;
}

export interface AdminDashboardOnlineUsers {
    status: string;
    activity_window_minutes: number | null;
    approximate_online_users: number | null;
    users_by_role: OnlineUsersByRole;
    estimated_from: string;
    confidence: string;
    latest_activity_at: string | null;
}

export interface AuthActionMetrics {
    login_success_count: number | null;
    login_failure_count: number | null;
    logout_count: number | null;
    user_create_count: number | null;
    user_update_count: number | null;
    profile_update_count: number | null;
    user_delete_count: number | null;
    avatar_update_count: number | null;
}

export interface UsageMetricsWindow {
    started_at: string | null;
    ended_at: string | null;
    authentication: AuthActionMetrics;
}

export interface UsageMetricsTotals {
    total_users: number | null;
    active_users: number | null;
    admin_users: number | null;
    local_government_users: number | null;
    civilian_users: number | null;
    audit_logs: number | null;
}

export interface AdminDashboardUsageMetrics {
    status: string;
    service_domain: string;
    source: string;
    windows: Record<string, UsageMetricsWindow>;
    totals: UsageMetricsTotals;
}

export interface LoginSummaryWindow {
    started_at: string | null;
    ended_at: string | null;
    success_count: number | null;
    failure_count: number | null;
    total_attempts: number | null;
    success_rate: number | null;
    failure_rate: number | null;
}

export interface AdminDashboardLoginSummary {
    status: string;
    source: string;
    windows: Record<string, LoginSummaryWindow>;
    latest_success_at: string | null;
    latest_failure_at: string | null;
}

export interface SecurityAlertEntity {
    ip_address?: string;
    identity?: string;
    failure_count?: number;
    latest_detected_at?: string | null;
    locked_account_count?: number;
}

export interface SecurityAlertRecord {
    code: string;
    severity: 'critical' | 'high' | 'medium' | 'low' | string;
    status: string;
    window_minutes: number | null;
    threshold: number | null;
    affected_entities: SecurityAlertEntity[];
    detected_at: string | null;
}

export interface SecurityAlertCountsBySeverity {
    critical: number | null;
    high: number | null;
    medium: number | null;
    low: number | null;
}

export interface AdminDashboardSecurityAlerts {
    status: string;
    source: string;
    window_minutes: number | null;
    thresholds: {
        login_failure_burst_count: number | null;
    };
    total_open_alerts: number | null;
    counts_by_severity: SecurityAlertCountsBySeverity;
    recent_alerts: SecurityAlertRecord[];
    latest_security_event_at: string | null;
}

export interface SnapshotMetadata {
    available: boolean;
    snapshot_key: string;
    window_label: string;
    generated_at: string | null;
    coverage_started_at: string | null;
    coverage_ended_at: string | null;
    source: string;
    is_stale: boolean | null;
}

export interface RequestMetricsPlaceholder {
    status: string;
    source: string;
    window: string;
    total_requests: number | null;
    request_rate_per_minute: number | null;
    notes: string[];
}

export interface ErrorMetricsPlaceholder {
    status: string;
    source: string;
    window: string;
    total_errors: number | null;
    error_rate: number | null;
    top_error_codes: string[];
    notes: string[];
}

export interface ServiceUptimeInfo {
    uptime_seconds: number | null;
    started_at: string | null;
    source: string;
}

export interface ServiceErrorRate {
    status: string;
    window: string;
    total_errors: number | null;
    error_rate: number | null;
    source: string;
}

export interface PipelineDataFreshness {
    status: string;
    last_sync_at: string | null;
    age_seconds: number | null;
    is_stale: boolean | null;
    stale_threshold_seconds: number | null;
    source: string;
}

export interface PipelineIngestionSummary {
    status: string;
    total_records_ingested: number | null;
    recent_ingestion_count: number | null;
    recent_received_count: number | null;
    recent_failed_record_count: number | null;
    recent_job_count: number | null;
    activity_window_hours: number | null;
    window_started_at: string | null;
    window_ended_at: string | null;
    latest_job_at: string | null;
    source: string;
}

export interface PipelineQualitySummary {
    status: string;
    total_flagged_records: number | null;
    flagged_records_by_type: Record<string, number | null>;
    quality_flags_by_value: Record<string, number | null>;
    records_missing_quality_flag: number | null;
    source: string;
}

export interface PipelineStageNode {
    stage_key: string;
    stage_label: string;
    stage_type: 'source' | 'processor' | 'sink';
    status: string;
}

export interface AdminDashboardAnalytics {
    status: string;
    snapshot: SnapshotMetadata;
    online_users: AdminDashboardOnlineUsers;
    usage_metrics: AdminDashboardUsageMetrics;
    login_summary: AdminDashboardLoginSummary;
    security_alerts: AdminDashboardSecurityAlerts;
    request_metrics: RequestMetricsPlaceholder;
    error_metrics: ErrorMetricsPlaceholder;
    warnings: AdminDashboardIssue[];
}

export interface AdminMonitoringSummary {
    service_name?: string;
    service_identity?: AdminMonitoringServiceIdentity;
    status?: string;
    health?: AdminMonitoringHealth;
    uptime?: ServiceUptimeInfo;
    usage_counters?: Record<string, number | null>;
    domain_counts?: Record<string, Record<string, number | null>>;
    auth_domain_counts?: AdminDashboardAuthDomainCounts;
    audit_overview?: AdminDashboardAuditOverview;
    analytics?: AdminDashboardAnalytics;
    issues?: AdminDashboardMonitoringIssues;
    last_updated_at?: string | null;
    generated_at?: string | null;
}

export interface AdminDashboardRemoteError {
    code?: string;
    message?: string;
    http_status?: number;
    details?: string;
}

export interface AdminDashboardServiceEntry {
    service_name: AdminServiceName;
    service_domain: AdminServiceDomain;
    available: boolean;
    status: string;
    summary: AdminMonitoringSummary | null;
    error: AdminDashboardRemoteError | null;
    latency_ms: number | null;
    fetched_at: string | null;
    source: string;
}

export interface AdminDashboardEnvelope {
    status: string;
    generated_at: string | null;
    stale_after: string | null;
    partial_data: boolean;
    unavailable_dependencies: string[];
    issues: AdminDashboardMonitoringIssues;
}

export interface AdminDashboardSummaryResponse extends AdminDashboardEnvelope {
    overview: AdminDashboardOverview;
    services: Record<string, AdminDashboardServiceEntry>;
    auth_domain_counts: AdminDashboardAuthDomainCounts;
    audit_overview: AdminDashboardAuditOverview;
    analytics: AdminDashboardAnalytics;
}

export interface AdminDashboardUpstreamReference {
    service_name: string;
    service_domain: string;
    available: boolean;
    status: string;
    latency_ms: number | null;
    fetched_at: string | null;
    reported_generated_at: string | null;
    reported_last_updated_at: string | null;
    source: string;
    error: AdminDashboardRemoteError | null;
}

export interface AdminDashboardPipelineObservedMetric {
    key: string;
    label: string;
    kind: string;
    value: AdminDashboardMetadataValue;
    availability: string;
    source: string;
}

export interface AdminDashboardPipelineTelemetry {
    status: string;
    source: string;
    metric_count: number | null;
    available_metric_count: number | null;
    unavailable_metric_count: number | null;
    last_updated_at: string | null;
    reported_generated_at: string | null;
}

export interface AdminDashboardPipelineFreshness {
    availability: string;
    last_updated_at: string | null;
    reported_generated_at: string | null;
}

export interface AdminDashboardPipelineControlPlane {
    remediation_actions_available: boolean;
    status: string;
    reason?: string;
}

export interface AdminDashboardPipelineEntry {
    pipeline_key: string;
    pipeline_name: string;
    pipeline_domain: string;
    description: string;
    service_name: string;
    service_domain: string;
    availability: string;
    status: string;
    freshness: AdminDashboardPipelineFreshness;
    data_freshness: PipelineDataFreshness;
    ingestion_summary: PipelineIngestionSummary;
    quality_summary: PipelineQualitySummary;
    pipeline_stages: PipelineStageNode[];
    observed_metrics: AdminDashboardPipelineObservedMetric[];
    telemetry: AdminDashboardPipelineTelemetry;
    control_plane: AdminDashboardPipelineControlPlane;
    issues: AdminDashboardMonitoringIssues;
    upstream: AdminDashboardUpstreamReference;
}

export interface AdminDashboardPipelineOverview {
    status: string;
    pipeline_count: number | null;
    available_pipeline_count: number | null;
    degraded_pipeline_count: number | null;
    unavailable_pipeline_count: number | null;
    unknown_pipeline_count: number | null;
}

export interface AdminDashboardPipelineMonitoringResponse extends AdminDashboardEnvelope {
    overview: AdminDashboardPipelineOverview;
    pipelines: AdminDashboardPipelineEntry[];
}

export interface AdminDashboardServiceActionState {
    available: boolean;
    status: string;
    reason?: string | null;
}

export interface AdminDashboardServiceAdminControl {
    is_enabled: boolean;
    rate_limit_per_minute: number | null;
    updated_at: string | null;
    updated_by: string | null;
}

export interface AdminDashboardServiceControlActions {
    supported: boolean;
    source: string;
    service_available: boolean;
    dependency_count: number;
    healthy_dependency_count: number;
    enable: AdminDashboardServiceActionState;
    disable: AdminDashboardServiceActionState;
    rate_limit: AdminDashboardServiceActionState;
    maintenance: AdminDashboardServiceActionState;
}

export interface AdminDashboardServiceReplicas {
    ready: number | null;
    desired: number | null;
}

export interface AdminDashboardServiceManagementEntry {
    service_name: string;
    service_domain: string;
    availability: string;
    status: string;
    latency_ms: number | null;
    last_updated_at: string | null;
    generated_at: string | null;
    uptime: ServiceUptimeInfo;
    error_rate: ServiceErrorRate;
    health_dependency_state: string;
    health_dependencies: AdminDashboardDependencyEntry[];
    replicas: AdminDashboardServiceReplicas;
    admin_control: AdminDashboardServiceAdminControl;
    control_actions: AdminDashboardServiceControlActions;
    issues: AdminDashboardMonitoringIssues;
    upstream: AdminDashboardUpstreamReference;
}

export interface AdminDashboardServiceManagementOverview {
    status: string;
    service_count: number | null;
    available_service_count: number | null;
    degraded_service_count: number | null;
    unavailable_service_count: number | null;
    unknown_service_count: number | null;
    control_actions_supported: boolean;
}

export interface AdminDashboardServiceManagementResponse extends AdminDashboardEnvelope {
    overview: AdminDashboardServiceManagementOverview;
    services: AdminDashboardServiceManagementEntry[];
}

export interface AdminServiceControlUpdateResponse {
    service_name: string;
    admin_control: AdminDashboardServiceAdminControl;
}
