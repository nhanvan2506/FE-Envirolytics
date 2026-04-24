import type {
    Agency,
    AgencyContactInformation,
    AgencyCreatePayload,
    AgencyReportCreatePayload,
    AgencyReportPreviewAgency,
    AgencyReportPreviewContent,
    AgencyReportPreviewDocument,
    AgencyReportPreviewDocumentBlock,
    AgencyReportPreviewResponse,
    AgencyReportPreviewWorkbook,
    AgencyReportPreviewWorkbookColumn,
    AgencyReportPreviewWorkbookSheet,
} from '../types/agency';
import apiClient from './apiClient';

const AGENCIES_ENDPOINT = '/auth/agencies/';
const AGENCY_REPORT_ENDPOINT = '/auth/agencies/report/';
const AGENCY_REPORT_PREVIEW_ENDPOINT = '/auth/agencies/report/preview/';

const getAgencyVerifyEndpoint = (agencyId: string): string => {
    return `${AGENCIES_ENDPOINT}${agencyId}/verify/`;
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const readString = (value: unknown): string => {
    return typeof value === 'string' ? value.trim() : '';
};

const readNullableString = (value: unknown): string | null => {
    const resolvedValue = readString(value);
    return resolvedValue.length > 0 ? resolvedValue : null;
};

const readBoolean = (value: unknown, fallbackValue = false): boolean => {
    return typeof value === 'boolean' ? value : fallbackValue;
};

const readUnknownValue = (
    value: unknown
): Record<string, unknown> | unknown[] | string | number | boolean | null => {
    if (
        isRecord(value) ||
        Array.isArray(value) ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    ) {
        return value;
    }

    return null;
};

const getResponseData = (value: unknown): Record<string, unknown> => {
    if (!isRecord(value)) {
        return {};
    }

    return isRecord(value.data) ? value.data : value;
};

const getAgencyCollection = (value: unknown): unknown[] => {
    if (Array.isArray(value)) {
        return value;
    }

    if (!isRecord(value)) {
        return [];
    }

    if (Array.isArray(value.data)) {
        return value.data;
    }

    const payload = getResponseData(value);

    if (Array.isArray(payload.results)) {
        return payload.results;
    }

    if (Array.isArray(payload.agencies)) {
        return payload.agencies;
    }

    if (Array.isArray(payload.items)) {
        return payload.items;
    }

    return [];
};

const getRecordCollection = (value: unknown): Record<string, unknown>[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter(isRecord);
};

const getStringCollection = (value: unknown): string[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .map((entryValue) => readString(entryValue))
        .filter((entryValue) => entryValue.length > 0);
};

const normalizeContactInformation = (
    value: unknown
): AgencyContactInformation => {
    if (!isRecord(value)) {
        return {};
    }

    return Object.entries(value).reduce<AgencyContactInformation>(
        (contactInformation, [key, entryValue]) => {
            if (
                typeof entryValue === 'string' &&
                entryValue.trim().length > 0
            ) {
                contactInformation[key] = entryValue.trim();
                return contactInformation;
            }

            if (
                typeof entryValue === 'number' ||
                typeof entryValue === 'boolean'
            ) {
                contactInformation[key] = String(entryValue);
            }

            return contactInformation;
        },
        {}
    );
};

const normalizeAgency = (value: unknown): Agency => {
    const data = getResponseData(value);

    return {
        id: readString(data.id),
        name: readString(data.name),
        email: readString(data.email),
        domain: readString(data.domain),
        location: readString(data.location),
        logoUrl: readNullableString(data.logo_url),
        contactInformation: normalizeContactInformation(
            data.contact_information
        ),
        reportRecipientEmail: readString(data.report_recipient_email),
        acceptsSituationalReports: readBoolean(
            data.accepts_situational_reports,
            false
        ),
        isVerified: readBoolean(data.is_verified, false),
        status: readString(data.status),
        createdAt: readNullableString(data.created_at),
        updatedAt: readNullableString(data.updated_at),
    };
};

const normalizeReportPreviewAgency = (
    value: unknown
): AgencyReportPreviewAgency => {
    const data = getResponseData(value);

    return {
        id: readString(data.id),
        name: readString(data.name),
        email: readString(data.email),
        location: readString(data.location),
    };
};

const normalizeReportPreviewBlock = (
    value: unknown
): AgencyReportPreviewDocumentBlock => {
    const data = getResponseData(value);

    return {
        type: readString(data.type),
        ...(readNullableString(data.label)
            ? { label: readString(data.label) }
            : {}),
        ...(readNullableString(data.text)
            ? { text: readString(data.text) }
            : {}),
        ...(getStringCollection(data.items).length > 0
            ? { items: getStringCollection(data.items) }
            : {}),
    };
};

const normalizeReportPreviewWorkbookColumn = (
    value: unknown
): AgencyReportPreviewWorkbookColumn => {
    const data = getResponseData(value);

    return {
        key: readString(data.key),
        label: readString(data.label),
    };
};

const normalizeReportPreviewWorkbookSheet = (
    value: unknown
): AgencyReportPreviewWorkbookSheet => {
    const data = getResponseData(value);

    return {
        name: readString(data.name),
        columns: getRecordCollection(data.columns).map(
            normalizeReportPreviewWorkbookColumn
        ),
        rows: getRecordCollection(data.rows),
    };
};

const normalizeReportPreviewContent = (
    value: unknown
): AgencyReportPreviewContent => {
    const data = getResponseData(value);

    if (readString(data.kind) === 'workbook') {
        const workbook: AgencyReportPreviewWorkbook = {
            kind: 'workbook',
            sheets: getRecordCollection(data.sheets).map(
                normalizeReportPreviewWorkbookSheet
            ),
        };

        return workbook;
    }

    const document: AgencyReportPreviewDocument = {
        kind: 'document',
        mimeType: readString(data.mime_type),
        renderMode: readString(data.render_mode),
        metadata: isRecord(data.metadata) ? data.metadata : {},
        blocks: getRecordCollection(data.blocks).map(
            normalizeReportPreviewBlock
        ),
    };

    return document;
};

const normalizeAgencyReportPreview = (
    value: unknown
): AgencyReportPreviewResponse => {
    const data = getResponseData(value);
    const reportData = getResponseData(data.report);

    return {
        format: readString(data.format),
        report: {
            title: readString(reportData.title),
            summary: readString(reportData.summary),
            location: readString(reportData.location),
            format: readString(reportData.format),
            scenario: readString(reportData.scenario),
            actionPlan: readString(reportData.action_plan),
            forecastData: readUnknownValue(reportData.forecast_data),
            contactEmail: readString(reportData.contact_email),
            contactInformation: normalizeContactInformation(
                reportData.contact_information
            ),
            generatedAt: readString(reportData.generated_at),
            primaryAgency: normalizeReportPreviewAgency(
                reportData.primary_agency
            ),
            agencies: getRecordCollection(reportData.agencies).map(
                normalizeReportPreviewAgency
            ),
        },
        preview: normalizeReportPreviewContent(data.preview),
    };
};

const buildAgencyReportRequestPayload = (
    payload: AgencyReportCreatePayload
): Record<string, unknown> => {
    return {
        title: payload.title.trim(),
        summary: payload.summary.trim(),
        location: payload.location.trim(),
        author: {
            name: readString(payload.author.name),
            email: readString(payload.author.email),
        },
        contact_information: payload.contactInformation ?? {},
        format: payload.format ?? 'excel',
        scenario: payload.scenario?.trim() ?? '',
        action_plan: payload.actionPlan?.trim() ?? '',
        forecast_data: payload.forecastData ?? {},
    };
};

export const listAgencies = async (search?: string): Promise<Agency[]> => {
    const response = await apiClient.get<unknown>(AGENCIES_ENDPOINT, {
        params: search?.trim().length ? { search: search.trim() } : undefined,
    });
    return getAgencyCollection(response.data).map((agency) =>
        normalizeAgency(agency)
    );
};

export const getAgency = async (agencyId: string): Promise<Agency> => {
    const response = await apiClient.get<unknown>(
        `${AGENCIES_ENDPOINT}${agencyId}/`
    );
    return normalizeAgency(response.data);
};

export const createAgency = async (
    payload: AgencyCreatePayload
): Promise<Agency> => {
    const response = await apiClient.post<unknown>(AGENCIES_ENDPOINT, {
        name: payload.name.trim(),
        email: payload.email.trim(),
        domain: payload.domain.trim(),
        location: payload.location.trim(),
        contact_information: payload.contactInformation,
        report_recipient_email: payload.reportRecipientEmail.trim(),
        accepts_situational_reports: payload.acceptsSituationalReports,
        ...(payload.status ? { status: payload.status } : {}),
    });

    return normalizeAgency(response.data);
};

export const uploadAgencyLogo = async (
    agencyId: string,
    logo: File
): Promise<Agency> => {
    const formData = new FormData();
    formData.append('logo', logo);

    const response = await apiClient.patch<unknown>(
        `${AGENCIES_ENDPOINT}${agencyId}/logo/`,
        formData,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }
    );

    return normalizeAgency(response.data);
};

export const verifyAgency = async (agencyId: string): Promise<Agency> => {
    const response = await apiClient.patch<unknown>(
        getAgencyVerifyEndpoint(agencyId),
        {}
    );
    return normalizeAgency(response.data);
};

export const previewAgencyReport = async (
    payload: AgencyReportCreatePayload
): Promise<AgencyReportPreviewResponse> => {
    const response = await apiClient.post<unknown>(
        AGENCY_REPORT_PREVIEW_ENDPOINT,
        buildAgencyReportRequestPayload(payload)
    );

    return normalizeAgencyReportPreview(response.data);
};

export const submitAgencyReport = async (
    payload: AgencyReportCreatePayload
): Promise<void> => {
    await apiClient.post(
        AGENCY_REPORT_ENDPOINT,
        buildAgencyReportRequestPayload(payload)
    );
};
