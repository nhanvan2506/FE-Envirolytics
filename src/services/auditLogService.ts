import type {
    AdminLogsSummary,
    AuditLogActivityOverview,
    AuditLogApiRecord,
    AuditLogFilters,
    AuditLogIssue,
    AuditLogsOverview,
    AuditLogsSource,
    AuditServiceFilterValue,
    AuditServiceName,
    CentralizedAuditLog,
    FetchCentralizedAuditLogsResult,
} from '../types/auditLog';
import apiClient from './apiClient';

const LOGS_SUMMARY_ENDPOINT = '/auth/admin/logs/summary/';
const CENTRALIZED_AUDIT_LOGS_ENDPOINT = '/auth/admin/logs/centralized/';

const createDefaultOverview = (): AuditLogsOverview => ({
    status: 'unknown',
    total_logs: null,
    returned_logs: null,
    source_count: null,
    available_source_count: null,
    unavailable_source_count: null,
    latest_log_at: null,
    duplicate_logs_removed: null,
});

const createDefaultAuditActivityOverview = (): AuditLogActivityOverview => ({
    total_logs: null,
    login_success_logs: null,
    login_failure_logs: null,
    logout_logs: null,
    latest_log_at: null,
    latest_login_activity_at: null,
});

const createDefaultSummary = (): AdminLogsSummary => ({
    status: 'unknown',
    audit_overview: createDefaultAuditActivityOverview(),
    centralized_overview: createDefaultOverview(),
    sources: [],
    unavailable_services: [],
    issues: {
        errors: [],
        warnings: [],
    },
    generated_at: null,
    stale_after: null,
    partial_data: false,
    unavailable_dependencies: [],
});

const AUDIT_SERVICE_LABELS: Record<AuditServiceName, string> = {
    'auth-service': 'Authentication',
    'campaign-service': 'Campaign',
    'feedback-service': 'Feedback',
    'weather-service': 'Weather',
};

export const AUDIT_SERVICE_OPTIONS: Array<{
    value: AuditServiceFilterValue;
    label: string;
}> = [
    { value: 'all', label: 'All services' },
    { value: 'auth-service', label: AUDIT_SERVICE_LABELS['auth-service'] },
    {
        value: 'campaign-service',
        label: AUDIT_SERVICE_LABELS['campaign-service'],
    },
    {
        value: 'feedback-service',
        label: AUDIT_SERVICE_LABELS['feedback-service'],
    },
    {
        value: 'weather-service',
        label: AUDIT_SERVICE_LABELS['weather-service'],
    },
];

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const readNumber = (value: unknown): number | null => {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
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

const isAuditServiceName = (value: unknown): value is AuditServiceName => {
    return (
        value === 'auth-service' ||
        value === 'campaign-service' ||
        value === 'feedback-service' ||
        value === 'weather-service'
    );
};

const normalizeServiceName = (
    serviceName: string | null | undefined,
    fallbackService: AuditServiceName = 'auth-service'
): AuditServiceName => {
    return isAuditServiceName(serviceName) ? serviceName : fallbackService;
};

const normalizeUnavailableServices = (value: unknown): AuditServiceName[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return [...new Set(value.filter(isAuditServiceName))];
};

const getResponseData = (value: unknown): Record<string, unknown> => {
    if (!isRecord(value)) {
        return {};
    }

    return isRecord(value.data) ? value.data : value;
};

const normalizeOverview = (value: unknown): AuditLogsOverview => {
    if (!isRecord(value)) {
        return createDefaultOverview();
    }

    return {
        status: typeof value.status === 'string' ? value.status : 'unknown',
        total_logs: readNumber(value.total_logs),
        returned_logs: readNumber(value.returned_logs),
        source_count: readNumber(value.source_count),
        available_source_count: readNumber(value.available_source_count),
        unavailable_source_count: readNumber(value.unavailable_source_count),
        latest_log_at: readString(value.latest_log_at),
        duplicate_logs_removed: readNumber(value.duplicate_logs_removed),
    };
};

const normalizeAuditActivityOverview = (
    value: unknown
): AuditLogActivityOverview => {
    if (!isRecord(value)) {
        return createDefaultAuditActivityOverview();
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

const normalizeIssue = (value: unknown): AuditLogIssue | null => {
    if (!isRecord(value)) {
        return null;
    }

    return {
        code: typeof value.code === 'string' ? value.code : 'unknown_issue',
        message:
            typeof value.message === 'string'
                ? value.message
                : 'No details available.',
        service_name:
            typeof value.service_name === 'string' ? value.service_name : null,
        details: typeof value.details === 'string' ? value.details : null,
    };
};

const normalizeIssues = (value: unknown): AuditLogIssue[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((entry) => normalizeIssue(entry))
        .filter((entry): entry is AuditLogIssue => entry !== null);
};

const normalizeSource = (value: unknown): AuditLogsSource | null => {
    if (!isRecord(value) || typeof value.service_name !== 'string') {
        return null;
    }

    return {
        service_name: value.service_name,
        service_domain:
            typeof value.service_domain === 'string'
                ? value.service_domain
                : null,
        available: value.available === true,
        status: typeof value.status === 'string' ? value.status : 'unknown',
        latency_ms: readNumber(value.latency_ms),
        fetched_at: readString(value.fetched_at),
        source: readString(value.source),
        error: readString(value.error),
    };
};

const normalizeSources = (value: unknown): AuditLogsSource[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((entry) => normalizeSource(entry))
        .filter((entry): entry is AuditLogsSource => entry !== null);
};

const buildFallbackSummaryFromCentralizedPayload = (
    rawCentralizedValue: unknown
): AdminLogsSummary => {
    const fallbackSummary = createDefaultSummary();
    const envelope = isRecord(rawCentralizedValue) ? rawCentralizedValue : {};
    const centralizedPayload = getResponseData(rawCentralizedValue);
    const issues = isRecord(centralizedPayload.issues)
        ? centralizedPayload.issues
        : {};

    fallbackSummary.status =
        typeof envelope.status === 'string'
            ? envelope.status
            : typeof centralizedPayload.status === 'string'
              ? centralizedPayload.status
              : 'unknown';
    fallbackSummary.centralized_overview = normalizeOverview(
        centralizedPayload.centralized_overview ?? centralizedPayload.overview
    );
    fallbackSummary.sources = normalizeSources(centralizedPayload.sources);
    fallbackSummary.unavailable_services = normalizeUnavailableServices(
        centralizedPayload.unavailable_services
    );
    fallbackSummary.issues = {
        errors: normalizeIssues(issues.errors),
        warnings: normalizeIssues(issues.warnings),
    };
    fallbackSummary.generated_at =
        readString(envelope.generated_at) ??
        readString(centralizedPayload.generated_at);
    fallbackSummary.stale_after =
        readString(envelope.stale_after) ??
        readString(centralizedPayload.stale_after);
    fallbackSummary.unavailable_dependencies = readStringArray(
        envelope.unavailable_dependencies ??
            centralizedPayload.unavailable_dependencies
    );
    fallbackSummary.partial_data =
        (readBoolean(envelope.partial_data) ??
            fallbackSummary.unavailable_services.length > 0) ||
        fallbackSummary.issues.errors.length > 0;

    return fallbackSummary;
};

const normalizeAdminLogsSummary = (
    rawValue: unknown,
    fallbackSummary: AdminLogsSummary
): AdminLogsSummary => {
    const envelope = isRecord(rawValue) ? rawValue : {};
    const payload = getResponseData(rawValue);
    const issues = isRecord(payload.issues) ? payload.issues : {};

    return {
        status:
            typeof envelope.status === 'string'
                ? envelope.status
                : typeof payload.status === 'string'
                  ? payload.status
                  : fallbackSummary.status,
        audit_overview: normalizeAuditActivityOverview(payload.audit_overview),
        centralized_overview: normalizeOverview(
            payload.centralized_overview ?? payload.overview
        ),
        sources: normalizeSources(payload.sources),
        unavailable_services: normalizeUnavailableServices(
            payload.unavailable_services
        ),
        issues: {
            errors: normalizeIssues(issues.errors),
            warnings: normalizeIssues(issues.warnings),
        },
        generated_at:
            readString(envelope.generated_at) ??
            readString(payload.generated_at) ??
            fallbackSummary.generated_at,
        stale_after: readString(envelope.stale_after),
        partial_data:
            readBoolean(envelope.partial_data) ?? fallbackSummary.partial_data,
        unavailable_dependencies: readStringArray(
            envelope.unavailable_dependencies
        ),
    };
};

const toIsoDateTime = (value: string): string | undefined => {
    if (!value) {
        return undefined;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return undefined;
    }

    return parsed.toISOString();
};

const toTitleCase = (value: string): string => {
    return value
        .split(' ')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
};

const formatActionLabel = (actionCode: string): string => {
    return toTitleCase(actionCode.replace(/[._-]+/g, ' '));
};

const formatPayloadSummary = (payload: Record<string, unknown>): string => {
    const keys = Object.keys(payload);

    if (keys.length === 0) {
        return 'No payload data';
    }

    const visibleKeys = keys
        .slice(0, 3)
        .map((key) => toTitleCase(key.replace(/_/g, ' ')));
    const remainingCount = keys.length - visibleKeys.length;

    if (remainingCount <= 0) {
        return visibleKeys.join(', ');
    }

    return `${visibleKeys.join(', ')} +${remainingCount} more`;
};

const normalizeAuditLogRecord = (
    fallbackService: AuditServiceName,
    record: AuditLogApiRecord
): CentralizedAuditLog => {
    const normalizedServiceName = normalizeServiceName(
        record.service_name,
        fallbackService
    );
    const normalizedPayload = isRecord(record.changes_json)
        ? record.changes_json
        : {};
    const createdAtTimestamp = new Date(record.created_at).getTime();

    return {
        id: record.id,
        service_name: normalizedServiceName,
        original_service_name: record.service_name ?? fallbackService,
        actor_id: record.actor_id ?? null,
        actorLabel: record.actor_id ?? 'System',
        action_code: record.action_code,
        actionLabel: formatActionLabel(record.action_code),
        target_entity: record.target_entity,
        target_id: record.target_id ?? null,
        changes_json: normalizedPayload,
        payloadSummary: formatPayloadSummary(normalizedPayload),
        ip_address: record.ip_address ?? null,
        created_at: record.created_at,
        createdAtTimestamp: Number.isNaN(createdAtTimestamp)
            ? 0
            : createdAtTimestamp,
        serviceLabel: AUDIT_SERVICE_LABELS[normalizedServiceName],
    };
};

const resolveRequestedServices = (
    serviceName: AuditServiceFilterValue
): AuditServiceName[] => {
    if (serviceName === 'all') {
        return Object.keys(AUDIT_SERVICE_LABELS) as AuditServiceName[];
    }

    return [serviceName];
};

const buildRequestParams = (
    filters: AuditLogFilters
): Record<string, string> => {
    const params: Record<string, string> = {};

    const createdFrom = toIsoDateTime(filters.createdFrom);
    const createdTo = toIsoDateTime(filters.createdTo);

    if (createdFrom) {
        params.created_from = createdFrom;
    }

    if (createdTo) {
        params.created_to = createdTo;
    }

    return params;
};

export const fetchCentralizedAuditLogs = async (
    filters: AuditLogFilters
): Promise<FetchCentralizedAuditLogsResult> => {
    const requestedServices = resolveRequestedServices(filters.serviceName);
    const params = buildRequestParams(filters);

    const [summaryResult, centralizedResult] = await Promise.allSettled([
        apiClient.get<unknown>(LOGS_SUMMARY_ENDPOINT),
        apiClient.get<unknown>(CENTRALIZED_AUDIT_LOGS_ENDPOINT, { params }),
    ]);

    if (centralizedResult.status === 'rejected') {
        throw centralizedResult.reason;
    }

    const centralizedEnvelope = isRecord(centralizedResult.value.data)
        ? centralizedResult.value.data
        : {};
    const centralizedPayload = getResponseData(centralizedResult.value.data);
    const rawRecords = Array.isArray(centralizedPayload.records)
        ? centralizedPayload.records.filter(isRecord)
        : [];

    const records = rawRecords
        .map((record) => {
            const fallbackService = normalizeServiceName(
                typeof record.service_name === 'string'
                    ? record.service_name
                    : null,
                'auth-service'
            );

            return normalizeAuditLogRecord(
                fallbackService,
                record as unknown as AuditLogApiRecord
            );
        })
        .filter((record) => requestedServices.includes(record.service_name));

    records.sort(
        (left, right) => right.createdAtTimestamp - left.createdAtTimestamp
    );

    const fallbackSummary = buildFallbackSummaryFromCentralizedPayload(
        centralizedResult.value.data
    );
    const summary =
        summaryResult.status === 'fulfilled'
            ? normalizeAdminLogsSummary(
                  summaryResult.value.data,
                  fallbackSummary
              )
            : fallbackSummary;

    const unavailableServices = (
        summary.unavailable_services.length > 0
            ? summary.unavailable_services
            : normalizeUnavailableServices(
                  centralizedPayload.unavailable_services
              )
    ).filter((serviceName) => requestedServices.includes(serviceName));

    return {
        records,
        unavailableServices,
        overview: summary.centralized_overview,
        generatedAt:
            readString(centralizedEnvelope.generated_at) ??
            readString(centralizedPayload.generated_at) ??
            summary.generated_at,
        summary: {
            ...summary,
            unavailable_services: unavailableServices,
            centralized_overview: {
                ...summary.centralized_overview,
                returned_logs: records.length,
            },
        },
    };
};
