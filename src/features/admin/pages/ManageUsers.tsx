import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    FiAlertCircle,
    FiClock,
    FiEdit2,
    FiLock,
    FiPlus,
    FiRefreshCw,
    FiSearch,
    FiShield,
    FiTrash2,
    FiUser,
    FiUserCheck,
    FiUsers,
    FiX,
} from 'react-icons/fi';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import UserAvatar from '../../../components/UserAvatar';
import {
    getProvinceName,
    VIETNAM_PROVINCES,
} from '../../../config/vietnam-province';
import {
    createAdminUser,
    deleteAdminUser,
    fetchAdminUsers,
    fetchAdminUsersSummary,
    updateAdminUser,
    type AdminUserCreatePayload,
    type AdminUserRecord,
    type AdminUsersSummaryIssue,
    type AdminUsersSummaryResponse,
    type AdminUserUpdatePayload,
} from '../../../services/adminUsersService';
import { listAgencies } from '../../../services/agenciesService';
import { getAgencyPhoneValue, type Agency } from '../../../types/agency';
import {
    getFirstFieldError,
    hasFieldErrors,
    NAME_REQUIREMENT,
    parseBackendValidation,
    PHONE_REQUIREMENT,
    REGION_REQUIREMENT,
    validateEmail,
    validateName,
    validatePassword,
    validatePhone,
    validateRegionId,
    validateUsername,
    type FieldErrors,
} from '../../../utils/authValidation';
import styles from './ManageUsers.module.css';

const ROLE_COLORS = ['#1b7b4f', '#2563eb', '#7c3aed'] as const;

const USER_ROLE_OPTIONS = [
    { value: 'admin', label: 'Admin' },
    { value: 'local_government', label: 'Local Government' },
    { value: 'citizen', label: 'Citizen' },
] as const;

const USER_STATUS_OPTIONS = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'suspended', label: 'Suspended' },
] as const;

const PROVINCE_OPTIONS = VIETNAM_PROVINCES.map((province) => ({
    value: province.code.toString(),
    label: province.name,
}));

const ROLE_REQUIREMENT = 'Select one of the supported roles.';
const STATUS_REQUIREMENT = 'Select the account status.';
const CREATE_USERNAME_HINT = '3-20 lowercase characters.';
const CREATE_PASSWORD_HINT = '8-128 chars, mixed format.';

type FormMode = 'create' | 'edit';

type FeedbackState = {
    tone: 'success' | 'error';
    message: string;
} | null;

interface UserFormValues {
    username: string;
    password: string;
    email: string;
    first_name: string;
    last_name: string;
    agency: string;
    phone: string;
    region_id: string;
    role: string;
    status: string;
}

const EMPTY_FORM_VALUES: UserFormValues = {
    username: '',
    password: '',
    email: '',
    first_name: '',
    last_name: '',
    agency: '',
    phone: '',
    region_id: '',
    role: 'citizen',
    status: 'active',
};

const formatNumber = (value: number | null | undefined): string => {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        return '—';
    }

    return new Intl.NumberFormat('en-US').format(value);
};

const formatDateTime = (value: string | null | undefined): string => {
    if (!value) {
        return 'Unavailable';
    }

    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(parsedDate);
};

const toTitleCase = (value: string): string => {
    return value
        .split(/[_\-.\s]+/)
        .filter(Boolean)
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(' ');
};

const getStatusLabel = (status: string): string => {
    if (status === 'unavailable') {
        return 'Unavailable';
    }

    return status ? toTitleCase(status) : 'Unknown';
};

const formatRoleLabel = (role: string): string => {
    return toTitleCase(role);
};

const isKnownProvinceId = (regionId: number): boolean => {
    return VIETNAM_PROVINCES.some((province) => province.code === regionId);
};

const getProvinceDisplayName = (
    regionId: number | null | undefined
): string => {
    if (typeof regionId !== 'number' || !Number.isInteger(regionId)) {
        return 'Unavailable';
    }

    const provinceName = getProvinceName(regionId);
    return provinceName === String(regionId)
        ? `Unknown province (ID: ${regionId})`
        : provinceName;
};

const buildProvinceOptions = (
    regionId: string
): Array<{ value: string; label: string }> => {
    const normalizedRegionId = normalizeRegionId(regionId);

    if (normalizedRegionId === null || isKnownProvinceId(normalizedRegionId)) {
        return PROVINCE_OPTIONS;
    }

    return [
        {
            value: normalizedRegionId.toString(),
            label: getProvinceDisplayName(normalizedRegionId),
        },
        ...PROVINCE_OPTIONS,
    ];
};

const isSupportedUserRole = (role: string): boolean => {
    return USER_ROLE_OPTIONS.some((option) => option.value === role);
};

const isSupportedUserStatus = (status: string): boolean => {
    return USER_STATUS_OPTIONS.some((option) => option.value === status);
};

const getEditableUserRole = (role: string): string => {
    const normalizedRole = role.trim().toLowerCase();
    return isSupportedUserRole(normalizedRole) ? normalizedRole : 'citizen';
};

const getEditableUserStatus = (status: string): string => {
    const normalizedStatus = status.trim().toLowerCase();
    return isSupportedUserStatus(normalizedStatus)
        ? normalizedStatus
        : 'active';
};

const getStatusBadgeClassName = (status: string): string => {
    const normalizedStatus = status.trim().toLowerCase();
    const toneClassName =
        styles[`status-${normalizedStatus}`] ?? styles['status-unknown'];

    return `${styles.statusBadge} ${toneClassName}`;
};

const buildIssueMessage = (issue: AdminUsersSummaryIssue): string => {
    return `${toTitleCase(issue.code)}: ${issue.message}`;
};

const formatDependencyList = (dependencies: string[]): string => {
    if (dependencies.length === 0) {
        return '';
    }

    return dependencies.map((dependency) => toTitleCase(dependency)).join(', ');
};

const buildUserSearchIndex = (user: AdminUserRecord): string => {
    return [
        user.username,
        user.full_name,
        user.email,
        user.phone,
        user.role,
        user.status,
        getProvinceDisplayName(user.region_id),
        user.region_id?.toString() ?? '',
    ]
        .join(' ')
        .toLowerCase();
};

const normalizeRegionId = (value: string): number | null => {
    const parsedValue = Number(value);

    if (!Number.isInteger(parsedValue) || parsedValue < 0 || parsedValue > 99) {
        return null;
    }

    return parsedValue;
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const humanizeFieldName = (fieldName: string): string => {
    if (fieldName === 'non_field_errors') {
        return 'Error';
    }

    return toTitleCase(fieldName);
};

const formatValidationValue = (value: unknown): string[] => {
    if (typeof value === 'string') {
        return value.trim().length > 0 ? [value] : [];
    }

    if (Array.isArray(value)) {
        return value.flatMap((entry) => formatValidationValue(entry));
    }

    if (isRecord(value)) {
        return Object.entries(value).flatMap(([fieldName, fieldValue]) =>
            formatValidationValue(fieldValue).map(
                (message) => `${humanizeFieldName(fieldName)}: ${message}`
            )
        );
    }

    return [];
};

const getErrorResponseData = (error: unknown): unknown => {
    if (
        isRecord(error) &&
        isRecord(error.response) &&
        'data' in error.response
    ) {
        return error.response.data;
    }

    return undefined;
};

const formatMutationError = (
    error: unknown,
    fallbackMessage: string
): string => {
    const data = getErrorResponseData(error);

    if (typeof data === 'string' && data.trim().length > 0) {
        return data;
    }

    if (isRecord(data)) {
        const messages = Object.entries(data)
            .flatMap(([fieldName, value]) =>
                formatValidationValue(value).map(
                    (message) => `${humanizeFieldName(fieldName)}: ${message}`
                )
            )
            .filter((message) => message.trim().length > 0);

        if (messages.length > 0) {
            return messages.join(' ');
        }
    }

    if (error instanceof Error && error.message.trim().length > 0) {
        return error.message;
    }

    return fallbackMessage;
};

const createFormValuesFromUser = (user: AdminUserRecord): UserFormValues => ({
    username: user.username,
    password: '',
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    agency: '',
    phone: user.phone,
    region_id: user.region_id?.toString() ?? '',
    role: getEditableUserRole(user.role),
    status: getEditableUserStatus(user.status),
});

const buildFullName = (
    firstName: string,
    lastName: string,
    username: string
): string => {
    const resolvedFullName = [firstName, lastName]
        .filter(Boolean)
        .join(' ')
        .trim();

    return resolvedFullName || username;
};

const reconcileUpdatedUser = (
    currentUser: AdminUserRecord,
    submittedPayload: AdminUserUpdatePayload,
    responseUser: Partial<AdminUserRecord>
): AdminUserRecord => {
    const username = responseUser.username || currentUser.username;
    const email = responseUser.email || currentUser.email;
    const firstName =
        responseUser.first_name ??
        submittedPayload.first_name ??
        currentUser.first_name;
    const lastName =
        responseUser.last_name ??
        submittedPayload.last_name ??
        currentUser.last_name;
    const phone =
        responseUser.phone ?? submittedPayload.phone ?? currentUser.phone;
    const regionId =
        responseUser.region_id ??
        submittedPayload.region_id ??
        currentUser.region_id;
    const role =
        responseUser.role && responseUser.role !== 'unknown'
            ? responseUser.role
            : submittedPayload.role || currentUser.role;
    const status =
        responseUser.status && responseUser.status !== 'unknown'
            ? responseUser.status
            : submittedPayload.status || currentUser.status;

    return {
        ...currentUser,
        ...responseUser,
        username,
        email,
        first_name: firstName,
        last_name: lastName,
        full_name: buildFullName(firstName, lastName, username),
        phone,
        region_id: regionId,
        role,
        status,
        avatar_url: responseUser.avatar_url ?? currentUser.avatar_url,
        created_at: responseUser.created_at ?? currentUser.created_at,
        updated_at: responseUser.updated_at ?? currentUser.updated_at,
    };
};

const replaceUserInCollection = (
    users: AdminUserRecord[],
    updatedUser: AdminUserRecord
): AdminUserRecord[] => {
    const nextUsers = users.map((user) =>
        user.id === updatedUser.id ? updatedUser : user
    );

    return nextUsers.some((user) => user.id === updatedUser.id)
        ? nextUsers
        : users;
};

const ManageUsers: React.FC = () => {
    const [summary, setSummary] = useState<AdminUsersSummaryResponse | null>(
        null
    );
    const [users, setUsers] = useState<AdminUserRecord[]>([]);
    const [agencies, setAgencies] = useState<Agency[]>([]);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [usersLoading, setUsersLoading] = useState(true);
    const [summaryError, setSummaryError] = useState<string | null>(null);
    const [usersError, setUsersError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<FeedbackState>(null);
    const [lastRequestedAt, setLastRequestedAt] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [formMode, setFormMode] = useState<FormMode | null>(null);
    const [formValues, setFormValues] =
        useState<UserFormValues>(EMPTY_FORM_VALUES);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [editingUserId, setEditingUserId] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
    const createFormPanelRef = useRef<HTMLElement | null>(null);
    const createUsernameInputRef = useRef<HTMLInputElement | null>(null);
    const editSubmitInFlightRef = useRef(false);

    const loadPageData = useCallback(async () => {
        setSummaryLoading(true);
        setUsersLoading(true);
        setSummaryError(null);
        setUsersError(null);

        const [summaryResult, usersResult] = await Promise.allSettled([
            fetchAdminUsersSummary(),
            fetchAdminUsers(),
        ]);

        if (summaryResult.status === 'fulfilled') {
            setSummary(summaryResult.value);
        } else {
            console.error(
                'Failed to load admin users summary:',
                summaryResult.reason
            );
            setSummary(null);
            setSummaryError(
                'Unable to load the user administration summary right now.'
            );
        }

        if (usersResult.status === 'fulfilled') {
            setUsers(usersResult.value);
            setSelectedUserId((previousUserId) => {
                if (
                    previousUserId &&
                    usersResult.value.some((user) => user.id === previousUserId)
                ) {
                    return previousUserId;
                }

                return usersResult.value[0]?.id ?? null;
            });
        } else {
            console.error(
                'Failed to load admin users list:',
                usersResult.reason
            );
            setUsers([]);
            setSelectedUserId(null);
            setUsersError('Unable to load the users list right now.');
        }

        setLastRequestedAt(new Date().toISOString());
        setSummaryLoading(false);
        setUsersLoading(false);
    }, []);

    useEffect(() => {
        void loadPageData();
    }, [loadPageData]);

    useEffect(() => {
        let isMounted = true;

        const loadAgencies = async () => {
            try {
                const availableAgencies = await listAgencies();
                if (isMounted) {
                    setAgencies(availableAgencies);
                }
            } catch (loadError) {
                console.error(
                    'Failed to load agencies for user management:',
                    loadError
                );
                if (isMounted) {
                    setAgencies([]);
                }
            }
        };

        void loadAgencies();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        if (formMode !== 'create') {
            return undefined;
        }

        const frameId = window.requestAnimationFrame(() => {
            createFormPanelRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
            createUsernameInputRef.current?.focus({ preventScroll: true });
        });

        return () => {
            window.cancelAnimationFrame(frameId);
        };
    }, [formMode]);

    const roleChartData = useMemo(() => {
        if (!summary) {
            return [];
        }

        return [
            {
                role: 'Admins',
                users: summary.counts_by_role.admin ?? 0,
            },
            {
                role: 'Local Gov',
                users: summary.counts_by_role.local_government ?? 0,
            },
            {
                role: 'Civilian',
                users: summary.counts_by_role.civilian ?? 0,
            },
        ];
    }, [summary]);

    const statusChartData = useMemo(() => {
        if (!summary) {
            return [];
        }

        return [
            {
                metric: 'Active',
                value: summary.totals.active_users ?? 0,
            },
            {
                metric: 'Inactive',
                value: summary.totals.inactive_users ?? 0,
            },
            {
                metric: 'Suspended',
                value: summary.totals.suspended_users ?? 0,
            },
            {
                metric: 'Locked',
                value: summary.totals.locked_users ?? 0,
            },
            {
                metric: `New (${summary.recently_created_users.window})`,
                value: summary.recently_created_users.count ?? 0,
            },
        ];
    }, [summary]);

    const issueMessages = useMemo(() => {
        if (!summary) {
            return {
                errors: [] as string[],
                warnings: [] as string[],
            };
        }

        return {
            errors: summary.issues.errors.map(buildIssueMessage),
            warnings: summary.issues.warnings.map(buildIssueMessage),
        };
    }, [summary]);

    const dependencyWarning = useMemo(() => {
        if (!summary || summary.unavailable_dependencies.length === 0) {
            return null;
        }

        return `Unavailable dependencies: ${formatDependencyList(summary.unavailable_dependencies)}.`;
    }, [summary]);

    const filteredUsers = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLowerCase();

        if (!normalizedQuery) {
            return users;
        }

        return users.filter((user) =>
            buildUserSearchIndex(user).includes(normalizedQuery)
        );
    }, [searchQuery, users]);

    const selectedUser = useMemo(() => {
        const explicitSelection = users.find(
            (user) => user.id === selectedUserId
        );
        return explicitSelection ?? users[0] ?? null;
    }, [selectedUserId, users]);

    const provinceOptions = useMemo(() => {
        return buildProvinceOptions(formValues.region_id);
    }, [formValues.region_id]);

    const openCreateForm = () => {
        setFeedback(null);
        setFieldErrors({});
        setFormMode('create');
        setEditingUserId(null);
        setFormValues(EMPTY_FORM_VALUES);
    };

    const openEditForm = (user: AdminUserRecord) => {
        setFeedback(null);
        setFieldErrors({});
        setFormMode('edit');
        setEditingUserId(user.id);
        setSelectedUserId(user.id);
        setFormValues(createFormValuesFromUser(user));
    };

    const closeForm = () => {
        setFormMode(null);
        setEditingUserId(null);
        setFieldErrors({});
        setFormValues(EMPTY_FORM_VALUES);
    };

    const clearFieldError = (fieldName: string): void => {
        setFieldErrors((previousErrors) => {
            if (!previousErrors[fieldName]) {
                return previousErrors;
            }

            const nextErrors = { ...previousErrors };
            delete nextErrors[fieldName];
            return nextErrors;
        });
    };

    const handleFormChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ): void => {
        const { name, value } = event.target;

        setFormValues((previousValues) => {
            const nextValues = {
                ...previousValues,
                [name]: value,
            };

            if (name === 'agency') {
                const selectedAgency = agencies.find(
                    (agency) => agency.id === value
                );
                const agencyPhone = getAgencyPhoneValue(selectedAgency);

                if (agencyPhone) {
                    nextValues.phone = agencyPhone;
                }
            }

            return nextValues;
        });

        clearFieldError(name);
        if (name === 'agency') {
            clearFieldError('phone');
        }
        setFeedback(null);
    };

    const validateForm = (): FieldErrors => {
        const nextFieldErrors: FieldErrors = {};

        if (formMode === 'create') {
            const usernameError = validateUsername(formValues.username);
            const emailError = validateEmail(formValues.email);
            const passwordError = validatePassword(formValues.password);

            if (usernameError) {
                nextFieldErrors.username = [usernameError];
            }

            if (emailError) {
                nextFieldErrors.email = [emailError];
            }

            if (passwordError) {
                nextFieldErrors.password = [passwordError];
            }
        }

        const firstNameError = validateName(
            formValues.first_name,
            'First name'
        );
        const lastNameError = validateName(formValues.last_name, 'Last name');
        const phoneError = validatePhone(formValues.phone);
        const regionError = validateRegionId(formValues.region_id);

        if (firstNameError) {
            nextFieldErrors.first_name = [firstNameError];
        }

        if (lastNameError) {
            nextFieldErrors.last_name = [lastNameError];
        }

        if (phoneError) {
            nextFieldErrors.phone = [phoneError];
        }

        if (regionError) {
            nextFieldErrors.region_id = [regionError];
        }

        if (!isSupportedUserRole(formValues.role)) {
            nextFieldErrors.role = ['Role is required.'];
        }

        if (!isSupportedUserStatus(formValues.status)) {
            nextFieldErrors.status = ['Status is required.'];
        }

        return nextFieldErrors;
    };

    const handleSubmit = async (
        event: React.FormEvent<HTMLFormElement>
    ): Promise<void> => {
        event.preventDefault();

        if (formMode === 'edit' && editSubmitInFlightRef.current) {
            return;
        }

        setFeedback(null);

        const nextFieldErrors = validateForm();
        setFieldErrors(nextFieldErrors);
        if (hasFieldErrors(nextFieldErrors)) {
            setFeedback({
                tone: 'error',
                message: 'Please review the highlighted fields.',
            });
            return;
        }

        const regionId = normalizeRegionId(formValues.region_id);
        if (regionId === null) {
            setFieldErrors({
                region_id: ['Location must be a valid province/city.'],
            });
            setFeedback({
                tone: 'error',
                message: 'Please review the highlighted fields.',
            });
            return;
        }

        const isEditSubmission = formMode === 'edit';
        if (isEditSubmission) {
            editSubmitInFlightRef.current = true;
        }

        setSubmitting(true);

        try {
            if (formMode === 'create') {
                const payload: AdminUserCreatePayload = {
                    username: formValues.username.trim(),
                    password: formValues.password,
                    email: formValues.email.trim(),
                    first_name: formValues.first_name.trim(),
                    last_name: formValues.last_name.trim(),
                    phone: formValues.phone.trim(),
                    ...(formValues.agency ? { agency: formValues.agency } : {}),
                    region_id: regionId,
                    role: formValues.role,
                    status: formValues.status,
                };
                const createdUser = await createAdminUser(payload);
                await loadPageData();
                setSearchQuery('');
                setSelectedUserId(createdUser.id);
                closeForm();
                setFeedback({
                    tone: 'success',
                    message: `User ${createdUser.username} was created successfully.`,
                });
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            if (!editingUserId) {
                throw new Error('The selected user is no longer available.');
            }

            const payload: AdminUserUpdatePayload = {
                first_name: formValues.first_name.trim(),
                last_name: formValues.last_name.trim(),
                phone: formValues.phone.trim(),
                ...(formValues.agency ? { agency: formValues.agency } : {}),
                region_id: regionId,
                role: formValues.role,
                status: formValues.status,
            };
            const currentUser = users.find((user) => user.id === editingUserId);
            const updatedUserResponse = await updateAdminUser(
                editingUserId,
                payload
            );
            if (!currentUser) {
                throw new Error('The selected user is no longer available.');
            }

            const optimisticUpdatedUser = reconcileUpdatedUser(
                currentUser,
                payload,
                updatedUserResponse
            );
            const refreshedUsers = await fetchAdminUsers({ bypassCache: true });
            const updatedUser =
                refreshedUsers.find((user) => user.id === editingUserId) ??
                optimisticUpdatedUser;

            setUsers(replaceUserInCollection(refreshedUsers, updatedUser));
            setSelectedUserId(updatedUser.id);
            closeForm();
            setFeedback({
                tone: 'success',
                message: `User ${updatedUser.username} was updated successfully.`,
            });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (mutationError) {
            const responseData = getErrorResponseData(mutationError);
            if (responseData !== undefined) {
                console.error(
                    'Admin user save validation error:',
                    responseData
                );
            }
            console.error('Failed to save admin user:', mutationError);
            const parsedError = parseBackendValidation(
                mutationError,
                'The user could not be saved. Please try again.'
            );
            setFieldErrors(parsedError.fieldErrors);
            setFeedback({
                tone: 'error',
                message:
                    parsedError.generalErrors.length > 0
                        ? parsedError.generalErrors.join('\n')
                        : hasFieldErrors(parsedError.fieldErrors)
                          ? 'Please review the highlighted fields.'
                          : parsedError.message,
            });
        } finally {
            if (isEditSubmission) {
                editSubmitInFlightRef.current = false;
            }
            setSubmitting(false);
        }
    };

    const handleDelete = async (user: AdminUserRecord): Promise<void> => {
        const confirmed = window.confirm(
            `Delete user ${user.username}? This action cannot be undone.`
        );

        if (!confirmed) {
            return;
        }

        setFeedback(null);
        setDeletingUserId(user.id);

        try {
            await deleteAdminUser(user.id);
            await loadPageData();
            if (editingUserId === user.id) {
                closeForm();
            }
            setFeedback({
                tone: 'success',
                message: `User ${user.username} was deleted successfully.`,
            });
        } catch (mutationError) {
            const responseData = getErrorResponseData(mutationError);
            if (responseData !== undefined) {
                console.error(
                    'Admin user delete validation error:',
                    responseData
                );
            }
            console.error('Failed to delete admin user:', mutationError);
            setFeedback({
                tone: 'error',
                message: formatMutationError(
                    mutationError,
                    'The user could not be deleted. Please try again.'
                ),
            });
        } finally {
            setDeletingUserId(null);
        }
    };

    const isRefreshing = summaryLoading || usersLoading;
    const usernameError = getFirstFieldError(fieldErrors, 'username');
    const emailError = getFirstFieldError(fieldErrors, 'email');
    const passwordError = getFirstFieldError(fieldErrors, 'password');
    const firstNameError = getFirstFieldError(fieldErrors, 'first_name');
    const lastNameError = getFirstFieldError(fieldErrors, 'last_name');
    const phoneError = getFirstFieldError(fieldErrors, 'phone');
    const regionError = getFirstFieldError(fieldErrors, 'region_id');
    const roleError = getFirstFieldError(fieldErrors, 'role');
    const statusError = getFirstFieldError(fieldErrors, 'status');
    const showInitialState =
        isRefreshing &&
        !summary &&
        users.length === 0 &&
        !summaryError &&
        !usersError;

    return (
        <div className={styles.manageUsers}>
            <div className={styles.header}>
                <div>
                    <h2 className={styles.title}>Manage Users</h2>
                    <p className={styles.subtitle}>
                        Review, create, and update user accounts.
                    </p>
                </div>

                <div className={styles.headerActions}>
                    <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={() => {
                            void loadPageData();
                        }}
                        disabled={isRefreshing}
                    >
                        <FiRefreshCw
                            className={isRefreshing ? styles.spinningIcon : ''}
                        />
                        <span>
                            {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
                        </span>
                    </button>
                    {formMode !== 'create' ? (
                        <button
                            type="button"
                            className={styles.addButton}
                            onClick={openCreateForm}
                        >
                            <FiPlus />
                            <span>Create User</span>
                        </button>
                    ) : null}
                </div>
            </div>

            {feedback && (
                <div
                    className={
                        feedback.tone === 'success'
                            ? styles.successBanner
                            : styles.errorBanner
                    }
                >
                    <FiAlertCircle />
                    <span>{feedback.message}</span>
                </div>
            )}

            {usersError && (
                <div className={styles.errorBanner}>
                    <FiAlertCircle />
                    <span>{usersError}</span>
                </div>
            )}

            {summaryError && (
                <div className={styles.warningBanner}>
                    <FiAlertCircle />
                    <span>{summaryError}</span>
                </div>
            )}

            {!summaryError && issueMessages.errors.length > 0 && (
                <div className={styles.errorBanner}>
                    <FiAlertCircle />
                    <span>{issueMessages.errors.join(' • ')}</span>
                </div>
            )}

            {!summaryError && dependencyWarning && (
                <div className={styles.warningBanner}>
                    <FiAlertCircle />
                    <span>{dependencyWarning}</span>
                </div>
            )}

            {!summaryError && issueMessages.warnings.length > 0 && (
                <div className={styles.warningBanner}>
                    <FiAlertCircle />
                    <span>{issueMessages.warnings.join(' • ')}</span>
                </div>
            )}

            {showInitialState ? (
                <div className={styles.stateCard}>
                    <div className={styles.loadingSpinner} />
                    <p>Loading user administration data...</p>
                </div>
            ) : null}

            {summary ? (
                <>
                    <div className={styles.summaryGrid}>
                        <div className={styles.summaryCard}>
                            <div className={styles.summaryIcon}>
                                <FiUsers />
                            </div>
                            <div>
                                <p className={styles.summaryLabel}>
                                    Total Users
                                </p>
                                <p className={styles.summaryValue}>
                                    {formatNumber(summary.totals.total_users)}
                                </p>
                            </div>
                        </div>

                        <div className={styles.summaryCard}>
                            <div className={styles.summaryIcon}>
                                <FiUserCheck />
                            </div>
                            <div>
                                <p className={styles.summaryLabel}>
                                    Active Users
                                </p>
                                <p className={styles.summaryValue}>
                                    {formatNumber(summary.totals.active_users)}
                                </p>
                            </div>
                        </div>

                        <div className={styles.summaryCard}>
                            <div className={styles.summaryIcon}>
                                <FiLock />
                            </div>
                            <div>
                                <p className={styles.summaryLabel}>
                                    Locked Users
                                </p>
                                <p className={styles.summaryValue}>
                                    {formatNumber(summary.totals.locked_users)}
                                </p>
                            </div>
                        </div>

                        <div className={styles.summaryCard}>
                            <div className={styles.summaryIcon}>
                                <FiClock />
                            </div>
                            <div>
                                <p className={styles.summaryLabel}>
                                    Recently Created
                                </p>
                                <p className={styles.summaryValue}>
                                    {formatNumber(
                                        summary.recently_created_users.count
                                    )}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className={styles.card}>
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>
                                Control-Plane Summary
                            </h2>
                        </div>

                        <div className={styles.metricsGrid}>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Status
                                </span>
                                <span className={styles.metricValue}>
                                    {getStatusLabel(summary.status)}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Source
                                </span>
                                <span className={styles.metricValue}>
                                    {summary.source}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Window
                                </span>
                                <span className={styles.metricValue}>
                                    {summary.recently_created_users.window}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Partial Data
                                </span>
                                <span className={styles.metricValue}>
                                    {summary.partial_data ? 'Yes' : 'No'}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Window Start
                                </span>
                                <span className={styles.metricValue}>
                                    {formatDateTime(
                                        summary.recently_created_users
                                            .started_at
                                    )}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Window End
                                </span>
                                <span className={styles.metricValue}>
                                    {formatDateTime(
                                        summary.recently_created_users.ended_at
                                    )}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Generated At
                                </span>
                                <span className={styles.metricValue}>
                                    {formatDateTime(summary.generated_at)}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Stale After
                                </span>
                                <span className={styles.metricValue}>
                                    {formatDateTime(summary.stale_after)}
                                </span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.metricLabel}>
                                    Last Requested
                                </span>
                                <span className={styles.metricValue}>
                                    {formatDateTime(lastRequestedAt)}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className={styles.chartsGrid}>
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>
                                    Users by Role
                                </h2>
                            </div>
                            <div className={styles.chartContainer}>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart
                                        data={roleChartData}
                                        margin={{
                                            top: 20,
                                            right: 16,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#e8e8e8"
                                        />
                                        <XAxis
                                            dataKey="role"
                                            stroke="#718096"
                                        />
                                        <YAxis
                                            stroke="#718096"
                                            allowDecimals={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#37375C',
                                                border: 'none',
                                                borderRadius: '6px',
                                                color: '#ffffff',
                                            }}
                                        />
                                        <Bar
                                            dataKey="users"
                                            radius={[8, 8, 0, 0]}
                                        >
                                            {roleChartData.map(
                                                (entry, index) => (
                                                    <Cell
                                                        key={`${entry.role}-${ROLE_COLORS[index] ?? ROLE_COLORS[0]}`}
                                                        fill={
                                                            ROLE_COLORS[
                                                                index
                                                            ] ?? ROLE_COLORS[0]
                                                        }
                                                    />
                                                )
                                            )}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <h2 className={styles.cardTitle}>
                                    Lifecycle Metrics
                                </h2>
                            </div>
                            <div className={styles.chartContainer}>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart
                                        data={statusChartData}
                                        margin={{
                                            top: 20,
                                            right: 16,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#e8e8e8"
                                        />
                                        <XAxis
                                            dataKey="metric"
                                            stroke="#718096"
                                        />
                                        <YAxis
                                            stroke="#718096"
                                            allowDecimals={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#37375C',
                                                border: 'none',
                                                borderRadius: '6px',
                                                color: '#ffffff',
                                            }}
                                        />
                                        <Bar
                                            dataKey="value"
                                            fill="#1b7b4f"
                                            radius={[8, 8, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </>
            ) : null}

            <div className={styles.managementGrid}>
                <section className={`${styles.card} ${styles.tableCard}`}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h2 className={styles.cardTitle}>User Directory</h2>
                            <p className={styles.subtitle}>
                                Review, create, update, and delete users from
                                the AUTH service contract.
                            </p>
                        </div>
                        <div className={styles.toolbarStat}>
                            <FiUsers />
                            <span>
                                {formatNumber(filteredUsers.length)} visible
                                users
                            </span>
                        </div>
                    </div>

                    <div className={styles.toolbar}>
                        <label className={styles.searchField}>
                            <FiSearch />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(event) => {
                                    setSearchQuery(event.target.value);
                                }}
                                placeholder="Search by username, name, email, role, or phone"
                                className={styles.searchInput}
                            />
                        </label>

                        <div className={styles.toolbarActions}>
                            <button
                                type="button"
                                className={styles.ghostButton}
                                onClick={() => {
                                    setSearchQuery('');
                                }}
                                disabled={!searchQuery}
                            >
                                Clear Search
                            </button>
                        </div>
                    </div>

                    {usersLoading && users.length === 0 ? (
                        <div className={styles.stateCard}>
                            <div className={styles.loadingSpinner} />
                            <p>Loading users...</p>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className={styles.stateCard}>
                            <FiUser className={styles.stateIcon} />
                            <h3>No users found</h3>
                            <p>
                                Try adjusting the current search query or create
                                a new user.
                            </p>
                        </div>
                    ) : (
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Phone</th>
                                        <th>Province</th>
                                        <th>Created</th>
                                        <th>Updated</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.map((user) => (
                                        <tr
                                            key={user.id}
                                            className={
                                                selectedUser?.id === user.id
                                                    ? styles.selectedRow
                                                    : undefined
                                            }
                                            onClick={() => {
                                                setSelectedUserId(user.id);
                                            }}
                                        >
                                            <td>
                                                <div
                                                    className={
                                                        styles.userIdentity
                                                    }
                                                >
                                                    <UserAvatar
                                                        name={user.full_name}
                                                        src={user.avatar_url}
                                                        size={44}
                                                        className={
                                                            styles.avatar
                                                        }
                                                    />
                                                    <div>
                                                        <div
                                                            className={
                                                                styles.userName
                                                            }
                                                        >
                                                            {user.full_name}
                                                        </div>
                                                        <div
                                                            className={
                                                                styles.userMeta
                                                            }
                                                        >
                                                            @{user.username} •{' '}
                                                            {user.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span
                                                    className={styles.roleBadge}
                                                >
                                                    {formatRoleLabel(user.role)}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className={getStatusBadgeClassName(
                                                        user.status
                                                    )}
                                                >
                                                    {getStatusLabel(
                                                        user.status
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                {user.phone || 'Unavailable'}
                                            </td>
                                            <td>
                                                {getProvinceDisplayName(
                                                    user.region_id
                                                )}
                                            </td>
                                            <td>
                                                {formatDateTime(
                                                    user.created_at
                                                )}
                                            </td>
                                            <td>
                                                {formatDateTime(
                                                    user.updated_at
                                                )}
                                            </td>
                                            <td>
                                                <div
                                                    className={styles.actionRow}
                                                >
                                                    <button
                                                        type="button"
                                                        className={
                                                            styles.iconButton
                                                        }
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            openEditForm(user);
                                                        }}
                                                        title={`Edit ${user.username}`}
                                                    >
                                                        <FiEdit2 />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={`${styles.iconButton} ${styles.dangerButton}`}
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            void handleDelete(
                                                                user
                                                            );
                                                        }}
                                                        disabled={
                                                            deletingUserId ===
                                                            user.id
                                                        }
                                                        title={`Delete ${user.username}`}
                                                    >
                                                        {deletingUserId ===
                                                        user.id ? (
                                                            <FiRefreshCw
                                                                className={
                                                                    styles.spinningIcon
                                                                }
                                                            />
                                                        ) : (
                                                            <FiTrash2 />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <aside
                    ref={createFormPanelRef}
                    className={`${styles.card} ${styles.sidePanel}`}
                >
                    {formMode ? (
                        <>
                            <div className={styles.panelHeader}>
                                <div>
                                    <h2 className={styles.cardTitle}>
                                        {formMode === 'create'
                                            ? 'Create User'
                                            : 'Edit User'}
                                    </h2>
                                    {formMode === 'edit' ? (
                                        <p className={styles.panelDescription}>
                                            Update editable profile details,
                                            role, and status.
                                        </p>
                                    ) : null}
                                </div>
                                <button
                                    type="button"
                                    className={styles.iconButton}
                                    onClick={closeForm}
                                    title="Close form"
                                >
                                    <FiX />
                                </button>
                            </div>

                            <form
                                className={styles.form}
                                onSubmit={handleSubmit}
                                noValidate
                            >
                                {formMode === 'create' ? (
                                    <div className={styles.fieldGrid}>
                                        <label className={styles.fieldGroup}>
                                            <span className={styles.fieldLabel}>
                                                Username
                                            </span>
                                            <input
                                                ref={createUsernameInputRef}
                                                type="text"
                                                name="username"
                                                value={formValues.username}
                                                onChange={handleFormChange}
                                                className={styles.input}
                                                placeholder="john_doe"
                                                aria-invalid={Boolean(
                                                    usernameError
                                                )}
                                            />
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {CREATE_USERNAME_HINT}
                                            </span>
                                            {usernameError && (
                                                <span
                                                    className={
                                                        styles.fieldErrorText
                                                    }
                                                >
                                                    {usernameError}
                                                </span>
                                            )}
                                        </label>

                                        <label className={styles.fieldGroup}>
                                            <span className={styles.fieldLabel}>
                                                Email
                                            </span>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formValues.email}
                                                onChange={handleFormChange}
                                                className={styles.input}
                                                placeholder="john@example.com"
                                                aria-invalid={Boolean(
                                                    emailError
                                                )}
                                            />
                                            {emailError && (
                                                <span
                                                    className={
                                                        styles.fieldErrorText
                                                    }
                                                >
                                                    {emailError}
                                                </span>
                                            )}
                                        </label>

                                        <label className={styles.fieldGroup}>
                                            <span className={styles.fieldLabel}>
                                                Password
                                            </span>
                                            <input
                                                type="password"
                                                name="password"
                                                value={formValues.password}
                                                onChange={handleFormChange}
                                                className={styles.input}
                                                placeholder="Minimum 8 characters"
                                                aria-invalid={Boolean(
                                                    passwordError
                                                )}
                                            />
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {CREATE_PASSWORD_HINT}
                                            </span>
                                            {passwordError && (
                                                <span
                                                    className={
                                                        styles.fieldErrorText
                                                    }
                                                >
                                                    {passwordError}
                                                </span>
                                            )}
                                        </label>
                                    </div>
                                ) : null}

                                <div className={styles.fieldGrid}>
                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            First Name
                                        </span>
                                        <input
                                            type="text"
                                            name="first_name"
                                            value={formValues.first_name}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                            aria-invalid={Boolean(
                                                firstNameError
                                            )}
                                        />
                                        {formMode === 'edit' ? (
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {NAME_REQUIREMENT}
                                            </span>
                                        ) : null}
                                        {firstNameError && (
                                            <span
                                                className={
                                                    styles.fieldErrorText
                                                }
                                            >
                                                {firstNameError}
                                            </span>
                                        )}
                                    </label>

                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            Last Name
                                        </span>
                                        <input
                                            type="text"
                                            name="last_name"
                                            value={formValues.last_name}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                            aria-invalid={Boolean(
                                                lastNameError
                                            )}
                                        />
                                        {formMode === 'edit' ? (
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {NAME_REQUIREMENT}
                                            </span>
                                        ) : null}
                                        {lastNameError && (
                                            <span
                                                className={
                                                    styles.fieldErrorText
                                                }
                                            >
                                                {lastNameError}
                                            </span>
                                        )}
                                    </label>

                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            Agency
                                        </span>
                                        <select
                                            name="agency"
                                            value={formValues.agency}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                        >
                                            <option value="">
                                                Select an agency (optional)
                                            </option>
                                            {agencies.map((agency) => (
                                                <option
                                                    key={agency.id}
                                                    value={agency.id}
                                                >
                                                    {agency.name}
                                                </option>
                                            ))}
                                        </select>
                                        <span
                                            className={styles.fieldHelperText}
                                        >
                                            Selecting an agency copies its
                                            contact phone into the phone field.
                                        </span>
                                    </label>

                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            Phone
                                        </span>
                                        <input
                                            type="text"
                                            name="phone"
                                            value={formValues.phone}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                            aria-invalid={Boolean(phoneError)}
                                        />
                                        {formMode === 'edit' ? (
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {PHONE_REQUIREMENT}
                                            </span>
                                        ) : null}
                                        {phoneError && (
                                            <span
                                                className={
                                                    styles.fieldErrorText
                                                }
                                            >
                                                {phoneError}
                                            </span>
                                        )}
                                    </label>

                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            Province
                                        </span>
                                        <select
                                            name="region_id"
                                            value={formValues.region_id}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                            aria-invalid={Boolean(regionError)}
                                        >
                                            <option value="">
                                                Select a province
                                            </option>
                                            {provinceOptions.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        {formMode === 'edit' ? (
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {REGION_REQUIREMENT}
                                            </span>
                                        ) : null}
                                        {regionError && (
                                            <span
                                                className={
                                                    styles.fieldErrorText
                                                }
                                            >
                                                {regionError}
                                            </span>
                                        )}
                                    </label>
                                </div>

                                <div className={styles.fieldGrid}>
                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            Role
                                        </span>
                                        <select
                                            name="role"
                                            value={formValues.role}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                            aria-invalid={Boolean(roleError)}
                                        >
                                            {USER_ROLE_OPTIONS.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                        {formMode === 'edit' ? (
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {ROLE_REQUIREMENT}
                                            </span>
                                        ) : null}
                                        {roleError && (
                                            <span
                                                className={
                                                    styles.fieldErrorText
                                                }
                                            >
                                                {roleError}
                                            </span>
                                        )}
                                    </label>

                                    <label className={styles.fieldGroup}>
                                        <span className={styles.fieldLabel}>
                                            Status
                                        </span>
                                        <select
                                            name="status"
                                            value={formValues.status}
                                            onChange={handleFormChange}
                                            className={styles.input}
                                            aria-invalid={Boolean(statusError)}
                                        >
                                            {USER_STATUS_OPTIONS.map(
                                                (option) => (
                                                    <option
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        {option.label}
                                                    </option>
                                                )
                                            )}
                                        </select>
                                        {formMode === 'edit' ? (
                                            <span
                                                className={
                                                    styles.fieldHelperText
                                                }
                                            >
                                                {STATUS_REQUIREMENT}
                                            </span>
                                        ) : null}
                                        {statusError && (
                                            <span
                                                className={
                                                    styles.fieldErrorText
                                                }
                                            >
                                                {statusError}
                                            </span>
                                        )}
                                    </label>
                                </div>

                                {formMode === 'edit' && selectedUser ? (
                                    <div className={styles.detailGrid}>
                                        <div className={styles.detailItem}>
                                            <span
                                                className={styles.detailLabel}
                                            >
                                                Username
                                            </span>
                                            <span
                                                className={styles.detailValue}
                                            >
                                                {selectedUser.username}
                                            </span>
                                        </div>
                                        <div className={styles.detailItem}>
                                            <span
                                                className={styles.detailLabel}
                                            >
                                                Email
                                            </span>
                                            <span
                                                className={styles.detailValue}
                                            >
                                                {selectedUser.email}
                                            </span>
                                        </div>
                                        <div className={styles.detailItem}>
                                            <span
                                                className={styles.detailLabel}
                                            >
                                                Current Role
                                            </span>
                                            <span
                                                className={styles.detailValue}
                                            >
                                                {formatRoleLabel(
                                                    selectedUser.role
                                                )}
                                            </span>
                                        </div>
                                        <div className={styles.detailItem}>
                                            <span
                                                className={styles.detailLabel}
                                            >
                                                Current Status
                                            </span>
                                            <span
                                                className={getStatusBadgeClassName(
                                                    selectedUser.status
                                                )}
                                            >
                                                {getStatusLabel(
                                                    selectedUser.status
                                                )}
                                            </span>
                                        </div>
                                        <div className={styles.detailItem}>
                                            <span
                                                className={styles.detailLabel}
                                            >
                                                Created At
                                            </span>
                                            <span
                                                className={styles.detailValue}
                                            >
                                                {formatDateTime(
                                                    selectedUser.created_at
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                ) : null}

                                <div className={styles.formActions}>
                                    <button
                                        type="submit"
                                        className={styles.primaryButton}
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <FiRefreshCw
                                                className={styles.spinningIcon}
                                            />
                                        ) : formMode === 'create' ? (
                                            <FiPlus />
                                        ) : (
                                            <FiEdit2 />
                                        )}
                                        <span>
                                            {submitting
                                                ? formMode === 'create'
                                                    ? 'Creating...'
                                                    : 'Saving...'
                                                : formMode === 'create'
                                                  ? 'Create User'
                                                  : 'Save Changes'}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.ghostButton}
                                        onClick={closeForm}
                                        disabled={submitting}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </>
                    ) : selectedUser ? (
                        <>
                            <div className={styles.panelHeader}>
                                <div>
                                    <h2 className={styles.cardTitle}>
                                        Selected User
                                    </h2>
                                    <p className={styles.panelDescription}>
                                        Review the currently selected account
                                        and open edit or delete actions.
                                    </p>
                                </div>
                            </div>

                            <div className={styles.selectedUserContent}>
                                <div
                                    className={`${styles.userIdentity} ${styles.selectedUserIdentity}`}
                                >
                                    <UserAvatar
                                        name={selectedUser.full_name}
                                        src={selectedUser.avatar_url}
                                        size={44}
                                        className={styles.avatar}
                                    />
                                    <div>
                                        <div className={styles.userName}>
                                            {selectedUser.full_name}
                                        </div>
                                        <div className={styles.userMeta}>
                                            @{selectedUser.username} •{' '}
                                            {selectedUser.email}
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.detailGrid}>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Role
                                        </span>
                                        <span className={styles.detailValue}>
                                            {formatRoleLabel(selectedUser.role)}
                                        </span>
                                    </div>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Status
                                        </span>
                                        <span
                                            className={getStatusBadgeClassName(
                                                selectedUser.status
                                            )}
                                        >
                                            {getStatusLabel(
                                                selectedUser.status
                                            )}
                                        </span>
                                    </div>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Phone
                                        </span>
                                        <span className={styles.detailValue}>
                                            {selectedUser.phone ||
                                                'Unavailable'}
                                        </span>
                                    </div>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Province
                                        </span>
                                        <span className={styles.detailValue}>
                                            {getProvinceDisplayName(
                                                selectedUser.region_id
                                            )}
                                        </span>
                                    </div>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Created At
                                        </span>
                                        <span className={styles.detailValue}>
                                            {formatDateTime(
                                                selectedUser.created_at
                                            )}
                                        </span>
                                    </div>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Updated At
                                        </span>
                                        <span className={styles.detailValue}>
                                            {formatDateTime(
                                                selectedUser.updated_at
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className={styles.formActions}>
                                    <button
                                        type="button"
                                        className={styles.primaryButton}
                                        onClick={() => {
                                            openEditForm(selectedUser);
                                        }}
                                    >
                                        <FiEdit2 />
                                        <span>Edit User</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`${styles.ghostButton} ${styles.deleteButton}`}
                                        onClick={() => {
                                            void handleDelete(selectedUser);
                                        }}
                                        disabled={
                                            deletingUserId === selectedUser.id
                                        }
                                    >
                                        {deletingUserId === selectedUser.id ? (
                                            <FiRefreshCw
                                                className={styles.spinningIcon}
                                            />
                                        ) : (
                                            <FiTrash2 />
                                        )}
                                        <span>Delete User</span>
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className={styles.emptyPanel}>
                            <FiShield className={styles.stateIcon} />
                            <h3>No user selected</h3>
                            <p>
                                Select a user from the directory or create a new
                                account to start an administration workflow.
                            </p>
                            <button
                                type="button"
                                className={styles.primaryButton}
                                onClick={openCreateForm}
                            >
                                <FiPlus />
                                <span>Create User</span>
                            </button>
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
};

export default ManageUsers;
