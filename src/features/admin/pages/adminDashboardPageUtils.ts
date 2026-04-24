import type { AdminDashboardDependencyEntry } from '../../../types/adminDashboard';

const SERVICE_DISPLAY_ORDER = [
    'auth-service',
    'campaign-service',
    'feedback-service',
    'forecast-service',
    'solutions-service',
    'weather-service',
] as const;

const SERVICE_LABELS: Record<string, string> = {
    'auth-service': 'Authentication',
    'campaign-service': 'Campaign',
    'feedback-service': 'Feedback',
    'forecast-service': 'Forecast',
    'solutions-service': 'Solutions',
    'weather-service': 'Weather',
};

const EMPTY_TEXT_VALUES = new Set([
    '',
    'unavailable',
    'unknown',
    'n/a',
    'na',
    'null',
    'undefined',
]);

export type AdminStatusTone = 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

export const formatNumber = (value: number | null | undefined): string => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return '—';
    }

    return new Intl.NumberFormat('en-US').format(value);
};

export const hasMeaningfulValue = (
    value: string | number | boolean | null | undefined
): boolean => {
    if (value === null || value === undefined) {
        return false;
    }

    if (typeof value === 'string') {
        return !EMPTY_TEXT_VALUES.has(value.trim().toLowerCase());
    }

    return true;
};

export const formatOptionalText = (
    value: string | null | undefined,
    placeholder = '-'
): string => {
    if (!hasMeaningfulValue(value)) {
        return placeholder;
    }

    return value!.trim();
};

export const formatOptionalDateTime = (
    value: string | null | undefined,
    placeholder = '-'
): string => {
    if (!hasMeaningfulValue(value)) {
        return placeholder;
    }

    const parsedDate = new Date(value as string);
    if (Number.isNaN(parsedDate.getTime())) {
        return placeholder;
    }

    return new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(parsedDate);
};

export const formatDateTime = (value: string | null | undefined): string => {
    return formatOptionalDateTime(value, 'Unavailable');
};

export const formatOptionalRelativeTime = (
    value: string | null | undefined,
    placeholder = '-'
): string => {
    if (!hasMeaningfulValue(value)) {
        return placeholder;
    }

    const parsedDate = new Date(value as string);
    if (Number.isNaN(parsedDate.getTime())) {
        return placeholder;
    }

    const diffMilliseconds = parsedDate.getTime() - Date.now();
    const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
    const minutes = Math.round(diffMilliseconds / (1000 * 60));

    if (Math.abs(minutes) < 60) {
        return formatter.format(minutes, 'minute');
    }

    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) {
        return formatter.format(hours, 'hour');
    }

    const days = Math.round(hours / 24);
    return formatter.format(days, 'day');
};

export const formatRelativeTime = (
    value: string | null | undefined
): string => {
    return formatOptionalRelativeTime(value, 'Unavailable');
};

export const formatOptionalLatency = (
    value: number | null | undefined,
    placeholder = '-'
): string => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return placeholder;
    }

    return `${value} ms`;
};

export const formatLatency = (value: number | null | undefined): string => {
    return formatOptionalLatency(value, 'Unavailable');
};

export const formatUptime = (
    value: number | null | undefined,
    placeholder = '-'
): string => {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
        return placeholder;
    }

    const totalSeconds = Math.floor(value);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    const segments: string[] = [];

    if (days > 0) {
        segments.push(`${days}d`);
    }

    if (hours > 0 || days > 0) {
        segments.push(`${hours}h`);
    }

    segments.push(`${minutes}m`);

    return segments.join(' ');
};

export const toTitleCase = (value: string): string => {
    return value
        .split(/[_\-.\s]+/)
        .filter(Boolean)
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(' ');
};

export const getServiceLabel = (serviceName: string): string => {
    return SERVICE_LABELS[serviceName] ?? toTitleCase(serviceName);
};

export const getServiceSortWeight = (serviceName: string): number => {
    const index = SERVICE_DISPLAY_ORDER.indexOf(
        serviceName as (typeof SERVICE_DISPLAY_ORDER)[number]
    );

    return index === -1 ? SERVICE_DISPLAY_ORDER.length : index;
};

export const getStatusTone = (status: string): AdminStatusTone => {
    if (status === 'healthy' || status === 'available') {
        return 'healthy';
    }

    if (status === 'degraded') {
        return 'degraded';
    }

    if (
        status === 'unhealthy' ||
        status === 'unavailable' ||
        status === 'critical'
    ) {
        return 'unhealthy';
    }

    return 'unknown';
};

export const getStatusLabel = (status: string): string => {
    if (status === 'unavailable') {
        return 'Unavailable';
    }

    return toTitleCase(status || 'unknown');
};

const formatMetadataValue = (
    key: string,
    value: string | number | boolean | null
): string => {
    if (value === null) {
        return 'Unavailable';
    }

    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }

    if (typeof value === 'number') {
        if (key.endsWith('_seconds')) {
            return `${formatNumber(value)} sec`;
        }

        if (key.endsWith('_minutes')) {
            return `${formatNumber(value)} min`;
        }

        return formatNumber(value);
    }

    if (key.endsWith('_at')) {
        return formatDateTime(value);
    }

    return value;
};

export const buildDependencyMetadataEntries = (
    dependency: AdminDashboardDependencyEntry
): Array<[string, string]> => {
    return Object.entries(dependency.metadata)
        .map(
            ([key, value]) =>
                [toTitleCase(key), formatMetadataValue(key, value)] as [
                    string,
                    string,
                ]
        )
        .filter(([, formattedValue]) => formattedValue.length > 0);
};

export const buildDependencyWarning = (
    label: string,
    dependencies: string[]
): string | null => {
    if (dependencies.length === 0) {
        return null;
    }

    return `${label}: ${dependencies.map((dependency) => toTitleCase(dependency)).join(', ')}.`;
};
