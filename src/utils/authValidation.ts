import { VIETNAM_PROVINCES } from '../config/vietnam-province';

export type FieldErrors = Partial<Record<string, string[]>>;

export interface ParsedBackendValidation {
    fieldErrors: FieldErrors;
    generalErrors: string[];
    message: string;
}

export const USERNAME_REQUIREMENT =
    '3-20 characters. Start with a lowercase letter; use lowercase letters, digits, and underscores only.';
export const PASSWORD_REQUIREMENT =
    '8-128 characters with uppercase, lowercase, number, special character, and no spaces.';
export const LOGIN_PASSWORD_REQUIREMENT = PASSWORD_REQUIREMENT;
export const EMAIL_REQUIREMENT =
    'Required email address, up to 254 characters.';
export const NAME_REQUIREMENT =
    '2-50 letters. Vietnamese characters are allowed; use single spaces only.';
export const PHONE_REQUIREMENT =
    '10-15 digits, starts with 0 or +84, and no spaces or extra symbols.';
export const REGION_REQUIREMENT = 'Select a valid province/city from the list.';

const FIELD_LABELS: Record<string, string> = {
    username: 'Username',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    confirm_password: 'Confirm password',
    first_name: 'First name',
    last_name: 'Last name',
    phone: 'Phone',
    region_id: 'Location',
    role: 'Role',
    status: 'Status',
};

const USERNAME_PATTERN = /^[a-z][a-z0-9_]{2,19}$/;
const NAME_PATTERN = /^\p{L}+(?: \p{L}+)*$/u;
const PHONE_PATTERN = /^(0\d{9,14}|\+84\d{8,13})$/;
const VALID_REGION_IDS = new Set(
    VIETNAM_PROVINCES.map((province) => province.code)
);

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const formatFieldName = (fieldName: string): string => {
    return (
        FIELD_LABELS[fieldName] ??
        fieldName
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (letter) => letter.toUpperCase())
    );
};

const appendFieldError = (
    fieldErrors: FieldErrors,
    fieldName: string,
    message: string
): void => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
        return;
    }

    fieldErrors[fieldName] = [
        ...(fieldErrors[fieldName] ?? []),
        trimmedMessage,
    ];
};

const flattenMessages = (value: unknown): string[] => {
    if (typeof value === 'string') {
        return value.trim() ? [value.trim()] : [];
    }

    if (Array.isArray(value)) {
        return value.flatMap((entry) => flattenMessages(entry));
    }

    if (isRecord(value)) {
        return Object.entries(value).flatMap(([key, nestedValue]) =>
            flattenMessages(nestedValue).map(
                (message) => `${formatFieldName(key)}: ${message}`
            )
        );
    }

    return [];
};

const getResponseData = (error: unknown): unknown => {
    if (
        isRecord(error) &&
        isRecord(error.response) &&
        Object.prototype.hasOwnProperty.call(error.response, 'data')
    ) {
        return error.response.data;
    }

    return undefined;
};

export const getErrorStatus = (error: unknown): number | null => {
    if (isRecord(error) && isRecord(error.response)) {
        const { status } = error.response;
        return typeof status === 'number' ? status : null;
    }

    return null;
};

export const parseBackendValidation = (
    error: unknown,
    fallbackMessage: string
): ParsedBackendValidation => {
    const fieldErrors: FieldErrors = {};
    const generalErrors: string[] = [];
    const data = getResponseData(error);

    if (typeof data === 'string' && data.trim()) {
        generalErrors.push(data.trim());
    } else if (isRecord(data)) {
        Object.entries(data).forEach(([key, value]) => {
            const messages = flattenMessages(value);

            if (key === 'detail' || key === 'message' || key === 'error') {
                generalErrors.push(...messages);
                return;
            }

            if (key === 'non_field_errors' || key === 'nonFieldErrors') {
                generalErrors.push(...messages);
                return;
            }

            messages.forEach((message) => {
                appendFieldError(fieldErrors, key, message);
            });
        });
    }

    if (
        generalErrors.length === 0 &&
        Object.keys(fieldErrors).length === 0 &&
        error instanceof Error &&
        error.message.trim()
    ) {
        generalErrors.push(error.message.trim());
    }

    const fieldMessages = Object.entries(fieldErrors).flatMap(
        ([fieldName, messages]) =>
            (messages ?? []).map(
                (message) => `${formatFieldName(fieldName)}: ${message}`
            )
    );
    const allMessages = [...generalErrors, ...fieldMessages];

    return {
        fieldErrors,
        generalErrors,
        message:
            allMessages.length > 0 ? allMessages.join('\n') : fallbackMessage,
    };
};

export const hasFieldErrors = (fieldErrors: FieldErrors): boolean => {
    return Object.values(fieldErrors).some(
        (messages) => (messages ?? []).length > 0
    );
};

export const getFirstFieldError = (
    fieldErrors: FieldErrors,
    fieldName: string
): string | null => {
    return fieldErrors[fieldName]?.[0] ?? null;
};

export const validateUsername = (value: string): string | null => {
    if (!value.trim()) {
        return 'Username is required.';
    }

    if (value !== value.trim() || value.includes(' ')) {
        return 'Username cannot include spaces.';
    }

    if (!USERNAME_PATTERN.test(value)) {
        return 'Username must be 3-20 characters, start with a lowercase letter, and use only lowercase letters, digits, or underscores.';
    }

    return null;
};

export const validateEmail = (value: string): string | null => {
    const email = value.trim();

    if (!email) {
        return 'Email is required.';
    }

    if (email.length > 254) {
        return 'Email must be 254 characters or fewer.';
    }

    if (/\s/.test(email)) {
        return 'Email cannot include spaces.';
    }

    const parts = email.split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
        return 'Enter a valid email address.';
    }

    const [localPart, domainPart] = parts;
    if (
        localPart.startsWith('.') ||
        localPart.endsWith('.') ||
        domainPart.startsWith('.') ||
        domainPart.endsWith('.') ||
        email.includes('..') ||
        !domainPart.includes('.') ||
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
    ) {
        return 'Enter a valid email address.';
    }

    const domainSegments = domainPart.split('.');
    const topLevelSegment = domainSegments[domainSegments.length - 1] ?? '';
    if (
        domainSegments.some((segment) => !segment) ||
        topLevelSegment.length < 2
    ) {
        return 'Enter a valid email address.';
    }

    return null;
};

export const validatePassword = (value: string): string | null => {
    if (!value) {
        return 'Password is required.';
    }

    if (value.length < 8 || value.length > 128) {
        return 'Password must be 8-128 characters long.';
    }

    if (/\s/.test(value)) {
        return 'Password cannot include spaces.';
    }

    if (!/[A-Z]/.test(value)) {
        return 'Password must include at least one uppercase letter.';
    }

    if (!/[a-z]/.test(value)) {
        return 'Password must include at least one lowercase letter.';
    }

    if (!/\d/.test(value)) {
        return 'Password must include at least one digit.';
    }

    if (!/[^A-Za-z0-9\s]/.test(value)) {
        return 'Password must include at least one special character.';
    }

    return null;
};

export const validateLoginPassword = (value: string): string | null => {
    return validatePassword(value);
};

export const validateName = (value: string, label: string): string | null => {
    if (!value.trim()) {
        return `${label} is required.`;
    }

    if (value !== value.trim()) {
        return `${label} cannot start or end with spaces.`;
    }

    if (/\s{2,}/.test(value)) {
        return `${label} cannot include multiple spaces in a row.`;
    }

    if (value.length < 2 || value.length > 50) {
        return `${label} must be 2-50 characters long.`;
    }

    if (!NAME_PATTERN.test(value)) {
        return `${label} can contain letters and single spaces only.`;
    }

    return null;
};

export const validatePhone = (value: string): string | null => {
    if (!value.trim()) {
        return 'Phone is required.';
    }

    if (value !== value.trim() || /\s/.test(value)) {
        return 'Phone cannot include spaces.';
    }

    if (!PHONE_PATTERN.test(value)) {
        return 'Phone must start with 0 or +84 and contain 10-15 digits total.';
    }

    return null;
};

export const validateRegionId = (
    value: string | number | null
): string | null => {
    if (value === null || value === '') {
        return 'Location is required.';
    }

    const regionId = Number(value);

    if (!Number.isInteger(regionId) || !VALID_REGION_IDS.has(regionId)) {
        return 'Select a valid province/city from the list.';
    }

    return null;
};
