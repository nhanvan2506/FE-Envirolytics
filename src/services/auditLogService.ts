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
const CENTRALIZED_AUDIT_LOGS_REQUEST_PAGE_SIZE = '100';
const CENTRALIZED_AUDIT_LOGS_MAX_PAGES = 100;
const DEFAULT_AUDIT_LOG_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;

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
        actorLabel: record.actor_email ?? record.actor_id ?? 'System',
        actor_email: record.actor_email ?? null,
        action_code: record.action_code,
        actionLabel: formatActionLabel(record.action_code),
        target_entity: record.target_entity,
        target_id: record.target_id ?? null,
        target_email:
            record.target_entity === 'User'
                ? (record.target_email ?? null)
                : null,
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

interface CentralizedAuditLogsPage {
    rawValue: unknown;
    envelope: Record<string, unknown>;
    payload: Record<string, unknown>;
    rawRecords: Record<string, unknown>[];
    page: number;
    hasNext: boolean;
}

interface FetchCentralizedAuditLogsOptions {
    includeSummary?: boolean;
    maxPages?: number;
}

const normalizePagination = (
    value: unknown,
    fallbackPage: number
): Pick<CentralizedAuditLogsPage, 'page' | 'hasNext'> => {
    if (!isRecord(value)) {
        return {
            page: fallbackPage,
            hasNext: false,
        };
    }

    return {
        page: readNumber(value.page) ?? fallbackPage,
        hasNext: readBoolean(value.has_next) === true,
    };
};

const resolveLatestRequestFilters = (
    filters: AuditLogFilters
): AuditLogFilters => {
    if (filters.dateRangeMode !== 'latest') {
        return filters;
    }

    const createdTo = new Date();
    const currentCreatedFromTime = new Date(filters.createdFrom).getTime();
    const currentCreatedToTime = new Date(filters.createdTo).getTime();
    const lookbackMs =
        Number.isFinite(currentCreatedFromTime) &&
        Number.isFinite(currentCreatedToTime) &&
        currentCreatedToTime > currentCreatedFromTime
            ? currentCreatedToTime - currentCreatedFromTime
            : DEFAULT_AUDIT_LOG_LOOKBACK_MS;
    const createdFrom = new Date(createdTo.getTime() - lookbackMs);

    return {
        ...filters,
        createdFrom: createdFrom.toISOString(),
        createdTo: createdTo.toISOString(),
    };
};

const buildRequestParams = (
    filters: AuditLogFilters,
    page = 1
): Record<string, string> => {
    const params: Record<string, string> = {
        page: page.toString(),
        page_size: CENTRALIZED_AUDIT_LOGS_REQUEST_PAGE_SIZE,
    };

    const createdFrom = toIsoDateTime(filters.createdFrom);
    const createdTo = toIsoDateTime(filters.createdTo);

    if (createdFrom) {
        params.start_date = createdFrom;
        params.created_from = createdFrom;
    }

    if (createdTo) {
        params.end_date = createdTo;
        params.created_to = createdTo;
    }

    return params;
};

const fetchCentralizedAuditLogsPage = async (
    filters: AuditLogFilters,
    page: number
): Promise<CentralizedAuditLogsPage> => {
    const response = await apiClient.get<unknown>(
        CENTRALIZED_AUDIT_LOGS_ENDPOINT,
        {
            params: buildRequestParams(filters, page),
        }
    );
    const envelope = isRecord(response.data) ? response.data : {};
    const payload = getResponseData(response.data);
    const rawRecords = Array.isArray(payload.records)
        ? payload.records.filter(isRecord)
        : [];
    const pagination = normalizePagination(payload.pagination, page);

    return {
        rawValue: response.data,
        envelope,
        payload,
        rawRecords,
        page: pagination.page,
        hasNext: pagination.hasNext,
    };
};

export const fetchCentralizedAuditLogs = async (
    filters: AuditLogFilters,
    options: FetchCentralizedAuditLogsOptions = {}
): Promise<FetchCentralizedAuditLogsResult> => {
    const requestFilters = resolveLatestRequestFilters(filters);
    const requestedServices = resolveRequestedServices(
        requestFilters.serviceName
    );
    const firstPageParams = buildRequestParams(requestFilters);
    const summaryRequest =
        options.includeSummary === false
            ? Promise.resolve(null)
            : apiClient.get<unknown>(LOGS_SUMMARY_ENDPOINT, {
                  params: firstPageParams,
              });

    const [summaryResult, centralizedResult] = await Promise.allSettled([
        summaryRequest,
        fetchCentralizedAuditLogsPage(requestFilters, 1),
    ]);

    if (centralizedResult.status === 'rejected') {
        throw centralizedResult.reason;
    }

    const centralizedPages = [centralizedResult.value];
    const maxPages = Math.min(
        Math.max(
            Math.floor(options.maxPages ?? CENTRALIZED_AUDIT_LOGS_MAX_PAGES),
            1
        ),
        CENTRALIZED_AUDIT_LOGS_MAX_PAGES
    );
    let nextPage = 2;

    // Guard against a bad backend pagination response causing an endless client loop.
    while (
        centralizedPages[centralizedPages.length - 1].hasNext &&
        centralizedPages.length < maxPages
    ) {
        centralizedPages.push(
            await fetchCentralizedAuditLogsPage(requestFilters, nextPage)
        );
        nextPage += 1;
    }

    const firstCentralizedPage = centralizedPages[0];
    const centralizedEnvelope = firstCentralizedPage.envelope;
    const centralizedPayload = firstCentralizedPage.payload;
    const recordsByKey = new Map<string, CentralizedAuditLog>();

    centralizedPages.forEach((page) => {
        page.rawRecords.forEach((record) => {
            const fallbackService = normalizeServiceName(
                typeof record.service_name === 'string'
                    ? record.service_name
                    : null,
                'auth-service'
            );
            const normalizedRecord = normalizeAuditLogRecord(
                fallbackService,
                record as unknown as AuditLogApiRecord
            );

            if (!requestedServices.includes(normalizedRecord.service_name)) {
                return;
            }

            const deduplicationKey = `${normalizedRecord.original_service_name}:${normalizedRecord.id}`;

            if (!recordsByKey.has(deduplicationKey)) {
                recordsByKey.set(deduplicationKey, normalizedRecord);
            }
        });
    });

    const records = Array.from(recordsByKey.values());

    records.sort(
        (left, right) => right.createdAtTimestamp - left.createdAtTimestamp
    );

    const fallbackSummary = buildFallbackSummaryFromCentralizedPayload(
        firstCentralizedPage.rawValue
    );
    const summary =
        summaryResult.status === 'fulfilled' && summaryResult.value !== null
            ? normalizeAdminLogsSummary(
                  summaryResult.value.data,
                  fallbackSummary
              )
            : fallbackSummary;
    const centralizedOverview = normalizeOverview(
        centralizedPayload.centralized_overview ?? centralizedPayload.overview
    );
    const reachedPageSafetyCap =
        centralizedPages.length >= maxPages &&
        maxPages >= CENTRALIZED_AUDIT_LOGS_MAX_PAGES &&
        centralizedPages[centralizedPages.length - 1].hasNext;

    const unavailableServices = (
        summary.unavailable_services.length > 0
            ? summary.unavailable_services
            : normalizeUnavailableServices(
                  centralizedPayload.unavailable_services
              )
    ).filter((serviceName) => requestedServices.includes(serviceName));
    const mergedOverview: AuditLogsOverview = {
        ...summary.centralized_overview,
        status:
            centralizedOverview.status !== 'unknown'
                ? centralizedOverview.status
                : summary.centralized_overview.status,
        total_logs:
            centralizedOverview.total_logs ??
            summary.centralized_overview.total_logs,
        returned_logs: records.length,
        source_count:
            centralizedOverview.source_count ??
            summary.centralized_overview.source_count,
        available_source_count:
            centralizedOverview.available_source_count ??
            summary.centralized_overview.available_source_count,
        unavailable_source_count:
            centralizedOverview.unavailable_source_count ??
            summary.centralized_overview.unavailable_source_count,
        latest_log_at:
            centralizedOverview.latest_log_at ??
            summary.centralized_overview.latest_log_at,
        duplicate_logs_removed:
            centralizedOverview.duplicate_logs_removed ??
            summary.centralized_overview.duplicate_logs_removed,
    };

    return {
        records,
        unavailableServices,
        overview: mergedOverview,
        generatedAt:
            readString(centralizedEnvelope.generated_at) ??
            readString(centralizedPayload.generated_at) ??
            summary.generated_at,
        summary: {
            ...summary,
            unavailable_services: unavailableServices,
            issues: {
                ...summary.issues,
                warnings: reachedPageSafetyCap
                    ? [
                          ...summary.issues.warnings,
                          {
                              code: 'audit_log_page_safety_cap_reached',
                              message:
                                  'Audit log pagination stopped at the client safety cap. Narrow the date range to load the remaining records.',
                              service_name: null,
                              details: `Fetched ${CENTRALIZED_AUDIT_LOGS_MAX_PAGES} pages from the centralized audit API.`,
                          },
                      ]
                    : summary.issues.warnings,
            },
            centralized_overview: mergedOverview,
        },
    };
};
