import type {
    AdminDashboardAnalytics,
    AdminDashboardAuditOverview,
    AdminDashboardAuthDomainCounts,
    AdminDashboardDependencyEntry,
    AdminDashboardIssue,
    AdminDashboardLoginSummary,
    AdminDashboardMetadataValue,
    AdminDashboardMonitoringIssues,
    AdminDashboardOnlineUsers,
    AdminDashboardOverview,
    AdminDashboardPipelineControlPlane,
    AdminDashboardPipelineEntry,
    AdminDashboardPipelineFreshness,
    AdminDashboardPipelineMonitoringResponse,
    AdminDashboardPipelineObservedMetric,
    AdminDashboardPipelineOverview,
    AdminDashboardPipelineTelemetry,
    AdminDashboardRemoteError,
    AdminDashboardServiceActionState,
    AdminDashboardServiceAdminControl,
    AdminDashboardServiceControlActions,
    AdminDashboardServiceDependency,
    AdminDashboardServiceEntry,
    AdminDashboardServiceManagementEntry,
    AdminDashboardServiceManagementOverview,
    AdminDashboardServiceManagementResponse,
    AdminDashboardServiceReplicas,
    AdminDashboardSummaryResponse,
    AdminDashboardUpstreamReference,
    AdminDashboardUsageMetrics,
    AdminServiceControlUpdateResponse,
    ErrorMetricsPlaceholder,
    LoginSummaryWindow,
    PipelineDataFreshness,
    PipelineIngestionSummary,
    PipelineQualitySummary,
    PipelineStageNode,
    RequestMetricsPlaceholder,
    SecurityAlertCountsBySeverity,
    SecurityAlertRecord,
    ServiceErrorRate,
    ServiceUptimeInfo,
    SnapshotMetadata,
    UsageMetricsTotals,
    UsageMetricsWindow,
} from '../types/adminDashboard';
import apiClient from './apiClient';

const ADMIN_DASHBOARD_SUMMARY_ENDPOINT = '/auth/admin/dashboard/summary/';
const ADMIN_PIPELINE_MONITORING_ENDPOINT = '/auth/admin/pipelines/';
const ADMIN_SERVICE_MANAGEMENT_ENDPOINT = '/auth/admin/services/';
const ADMIN_DASHBOARD_CACHE_TTL_MS = 30000;

type CacheEntry<T> = {
    value: T;
    expiresAt: number;
};

const dashboardCache = new Map<string, CacheEntry<unknown>>();
const dashboardInFlight = new Map<string, Promise<unknown>>();

const fetchWithShortCache = async <T>(
    cacheKey: string,
    loader: () => Promise<T>
): Promise<T> => {
    const cached = dashboardCache.get(cacheKey) as CacheEntry<T> | undefined;
    if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
    }

    const existingRequest = dashboardInFlight.get(cacheKey) as
        | Promise<T>
        | undefined;
    if (existingRequest) {
        return existingRequest;
    }

    const request = loader()
        .then((value) => {
            dashboardCache.set(cacheKey, {
                value,
                expiresAt: Date.now() + ADMIN_DASHBOARD_CACHE_TTL_MS,
            });
            return value;
        })
        .finally(() => {
            dashboardInFlight.delete(cacheKey);
        });

    dashboardInFlight.set(cacheKey, request);
    return request;
};

const createEmptyIssues = (): AdminDashboardMonitoringIssues => ({
    errors: [],
    warnings: [],
});

const DEFAULT_OVERVIEW: AdminDashboardOverview = {
    status: 'unknown',
    service_count: null,
    available_service_count: null,
    unavailable_service_count: null,
};

const DEFAULT_AUTH_DOMAIN_COUNTS: AdminDashboardAuthDomainCounts = {
    users: null,
    active_users: null,
    admins: null,
    local_government_users: null,
    civilians: null,
    audit_logs: null,
};

const DEFAULT_AUDIT_OVERVIEW: AdminDashboardAuditOverview = {
    total_logs: null,
    login_success_logs: null,
    login_failure_logs: null,
    logout_logs: null,
    latest_log_at: null,
    latest_login_activity_at: null,
};

const DEFAULT_ONLINE_USERS: AdminDashboardOnlineUsers = {
    status: 'unknown',
    activity_window_minutes: null,
    approximate_online_users: null,
    users_by_role: {
        admin: null,
        local_government: null,
        civilian: null,
    },
    estimated_from: 'unavailable',
    confidence: 'low',
    latest_activity_at: null,
};

const DEFAULT_USAGE_WINDOW: UsageMetricsWindow = {
    started_at: null,
    ended_at: null,
    authentication: {
        login_success_count: null,
        login_failure_count: null,
        logout_count: null,
        user_create_count: null,
        user_update_count: null,
        profile_update_count: null,
        user_delete_count: null,
        avatar_update_count: null,
    },
};

const DEFAULT_USAGE_TOTALS: UsageMetricsTotals = {
    total_users: null,
    active_users: null,
    admin_users: null,
    local_government_users: null,
    civilian_users: null,
    audit_logs: null,
};

const DEFAULT_USAGE_METRICS: AdminDashboardUsageMetrics = {
    status: 'unknown',
    service_domain: 'auth',
    source: 'unavailable',
    windows: {},
    totals: DEFAULT_USAGE_TOTALS,
};

const DEFAULT_LOGIN_WINDOW: LoginSummaryWindow = {
    started_at: null,
    ended_at: null,
    success_count: null,
    failure_count: null,
    total_attempts: null,
    success_rate: null,
    failure_rate: null,
};

const DEFAULT_LOGIN_SUMMARY: AdminDashboardLoginSummary = {
    status: 'unknown',
    source: 'unavailable',
    windows: {},
    latest_success_at: null,
    latest_failure_at: null,
};

const DEFAULT_SECURITY_COUNTS: SecurityAlertCountsBySeverity = {
    critical: null,
    high: null,
    medium: null,
    low: null,
};

const DEFAULT_SNAPSHOT: SnapshotMetadata = {
    available: false,
    snapshot_key: 'admin_dashboard_summary',
    window_label: 'default',
    generated_at: null,
    coverage_started_at: null,
    coverage_ended_at: null,
    source: 'unavailable',
    is_stale: null,
};

const DEFAULT_REQUEST_METRICS: RequestMetricsPlaceholder = {
    status: 'placeholder',
    source: 'telemetry_not_configured',
    window: '24h',
    total_requests: null,
    request_rate_per_minute: null,
    notes: [],
};

const DEFAULT_ERROR_METRICS: ErrorMetricsPlaceholder = {
    status: 'placeholder',
    source: 'telemetry_not_configured',
    window: '24h',
    total_errors: null,
    error_rate: null,
    top_error_codes: [],
    notes: [],
};

const DEFAULT_ANALYTICS: AdminDashboardAnalytics = {
    status: 'unknown',
    snapshot: DEFAULT_SNAPSHOT,
    online_users: DEFAULT_ONLINE_USERS,
    usage_metrics: DEFAULT_USAGE_METRICS,
    login_summary: DEFAULT_LOGIN_SUMMARY,
    security_alerts: {
        status: 'unknown',
        source: 'unavailable',
        window_minutes: null,
        thresholds: {
            login_failure_burst_count: null,
        },
        total_open_alerts: null,
        counts_by_severity: DEFAULT_SECURITY_COUNTS,
        recent_alerts: [],
        latest_security_event_at: null,
    },
    request_metrics: DEFAULT_REQUEST_METRICS,
    error_metrics: DEFAULT_ERROR_METRICS,
    warnings: [],
};

const DEFAULT_PIPELINE_OVERVIEW: AdminDashboardPipelineOverview = {
    status: 'unknown',
    pipeline_count: null,
    available_pipeline_count: null,
    degraded_pipeline_count: null,
    unavailable_pipeline_count: null,
    unknown_pipeline_count: null,
};

const DEFAULT_SERVICE_MANAGEMENT_OVERVIEW: AdminDashboardServiceManagementOverview =
    {
        status: 'unknown',
        service_count: null,
        available_service_count: null,
        degraded_service_count: null,
        unavailable_service_count: null,
        unknown_service_count: null,
        control_actions_supported: false,
    };

const DEFAULT_UPSTREAM_REFERENCE: AdminDashboardUpstreamReference = {
    service_name: 'unknown-service',
    service_domain: 'unknown',
    available: false,
    status: 'unknown',
    latency_ms: null,
    fetched_at: null,
    reported_generated_at: null,
    reported_last_updated_at: null,
    source: 'unavailable',
    error: null,
};

const DEFAULT_PIPELINE_TELEMETRY: AdminDashboardPipelineTelemetry = {
    status: 'unknown',
    source: 'unavailable',
    metric_count: null,
    available_metric_count: null,
    unavailable_metric_count: null,
    last_updated_at: null,
    reported_generated_at: null,
};

const DEFAULT_PIPELINE_FRESHNESS: AdminDashboardPipelineFreshness = {
    availability: 'unknown',
    last_updated_at: null,
    reported_generated_at: null,
};

const DEFAULT_PIPELINE_CONTROL_PLANE: AdminDashboardPipelineControlPlane = {
    remediation_actions_available: false,
    status: 'unknown',
};

const DEFAULT_PIPELINE_DATA_FRESHNESS: PipelineDataFreshness = {
    status: 'unknown',
    last_sync_at: null,
    age_seconds: null,
    is_stale: null,
    stale_threshold_seconds: null,
    source: 'unavailable',
};

const DEFAULT_PIPELINE_INGESTION_SUMMARY: PipelineIngestionSummary = {
    status: 'unknown',
    total_records_ingested: null,
    recent_ingestion_count: null,
    recent_received_count: null,
    recent_failed_record_count: null,
    recent_job_count: null,
    activity_window_hours: null,
    window_started_at: null,
    window_ended_at: null,
    latest_job_at: null,
    source: 'unavailable',
};

const DEFAULT_PIPELINE_QUALITY_SUMMARY: PipelineQualitySummary = {
    status: 'unknown',
    total_flagged_records: null,
    flagged_records_by_type: {},
    quality_flags_by_value: {},
    records_missing_quality_flag: null,
    source: 'unavailable',
};

const DEFAULT_SERVICE_UPTIME: ServiceUptimeInfo = {
    uptime_seconds: null,
    started_at: null,
    source: 'unavailable',
};

const DEFAULT_SERVICE_ERROR_RATE: ServiceErrorRate = {
    status: 'unknown',
    window: '24h',
    total_errors: null,
    error_rate: null,
    source: 'unavailable',
};

const DEFAULT_SERVICE_REPLICAS: AdminDashboardServiceReplicas = {
    ready: null,
    desired: null,
};

const DEFAULT_SERVICE_ADMIN_CONTROL: AdminDashboardServiceAdminControl = {
    is_enabled: true,
    rate_limit_per_minute: null,
    updated_at: null,
    updated_by: null,
};

const DEFAULT_SERVICE_ACTION_STATE: AdminDashboardServiceActionState = {
    available: false,
    status: 'unknown',
};

const DEFAULT_SERVICE_CONTROL_ACTIONS: AdminDashboardServiceControlActions = {
    supported: false,
    source: 'unavailable',
    service_available: false,
    dependency_count: 0,
    healthy_dependency_count: 0,
    enable: DEFAULT_SERVICE_ACTION_STATE,
    disable: DEFAULT_SERVICE_ACTION_STATE,
    rate_limit: DEFAULT_SERVICE_ACTION_STATE,
    maintenance: DEFAULT_SERVICE_ACTION_STATE,
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const readNumber = (value: unknown): number | null => {
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }

    if (typeof value === 'string' && value.trim().length > 0) {
        const parsedValue = Number(value);
        return Number.isFinite(parsedValue) ? parsedValue : null;
    }

    return null;
};

const readString = (value: unknown): string | null => {
    return typeof value === 'string' && value.length > 0 ? value : null;
};

const readBoolean = (value: unknown): boolean | null => {
    return typeof value === 'boolean' ? value : null;
};

const readStringArray = (value: unknown): string[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter((entry): entry is string => typeof entry === 'string');
};

const readMetadataValue = (
    value: unknown
): AdminDashboardMetadataValue | undefined => {
    if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean' ||
        value === null
    ) {
        return value;
    }

    return undefined;
};

const stringifyUnknown = (value: unknown): string | null => {
    if (typeof value === 'string' && value.trim().length > 0) {
        return value;
    }

    if (value === null || value === undefined) {
        return null;
    }

    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
};

const getResponseData = (value: unknown): Record<string, unknown> => {
    if (!isRecord(value)) {
        return {};
    }

    return isRecord(value.data) ? value.data : value;
};

const normalizeIssue = (value: unknown): AdminDashboardIssue | null => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        code: typeof value.code === 'string' ? value.code : 'unknown_issue',
        message:
            typeof value.message === 'string'
                ? value.message
                : 'No details available.',
        service_name: readString(value.service_name),
        pipeline_key: readString(value.pipeline_key),
        field: readString(value.field),
        details: readString(value.details) ?? stringifyUnknown(value.details),
    };
};

const normalizeIssues = (value: unknown): AdminDashboardIssue[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((entry) => normalizeIssue(entry))
        .filter((entry): entry is AdminDashboardIssue => entry !== null);
};

const normalizeMonitoringIssues = (
    value: unknown
): AdminDashboardMonitoringIssues => {
    if (!isRecord(value)) {
        return createEmptyIssues();
    }

    return {
        errors: normalizeIssues(value.errors),
        warnings: normalizeIssues(value.warnings),
    };
};

const normalizeOverview = (value: unknown): AdminDashboardOverview => {
    if (!isRecord(value)) {
        return DEFAULT_OVERVIEW;
    }

    return {
        status:
            value.status === 'healthy' ||
            value.status === 'degraded' ||
            value.status === 'unhealthy' ||
            value.status === 'unknown'
                ? value.status
                : 'unknown',
        service_count: readNumber(value.service_count),
        available_service_count: readNumber(value.available_service_count),
        unavailable_service_count: readNumber(value.unavailable_service_count),
    };
};

const normalizeAuthDomainCounts = (
    value: unknown
): AdminDashboardAuthDomainCounts => {
    if (!isRecord(value)) {
        return DEFAULT_AUTH_DOMAIN_COUNTS;
    }

    return {
        users: readNumber(value.users),
        active_users: readNumber(value.active_users),
        admins: readNumber(value.admins),
        local_government_users: readNumber(value.local_government_users),
        civilians: readNumber(value.civilians),
        audit_logs: readNumber(value.audit_logs),
    };
};

const normalizeAuditOverview = (
    value: unknown
): AdminDashboardAuditOverview => {
    if (!isRecord(value)) {
        return DEFAULT_AUDIT_OVERVIEW;
    }

    return {
        total_logs: readNumber(value.total_logs),
        login_success_logs: readNumber(value.login_success_logs),
        login_failure_logs: readNumber(value.login_failure_logs),
        logout_logs: readNumber(value.logout_logs),
        latest_log_at: readString(value.latest_log_at),
        latest_login_activity_at: readString(value.latest_login_activity_at),
    };
};

const normalizeOnlineUsers = (value: unknown): AdminDashboardOnlineUsers => {
    if (!isRecord(value)) {
        return DEFAULT_ONLINE_USERS;
    }

    const usersByRole = isRecord(value.users_by_role)
        ? value.users_by_role
        : {};

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        activity_window_minutes: readNumber(value.activity_window_minutes),
        approximate_online_users: readNumber(value.approximate_online_users),
        users_by_role: {
            admin: readNumber(usersByRole.admin),
            local_government: readNumber(usersByRole.local_government),
            civilian: readNumber(usersByRole.civilian),
        },
        estimated_from:
            typeof value.estimated_from === 'string'
                ? value.estimated_from
                : 'unavailable',
        confidence:
            typeof value.confidence === 'string' ? value.confidence : 'low',
        latest_activity_at: readString(value.latest_activity_at),
    };
};

const normalizeUsageWindow = (value: unknown): UsageMetricsWindow => {
    if (!isRecord(value)) {
        return DEFAULT_USAGE_WINDOW;
    }

    const authentication = isRecord(value.authentication)
        ? value.authentication
        : {};

    return {
        started_at: readString(value.started_at),
        ended_at: readString(value.ended_at),
        authentication: {
            login_success_count: readNumber(authentication.login_success_count),
            login_failure_count: readNumber(authentication.login_failure_count),
            logout_count: readNumber(authentication.logout_count),
            user_create_count: readNumber(authentication.user_create_count),
            user_update_count: readNumber(authentication.user_update_count),
            profile_update_count: readNumber(
                authentication.profile_update_count
            ),
            user_delete_count: readNumber(authentication.user_delete_count),
            avatar_update_count: readNumber(authentication.avatar_update_count),
        },
    };
};

const normalizeUsageMetrics = (value: unknown): AdminDashboardUsageMetrics => {
    if (!isRecord(value)) {
        return DEFAULT_USAGE_METRICS;
    }

    const windowsSource = isRecord(value.windows) ? value.windows : {};
    const totals = isRecord(value.totals) ? value.totals : {};
    const windows = Object.entries(windowsSource).reduce<
        Record<string, UsageMetricsWindow>
    >((accumulator, [windowLabel, windowValue]) => {
        accumulator[windowLabel] = normalizeUsageWindow(windowValue);
        return accumulator;
    }, {});

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        service_domain:
            typeof value.service_domain === 'string'
                ? value.service_domain
                : 'auth',
        source: typeof value.source === 'string' ? value.source : 'unavailable',
        windows,
        totals: {
            total_users: readNumber(totals.total_users),
            active_users: readNumber(totals.active_users),
            admin_users: readNumber(totals.admin_users),
            local_government_users: readNumber(totals.local_government_users),
            civilian_users: readNumber(totals.civilian_users),
            audit_logs: readNumber(totals.audit_logs),
        },
    };
};

const normalizeLoginWindow = (value: unknown): LoginSummaryWindow => {
    if (!isRecord(value)) {
        return DEFAULT_LOGIN_WINDOW;
    }

    return {
        started_at: readString(value.started_at),
        ended_at: readString(value.ended_at),
        success_count: readNumber(value.success_count),
        failure_count: readNumber(value.failure_count),
        total_attempts: readNumber(value.total_attempts),
        success_rate: readNumber(value.success_rate),
        failure_rate: readNumber(value.failure_rate),
    };
};

const normalizeLoginSummary = (value: unknown): AdminDashboardLoginSummary => {
    if (!isRecord(value)) {
        return DEFAULT_LOGIN_SUMMARY;
    }

    const windowsSource = isRecord(value.windows) ? value.windows : {};
    const windows = Object.entries(windowsSource).reduce<
        Record<string, LoginSummaryWindow>
    >((accumulator, [windowLabel, windowValue]) => {
        accumulator[windowLabel] = normalizeLoginWindow(windowValue);
        return accumulator;
    }, {});

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        source: typeof value.source === 'string' ? value.source : 'unavailable',
        windows,
        latest_success_at: readString(value.latest_success_at),
        latest_failure_at: readString(value.latest_failure_at),
    };
};

const normalizeSecurityAlertRecord = (
    value: unknown
): SecurityAlertRecord | null => {
    if (!isRecord(value)) {
        return null;
    }

    const affectedEntities = Array.isArray(value.affected_entities)
        ? value.affected_entities.filter(isRecord).map((entity) => ({
              ip_address: readString(entity.ip_address) ?? undefined,
              identity: readString(entity.identity) ?? undefined,
              failure_count: readNumber(entity.failure_count) ?? undefined,
              latest_detected_at: readString(entity.latest_detected_at),
              locked_account_count:
                  readNumber(entity.locked_account_count) ?? undefined,
          }))
        : [];

    return {
        code: typeof value.code === 'string' ? value.code : 'unknown_alert',
        severity: typeof value.severity === 'string' ? value.severity : 'low',
        status: typeof value.status === 'string' ? value.status : 'unknown',
        window_minutes: readNumber(value.window_minutes),
        threshold: readNumber(value.threshold),
        affected_entities: affectedEntities,
        detected_at: readString(value.detected_at),
    };
};

const normalizeSecurityAlerts = (
    value: unknown
): AdminDashboardAnalytics['security_alerts'] => {
    if (!isRecord(value)) {
        return DEFAULT_ANALYTICS.security_alerts;
    }

    const thresholds = isRecord(value.thresholds) ? value.thresholds : {};
    const counts = isRecord(value.counts_by_severity)
        ? value.counts_by_severity
        : {};

    const recentAlerts = Array.isArray(value.recent_alerts)
        ? value.recent_alerts
              .map((alert) => normalizeSecurityAlertRecord(alert))
              .filter((alert): alert is SecurityAlertRecord => alert !== null)
        : [];

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        source: typeof value.source === 'string' ? value.source : 'unavailable',
        window_minutes: readNumber(value.window_minutes),
        thresholds: {
            login_failure_burst_count: readNumber(
                thresholds.login_failure_burst_count
            ),
        },
        total_open_alerts: readNumber(value.total_open_alerts),
        counts_by_severity: {
            critical: readNumber(counts.critical),
            high: readNumber(counts.high),
            medium: readNumber(counts.medium),
            low: readNumber(counts.low),
        },
        recent_alerts: recentAlerts,
        latest_security_event_at: readString(value.latest_security_event_at),
    };
};

const normalizeSnapshot = (value: unknown): SnapshotMetadata => {
    if (!isRecord(value)) {
        return DEFAULT_SNAPSHOT;
    }

    return {
        available:
            typeof value.available === 'boolean' ? value.available : false,
        snapshot_key:
            typeof value.snapshot_key === 'string'
                ? value.snapshot_key
                : DEFAULT_SNAPSHOT.snapshot_key,
        window_label:
            typeof value.window_label === 'string'
                ? value.window_label
                : DEFAULT_SNAPSHOT.window_label,
        generated_at: readString(value.generated_at),
        coverage_started_at: readString(value.coverage_started_at),
        coverage_ended_at: readString(value.coverage_ended_at),
        source:
            typeof value.source === 'string'
                ? value.source
                : DEFAULT_SNAPSHOT.source,
        is_stale: readBoolean(value.is_stale),
    };
};

const normalizeRequestMetrics = (value: unknown): RequestMetricsPlaceholder => {
    if (!isRecord(value)) {
        return DEFAULT_REQUEST_METRICS;
    }

    return {
        status: typeof value.status === 'string' ? value.status : 'placeholder',
        source:
            typeof value.source === 'string'
                ? value.source
                : 'telemetry_not_configured',
        window: typeof value.window === 'string' ? value.window : '24h',
        total_requests: readNumber(value.total_requests),
        request_rate_per_minute: readNumber(value.request_rate_per_minute),
        notes: readStringArray(value.notes),
    };
};

const normalizeErrorMetrics = (value: unknown): ErrorMetricsPlaceholder => {
    if (!isRecord(value)) {
        return DEFAULT_ERROR_METRICS;
    }

    return {
        status: typeof value.status === 'string' ? value.status : 'placeholder',
        source:
            typeof value.source === 'string'
                ? value.source
                : 'telemetry_not_configured',
        window: typeof value.window === 'string' ? value.window : '24h',
        total_errors: readNumber(value.total_errors),
        error_rate: readNumber(value.error_rate),
        top_error_codes: readStringArray(value.top_error_codes),
        notes: readStringArray(value.notes),
    };
};

const normalizeAnalytics = (value: unknown): AdminDashboardAnalytics => {
    if (!isRecord(value)) {
        return DEFAULT_ANALYTICS;
    }

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        snapshot: normalizeSnapshot(value.snapshot),
        online_users: normalizeOnlineUsers(value.online_users),
        usage_metrics: normalizeUsageMetrics(value.usage_metrics),
        login_summary: normalizeLoginSummary(value.login_summary),
        security_alerts: normalizeSecurityAlerts(value.security_alerts),
        request_metrics: normalizeRequestMetrics(value.request_metrics),
        error_metrics: normalizeErrorMetrics(value.error_metrics),
        warnings: normalizeIssues(value.warnings),
    };
};

const normalizeNumberRecord = (
    value: unknown
): Record<string, number | null> | undefined => {
    if (!isRecord(value)) {
        return undefined;
    }

    return Object.fromEntries(
        Object.entries(value).map(([key, entryValue]) => [
            key,
            readNumber(entryValue),
        ])
    );
};

const normalizeNestedNumberRecord = (
    value: unknown
): Record<string, Record<string, number | null>> | undefined => {
    if (!isRecord(value)) {
        return undefined;
    }

    return Object.entries(value).reduce<
        Record<string, Record<string, number | null>>
    >((accumulator, [key, entryValue]) => {
        const normalizedRecord = normalizeNumberRecord(entryValue);
        if (normalizedRecord) {
            accumulator[key] = normalizedRecord;
        }
        return accumulator;
    }, {});
};

const normalizeServiceDependency = (
    value: unknown
): AdminDashboardServiceDependency | null => {
    if (!isRecord(value)) {
        return null;
    }

    const metadata = Object.entries(value).reduce<
        Record<string, AdminDashboardMetadataValue>
    >((accumulator, [key, entryValue]) => {
        if (key === 'status' || key === 'latency_ms' || key === 'error') {
            return accumulator;
        }

        const normalizedValue = readMetadataValue(entryValue);
        if (normalizedValue !== undefined) {
            accumulator[key] = normalizedValue;
        }

        return accumulator;
    }, {});

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        latency_ms: readNumber(value.latency_ms),
        error:
            readString(value.error) ??
            stringifyUnknown(value.error) ??
            undefined,
        metadata,
    };
};

const normalizeDependenciesRecord = (
    value: unknown
): Record<string, AdminDashboardServiceDependency> | undefined => {
    if (!isRecord(value)) {
        return undefined;
    }

    const dependencies = Object.entries(value).reduce<
        Record<string, AdminDashboardServiceDependency>
    >((accumulator, [key, entryValue]) => {
        const normalizedDependency = normalizeServiceDependency(entryValue);
        if (normalizedDependency) {
            accumulator[key] = normalizedDependency;
        }
        return accumulator;
    }, {});

    return Object.keys(dependencies).length > 0 ? dependencies : undefined;
};

const normalizeRemoteError = (
    value: unknown
): AdminDashboardRemoteError | null => {
    if (typeof value === 'string' && value.trim().length > 0) {
        return {
            message: value,
        };
    }

    if (!isRecord(value)) {
        return null;
    }

    return {
        code: readString(value.code) ?? undefined,
        message: readString(value.message) ?? undefined,
        http_status: readNumber(value.http_status) ?? undefined,
        details:
            readString(value.details) ??
            stringifyUnknown(value.details) ??
            undefined,
    };
};

const normalizeMonitoringSummary = (
    value: unknown
): AdminDashboardServiceEntry['summary'] => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        service_name: readString(value.service_name) ?? undefined,
        service_identity: isRecord(value.service_identity)
            ? {
                  service_name:
                      readString(value.service_identity.service_name) ??
                      'unknown-service',
                  service_domain:
                      readString(value.service_identity.service_domain) ??
                      'unknown',
                  service_version: readString(
                      value.service_identity.service_version
                  ),
              }
            : undefined,
        status: readString(value.status) ?? undefined,
        health: isRecord(value.health)
            ? {
                  status: readString(value.health.status) ?? 'unknown',
                  dependencies: normalizeDependenciesRecord(
                      value.health.dependencies
                  ),
              }
            : undefined,
        uptime: isRecord(value.uptime)
            ? {
                  uptime_seconds: readNumber(value.uptime.uptime_seconds),
                  started_at: readString(value.uptime.started_at),
                  source: readString(value.uptime.source) ?? 'unavailable',
              }
            : undefined,
        usage_counters: normalizeNumberRecord(value.usage_counters),
        domain_counts: normalizeNestedNumberRecord(value.domain_counts),
        auth_domain_counts: isRecord(value.auth_domain_counts)
            ? normalizeAuthDomainCounts(value.auth_domain_counts)
            : undefined,
        audit_overview: isRecord(value.audit_overview)
            ? normalizeAuditOverview(value.audit_overview)
            : undefined,
        analytics: isRecord(value.analytics)
            ? normalizeAnalytics(value.analytics)
            : undefined,
        issues: isRecord(value.issues)
            ? normalizeMonitoringIssues(value.issues)
            : undefined,
        last_updated_at: readString(value.last_updated_at),
        generated_at: readString(value.generated_at),
    };
};

const normalizeServiceEntry = (
    value: unknown
): AdminDashboardServiceEntry | null => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        service_name: readString(value.service_name) ?? 'unknown-service',
        service_domain: readString(value.service_domain) ?? 'unknown',
        available: value.available === true,
        status: readString(value.status) ?? 'unknown',
        summary: normalizeMonitoringSummary(value.summary),
        error: normalizeRemoteError(value.error),
        latency_ms: readNumber(value.latency_ms),
        fetched_at: readString(value.fetched_at),
        source:
            typeof value.source === 'string'
                ? value.source
                : 'remote_monitoring_summary',
    };
};

const normalizeServicesRecord = (
    value: unknown
): Record<string, AdminDashboardServiceEntry> => {
    if (!isRecord(value)) {
        return {};
    }

    return Object.entries(value).reduce<
        Record<string, AdminDashboardServiceEntry>
    >((accumulator, [serviceKey, serviceValue]) => {
        const normalizedEntry = normalizeServiceEntry(serviceValue);
        if (normalizedEntry) {
            accumulator[serviceKey] = normalizedEntry;
        }
        return accumulator;
    }, {});
};

const normalizeDependencyEntry = (
    value: unknown
): AdminDashboardDependencyEntry | null => {
    if (!isRecord(value)) {
        return null;
    }

    const normalizedDependency = normalizeServiceDependency(value);
    if (!normalizedDependency) {
        return null;
    }

    return {
        name: readString(value.name) ?? 'unknown',
        ...normalizedDependency,
    };
};

const normalizeDependencyEntries = (
    value: unknown
): AdminDashboardDependencyEntry[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((entry) => normalizeDependencyEntry(entry))
        .filter(
            (entry): entry is AdminDashboardDependencyEntry => entry !== null
        );
};

const normalizePipelineObservedMetric = (
    value: unknown
): AdminDashboardPipelineObservedMetric | null => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        key: readString(value.key) ?? 'unknown_metric',
        label: readString(value.label) ?? 'Unknown metric',
        kind: readString(value.kind) ?? 'unknown',
        value: readMetadataValue(value.value) ?? null,
        availability: readString(value.availability) ?? 'unknown',
        source: readString(value.source) ?? 'unavailable',
    };
};

const normalizePipelineTelemetry = (
    value: unknown
): AdminDashboardPipelineTelemetry => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_TELEMETRY;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        source: readString(value.source) ?? 'unavailable',
        metric_count: readNumber(value.metric_count),
        available_metric_count: readNumber(value.available_metric_count),
        unavailable_metric_count: readNumber(value.unavailable_metric_count),
        last_updated_at: readString(value.last_updated_at),
        reported_generated_at: readString(value.reported_generated_at),
    };
};

const normalizePipelineFreshness = (
    value: unknown
): AdminDashboardPipelineFreshness => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_FRESHNESS;
    }

    return {
        availability: readString(value.availability) ?? 'unknown',
        last_updated_at: readString(value.last_updated_at),
        reported_generated_at: readString(value.reported_generated_at),
    };
};

const normalizePipelineDataFreshness = (
    value: unknown
): PipelineDataFreshness => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_DATA_FRESHNESS;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        last_sync_at: readString(value.last_sync_at),
        age_seconds: readNumber(value.age_seconds),
        is_stale: readBoolean(value.is_stale),
        stale_threshold_seconds: readNumber(value.stale_threshold_seconds),
        source: readString(value.source) ?? 'unavailable',
    };
};

const normalizePipelineIngestionSummary = (
    value: unknown
): PipelineIngestionSummary => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_INGESTION_SUMMARY;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        total_records_ingested: readNumber(value.total_records_ingested),
        recent_ingestion_count: readNumber(value.recent_ingestion_count),
        recent_received_count: readNumber(value.recent_received_count),
        recent_failed_record_count: readNumber(
            value.recent_failed_record_count
        ),
        recent_job_count: readNumber(value.recent_job_count),
        activity_window_hours: readNumber(value.activity_window_hours),
        window_started_at: readString(value.window_started_at),
        window_ended_at: readString(value.window_ended_at),
        latest_job_at: readString(value.latest_job_at),
        source: readString(value.source) ?? 'unavailable',
    };
};

const normalizePipelineQualitySummary = (
    value: unknown
): PipelineQualitySummary => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_QUALITY_SUMMARY;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        total_flagged_records: readNumber(value.total_flagged_records),
        flagged_records_by_type:
            normalizeNumberRecord(value.flagged_records_by_type) ?? {},
        quality_flags_by_value:
            normalizeNumberRecord(value.quality_flags_by_value) ?? {},
        records_missing_quality_flag: readNumber(
            value.records_missing_quality_flag
        ),
        source: readString(value.source) ?? 'unavailable',
    };
};

const normalizePipelineStage = (value: unknown): PipelineStageNode | null => {
    if (!isRecord(value)) {
        return null;
    }

    const stageType = readString(value.stage_type) ?? 'processor';

    return {
        stage_key: readString(value.stage_key) ?? 'unknown-stage',
        stage_label: readString(value.stage_label) ?? 'Unknown stage',
        stage_type:
            stageType === 'source' || stageType === 'sink'
                ? stageType
                : 'processor',
        status: readString(value.status) ?? 'unknown',
    };
};

const normalizePipelineStages = (value: unknown): PipelineStageNode[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((entry) => normalizePipelineStage(entry))
        .filter((entry): entry is PipelineStageNode => entry !== null);
};

const normalizePipelineControlPlane = (
    value: unknown
): AdminDashboardPipelineControlPlane => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_CONTROL_PLANE;
    }

    return {
        remediation_actions_available:
            readBoolean(value.remediation_actions_available) ?? false,
        status: readString(value.status) ?? 'unknown',
        reason: readString(value.reason) ?? undefined,
    };
};

const normalizeUpstreamReference = (
    value: unknown
): AdminDashboardUpstreamReference => {
    if (!isRecord(value)) {
        return DEFAULT_UPSTREAM_REFERENCE;
    }

    return {
        service_name: readString(value.service_name) ?? 'unknown-service',
        service_domain: readString(value.service_domain) ?? 'unknown',
        available: value.available === true,
        status: readString(value.status) ?? 'unknown',
        latency_ms: readNumber(value.latency_ms),
        fetched_at: readString(value.fetched_at),
        reported_generated_at: readString(value.reported_generated_at),
        reported_last_updated_at: readString(value.reported_last_updated_at),
        source: readString(value.source) ?? 'unavailable',
        error: normalizeRemoteError(value.error),
    };
};

const normalizePipelineEntry = (
    value: unknown
): AdminDashboardPipelineEntry | null => {
    if (!isRecord(value)) {
        return null;
    }

    const observedMetrics = Array.isArray(value.observed_metrics)
        ? value.observed_metrics
              .map((entry) => normalizePipelineObservedMetric(entry))
              .filter(
                  (entry): entry is AdminDashboardPipelineObservedMetric =>
                      entry !== null
              )
        : [];

    return {
        pipeline_key: readString(value.pipeline_key) ?? 'unknown-pipeline',
        pipeline_name: readString(value.pipeline_name) ?? 'Unknown pipeline',
        pipeline_domain: readString(value.pipeline_domain) ?? 'unknown',
        description:
            readString(value.description) ?? 'No description available.',
        service_name: readString(value.service_name) ?? 'unknown-service',
        service_domain: readString(value.service_domain) ?? 'unknown',
        availability: readString(value.availability) ?? 'unknown',
        status: readString(value.status) ?? 'unknown',
        freshness: normalizePipelineFreshness(value.freshness),
        data_freshness: normalizePipelineDataFreshness(value.data_freshness),
        ingestion_summary: normalizePipelineIngestionSummary(
            value.ingestion_summary
        ),
        quality_summary: normalizePipelineQualitySummary(value.quality_summary),
        pipeline_stages: normalizePipelineStages(value.pipeline_stages),
        observed_metrics: observedMetrics,
        telemetry: normalizePipelineTelemetry(value.telemetry),
        control_plane: normalizePipelineControlPlane(value.control_plane),
        issues: normalizeMonitoringIssues(value.issues),
        upstream: normalizeUpstreamReference(value.upstream),
    };
};

const normalizePipelineOverview = (
    value: unknown
): AdminDashboardPipelineOverview => {
    if (!isRecord(value)) {
        return DEFAULT_PIPELINE_OVERVIEW;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        pipeline_count: readNumber(value.pipeline_count),
        available_pipeline_count: readNumber(value.available_pipeline_count),
        degraded_pipeline_count: readNumber(value.degraded_pipeline_count),
        unavailable_pipeline_count: readNumber(
            value.unavailable_pipeline_count
        ),
        unknown_pipeline_count: readNumber(value.unknown_pipeline_count),
    };
};

const clearAdminDashboardCache = () => {
    dashboardCache.clear();
    dashboardInFlight.clear();
};

const normalizeServiceAdminControl = (
    value: unknown
): AdminDashboardServiceAdminControl => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_ADMIN_CONTROL;
    }

    return {
        is_enabled: readBoolean(value.is_enabled) ?? true,
        rate_limit_per_minute: readNumber(value.rate_limit_per_minute),
        updated_at: readString(value.updated_at),
        updated_by: readString(value.updated_by),
    };
};

const normalizeServiceControlUpdateResponse = (
    rawValue: unknown
): AdminServiceControlUpdateResponse => {
    const payload = getResponseData(rawValue);
    return {
        service_name: readString(payload.service_name) ?? 'unknown-service',
        admin_control: normalizeServiceAdminControl(payload.admin_control),
    };
};

const normalizeServiceActionState = (
    value: unknown
): AdminDashboardServiceActionState => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_ACTION_STATE;
    }

    return {
        available: value.available === true,
        status: readString(value.status) ?? 'unknown',
        reason: readString(value.reason) ?? undefined,
    };
};

const normalizeServiceControlActions = (
    value: unknown
): AdminDashboardServiceControlActions => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_CONTROL_ACTIONS;
    }

    return {
        supported: value.supported === true,
        source: readString(value.source) ?? 'unavailable',
        service_available: value.service_available === true,
        dependency_count: readNumber(value.dependency_count) ?? 0,
        healthy_dependency_count:
            readNumber(value.healthy_dependency_count) ?? 0,
        enable: normalizeServiceActionState(value.enable),
        disable: normalizeServiceActionState(value.disable),
        rate_limit: normalizeServiceActionState(value.rate_limit),
        maintenance: normalizeServiceActionState(value.maintenance),
    };
};

const normalizeServiceUptime = (value: unknown): ServiceUptimeInfo => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_UPTIME;
    }

    return {
        uptime_seconds: readNumber(value.uptime_seconds),
        started_at: readString(value.started_at),
        source: readString(value.source) ?? 'unavailable',
    };
};

const normalizeServiceErrorRate = (value: unknown): ServiceErrorRate => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_ERROR_RATE;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        window: readString(value.window) ?? '24h',
        total_errors: readNumber(value.total_errors),
        error_rate: readNumber(value.error_rate),
        source: readString(value.source) ?? 'unavailable',
    };
};

const normalizeServiceReplicas = (
    value: unknown
): AdminDashboardServiceReplicas => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_REPLICAS;
    }

    return {
        ready: readNumber(value.ready),
        desired: readNumber(value.desired),
    };
};

const normalizeServiceManagementEntry = (
    value: unknown
): AdminDashboardServiceManagementEntry | null => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        service_name: readString(value.service_name) ?? 'unknown-service',
        service_domain: readString(value.service_domain) ?? 'unknown',
        availability: readString(value.availability) ?? 'unknown',
        status: readString(value.status) ?? 'unknown',
        latency_ms: readNumber(value.latency_ms),
        last_updated_at: readString(value.last_updated_at),
        generated_at: readString(value.generated_at),
        uptime: normalizeServiceUptime(value.uptime),
        error_rate: normalizeServiceErrorRate(value.error_rate),
        health_dependency_state:
            readString(value.health_dependency_state) ?? 'unknown',
        health_dependencies: normalizeDependencyEntries(
            value.health_dependencies
        ),
        replicas: normalizeServiceReplicas(value.replicas),
        admin_control: normalizeServiceAdminControl(value.admin_control),
        control_actions: normalizeServiceControlActions(value.control_actions),
        issues: normalizeMonitoringIssues(value.issues),
        upstream: normalizeUpstreamReference(value.upstream),
    };
};

const normalizeServiceManagementOverview = (
    value: unknown
): AdminDashboardServiceManagementOverview => {
    if (!isRecord(value)) {
        return DEFAULT_SERVICE_MANAGEMENT_OVERVIEW;
    }

    return {
        status: readString(value.status) ?? 'unknown',
        service_count: readNumber(value.service_count),
        available_service_count: readNumber(value.available_service_count),
        degraded_service_count: readNumber(value.degraded_service_count),
        unavailable_service_count: readNumber(value.unavailable_service_count),
        unknown_service_count: readNumber(value.unknown_service_count),
        control_actions_supported:
            readBoolean(value.control_actions_supported) ?? false,
    };
};

const normalizeEnvelope = (rawValue: unknown) => {
    const envelope = isRecord(rawValue) ? rawValue : {};
    const payload = getResponseData(rawValue);

    return {
        status:
            typeof envelope.status === 'string'
                ? envelope.status
                : typeof payload.status === 'string'
                  ? payload.status
                  : 'unknown',
        generated_at:
            readString(envelope.generated_at) ??
            readString(payload.generated_at),
        stale_after:
            readString(envelope.stale_after) ?? readString(payload.stale_after),
        partial_data:
            readBoolean(envelope.partial_data) ??
            readBoolean(payload.partial_data) ??
            false,
        unavailable_dependencies: readStringArray(
            envelope.unavailable_dependencies ??
                payload.unavailable_dependencies
        ),
        issues: normalizeMonitoringIssues(payload.issues),
    };
};

const normalizeAdminDashboardSummary = (
    rawValue: unknown
): AdminDashboardSummaryResponse => {
    const payload = getResponseData(rawValue);
    const envelope = normalizeEnvelope(rawValue);

    return {
        ...envelope,
        overview: normalizeOverview(payload.overview),
        services: normalizeServicesRecord(payload.services),
        auth_domain_counts: normalizeAuthDomainCounts(
            payload.auth_domain_counts
        ),
        audit_overview: normalizeAuditOverview(payload.audit_overview),
        analytics: normalizeAnalytics(payload.analytics),
    };
};

const normalizePipelineMonitoringResponse = (
    rawValue: unknown
): AdminDashboardPipelineMonitoringResponse => {
    const payload = getResponseData(rawValue);
    const envelope = normalizeEnvelope(rawValue);
    const pipelines = Array.isArray(payload.pipelines)
        ? payload.pipelines
              .map((entry) => normalizePipelineEntry(entry))
              .filter(
                  (entry): entry is AdminDashboardPipelineEntry =>
                      entry !== null
              )
        : [];

    return {
        ...envelope,
        overview: normalizePipelineOverview(payload.overview),
        pipelines,
    };
};

const normalizeServiceManagementResponse = (
    rawValue: unknown
): AdminDashboardServiceManagementResponse => {
    const payload = getResponseData(rawValue);
    const envelope = normalizeEnvelope(rawValue);
    const services = Array.isArray(payload.services)
        ? payload.services
              .map((entry) => normalizeServiceManagementEntry(entry))
              .filter(
                  (entry): entry is AdminDashboardServiceManagementEntry =>
                      entry !== null
              )
        : [];

    return {
        ...envelope,
        overview: normalizeServiceManagementOverview(payload.overview),
        services,
    };
};

export const fetchAdminDashboardSummary =
    async (): Promise<AdminDashboardSummaryResponse> =>
        fetchWithShortCache('summary', async () => {
            const response = await apiClient.get<unknown>(
                ADMIN_DASHBOARD_SUMMARY_ENDPOINT
            );
            return normalizeAdminDashboardSummary(response.data);
        });

export const updateAdminServiceStatus = async (
    serviceName: string,
    isEnabled: boolean
): Promise<AdminServiceControlUpdateResponse> => {
    const response = await apiClient.put<unknown>(
        `${ADMIN_SERVICE_MANAGEMENT_ENDPOINT}metric/${encodeURIComponent(serviceName)}/status/`,
        { is_enabled: isEnabled }
    );
    clearAdminDashboardCache();
    return normalizeServiceControlUpdateResponse(response.data);
};

export const updateAdminServiceRateLimit = async (
    serviceName: string,
    rateLimitPerMinute: number | null
): Promise<AdminServiceControlUpdateResponse> => {
    const response = await apiClient.put<unknown>(
        `${ADMIN_SERVICE_MANAGEMENT_ENDPOINT}metric/${encodeURIComponent(serviceName)}/rate/`,
        { rate_limit_per_minute: rateLimitPerMinute }
    );
    clearAdminDashboardCache();
    return normalizeServiceControlUpdateResponse(response.data);
};

export const fetchAdminPipelineMonitoring =
    async (): Promise<AdminDashboardPipelineMonitoringResponse> =>
        fetchWithShortCache('pipelines', async () => {
            const response = await apiClient.get<unknown>(
                ADMIN_PIPELINE_MONITORING_ENDPOINT
            );
            return normalizePipelineMonitoringResponse(response.data);
        });

export const fetchAdminServiceManagement =
    async (): Promise<AdminDashboardServiceManagementResponse> =>
        fetchWithShortCache('services', async () => {
            const response = await apiClient.get<unknown>(
                ADMIN_SERVICE_MANAGEMENT_ENDPOINT
            );
            return normalizeServiceManagementResponse(response.data);
        });
