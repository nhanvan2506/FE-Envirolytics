import type {
    Agency,
    AgencyContactInformation,
    AgencyCreatePayload,
    AgencyUpdatePayload,
} from '../types/agency';
import apiClient from './apiClient';

const AGENCIES_ENDPOINT = '/auth/agencies/';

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

const AGENCY_CONTACT_KEYS = ['type', 'description', 'phone', 'email'] as const;

const normalizeContactInformation = (
    value: unknown
): AgencyContactInformation => {
    if (!isRecord(value)) {
        return {};
    }

    return AGENCY_CONTACT_KEYS.reduce<AgencyContactInformation>(
        (contactInformation, key) => {
            const entryValue = value[key];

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
        isVerified: readBoolean(data.is_verified, false),
        status: readString(data.status),
        createdAt: readNullableString(data.created_at),
        updatedAt: readNullableString(data.updated_at),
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

const serializeAgencyPayload = (
    payload: AgencyCreatePayload | AgencyUpdatePayload
): Record<string, unknown> => ({
    name: payload.name.trim(),
    email: payload.email.trim(),
    location: payload.location.trim(),
    contact_information: payload.contactInformation,
    ...(payload.domain?.trim() ? { domain: payload.domain.trim() } : {}),
    ...(payload.status ? { status: payload.status } : {}),
});

export const createAgency = async (
    payload: AgencyCreatePayload
): Promise<Agency> => {
    const response = await apiClient.post<unknown>(
        AGENCIES_ENDPOINT,
        serializeAgencyPayload(payload)
    );

    return normalizeAgency(response.data);
};

export const updateAgency = async (
    agencyId: string,
    payload: AgencyUpdatePayload
): Promise<Agency> => {
    const response = await apiClient.patch<unknown>(
        `${AGENCIES_ENDPOINT}${agencyId}/`,
        serializeAgencyPayload(payload)
    );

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
