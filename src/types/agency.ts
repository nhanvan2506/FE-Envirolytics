export interface AgencyContactInformation {
    type?: string;
    description?: string;
    phone?: string;
    email?: string;
}

export interface Agency {
    id: string;
    name: string;
    email: string;
    domain?: string;
    location: string;
    logoUrl: string | null;
    contactInformation: AgencyContactInformation;
    isVerified: boolean;
    status: string;
    createdAt: string | null;
    updatedAt: string | null;
}

const AGENCY_PHONE_KEYS = ['phone'] as const;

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
    domain?: string;
    location: string;
    contactInformation: AgencyContactInformation;
    status?: string;
}

export type AgencyUpdatePayload = AgencyCreatePayload;
