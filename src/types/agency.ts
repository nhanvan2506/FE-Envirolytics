export interface AgencyContactInformation {
    [key: string]: string;
}

export interface Agency {
    id: string;
    name: string;
    email: string;
    domain: string;
    location: string;
    logoUrl: string | null;
    contactInformation: AgencyContactInformation;
    reportRecipientEmail: string;
    acceptsSituationalReports: boolean;
    isVerified: boolean;
    status: string;
    createdAt: string | null;
    updatedAt: string | null;
}

const AGENCY_PHONE_KEYS = ['phone', 'phoneNumber', 'phone_number'] as const;

export const normalizeAgencyPhoneValue = (value: string): string => {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
        return '';
    }

    const normalizedValue = trimmedValue.replace(/[\s().-]+/g, '');

    if (
        normalizedValue.startsWith('84') &&
        !normalizedValue.startsWith('+84')
    ) {
        return `+${normalizedValue}`;
    }

    return normalizedValue;
};

export const getAgencyPhoneValue = (
    agency: Agency | null | undefined
): string => {
    if (!agency) {
        return '';
    }

    for (const key of AGENCY_PHONE_KEYS) {
        const rawValue = agency.contactInformation[key];
        if (typeof rawValue !== 'string') {
            continue;
        }

        const normalizedValue = normalizeAgencyPhoneValue(rawValue);
        if (normalizedValue) {
            return normalizedValue;
        }
    }

    return '';
};

export interface AgencyCreatePayload extends Record<string, unknown> {
    name: string;
    email: string;
    domain: string;
    location: string;
    contactInformation: AgencyContactInformation;
    reportRecipientEmail: string;
    acceptsSituationalReports: boolean;
    status?: string;
}

export type AgencyReportFormat = 'pdf' | 'excel';

export interface AgencyReportAuthor {
    name: string;
    email: string;
}

export interface AgencyReportCreatePayload extends Record<string, unknown> {
    title: string;
    summary: string;
    location: string;
    author: AgencyReportAuthor;
    contactInformation?: AgencyContactInformation;
    format?: AgencyReportFormat;
    scenario?: string;
    actionPlan?: string;
    forecastData?: Record<string, unknown>;
}

export interface AgencyReportPreviewAgency {
    id: string;
    name: string;
    email: string;
    location: string;
}

export interface AgencyReportPreviewDocumentBlock {
    type: string;
    label?: string;
    text?: string;
    items?: string[];
}

export interface AgencyReportPreviewDocument {
    kind: 'document';
    mimeType: string;
    renderMode: string;
    metadata: Record<string, unknown>;
    blocks: AgencyReportPreviewDocumentBlock[];
}

export interface AgencyReportPreviewWorkbookColumn {
    key: string;
    label: string;
}

export interface AgencyReportPreviewWorkbookSheet {
    name: string;
    columns: AgencyReportPreviewWorkbookColumn[];
    rows: Array<Record<string, unknown>>;
}

export interface AgencyReportPreviewWorkbook {
    kind: 'workbook';
    sheets: AgencyReportPreviewWorkbookSheet[];
}

export type AgencyReportPreviewContent =
    | AgencyReportPreviewDocument
    | AgencyReportPreviewWorkbook;

export interface AgencyReportPreviewReport {
    title: string;
    summary: string;
    location: string;
    format: string;
    scenario: string;
    actionPlan: string;
    forecastData:
        | Record<string, unknown>
        | unknown[]
        | string
        | number
        | boolean
        | null;
    contactEmail: string;
    contactInformation: AgencyContactInformation;
    generatedAt: string;
    primaryAgency: AgencyReportPreviewAgency;
    agencies: AgencyReportPreviewAgency[];
}

export interface AgencyReportPreviewResponse {
    format: string;
    report: AgencyReportPreviewReport;
    preview: AgencyReportPreviewContent;
}
