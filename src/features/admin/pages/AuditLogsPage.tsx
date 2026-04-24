import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    FiAlertCircle,
    FiCalendar,
    FiCheck,
    FiChevronDown,
    FiChevronLeft,
    FiChevronRight,
    FiClock,
    FiCopy,
    FiFilter,
    FiRefreshCw,
    FiSearch,
    FiServer,
    FiShield,
    FiUser,
} from 'react-icons/fi';
import {
    fetchAdminUsers,
    type AdminUserRecord,
} from '../../../services/adminUsersService';
import {
    AUDIT_SERVICE_OPTIONS,
    fetchCentralizedAuditLogs,
} from '../../../services/auditLogService';
import type {
    AdminLogsSummary,
    AuditLogFilters,
    AuditLogIssue,
    AuditServiceName,
    CentralizedAuditLog,
} from '../../../types/auditLog';
import styles from './AuditLogsPage.module.css';

const PAGE_SIZE_OPTIONS = [20, 50, 100] as const;
const COPY_FEEDBACK_TIMEOUT = 1600;

const DEFAULT_FILTERS: AuditLogFilters = {
    actorQuery: '',
    actionQuery: '',
    serviceName: 'all',
    createdFrom: '',
    createdTo: '',
};

interface ActionTypeOption {
    code: string;
    label: string;
    count: number;
}

interface AuditRecordIdentity extends CentralizedAuditLog {
    actorEmail: string | null;
    targetEmail: string | null;
}

type UserDirectory = Record<string, AdminUserRecord>;

const formatDateTime = (value: string): string => {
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

const formatServiceFailureMessage = (services: AuditServiceName[]): string => {
    if (services.length === 0) {
        return '';
    }

    const labels = services
        .map(
            (serviceName) =>
                AUDIT_SERVICE_OPTIONS.find(
                    (option) => option.value === serviceName
                )?.label ?? serviceName
        )
        .join(', ');

    return `Some services could not be loaded by the AUTH control-plane: ${labels}.`;
};

const formatIssueMessage = (issue: AuditLogIssue): string => {
    const issueCode = toTitleCase(issue.code);
    const servicePrefix = issue.service_name
        ? `${toTitleCase(issue.service_name)}: `
        : '';

    return `${servicePrefix}${issueCode}: ${issue.message}`;
};

const truncateValue = (value: string | null, fallback: string): string => {
    if (!value) {
        return fallback;
    }

    if (value.length <= 16) {
        return value;
    }

    return `${value.slice(0, 8)}...${value.slice(-6)}`;
};

const createDefaultSummary = (): AdminLogsSummary => ({
    status: 'unknown',
    audit_overview: {
        total_logs: null,
        login_success_logs: null,
        login_failure_logs: null,
        logout_logs: null,
        latest_log_at: null,
        latest_login_activity_at: null,
    },
    centralized_overview: {
        status: 'unknown',
        total_logs: null,
        returned_logs: null,
        source_count: null,
        available_source_count: null,
        unavailable_source_count: null,
        latest_log_at: null,
    },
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

const buildUserDirectory = (users: AdminUserRecord[]): UserDirectory => {
    return users.reduce<UserDirectory>((accumulator, user) => {
        accumulator[user.id] = user;
        return accumulator;
    }, {});
};

const normalizeSearchValue = (value: string | null | undefined): string => {
    return value?.trim().toLowerCase() ?? '';
};

const getActorEmail = (
    record: CentralizedAuditLog,
    userDirectory: UserDirectory
): string | null => {
    if (!record.actor_id) {
        return null;
    }

    return userDirectory[record.actor_id]?.email ?? null;
};

const getTargetEmail = (
    record: CentralizedAuditLog,
    userDirectory: UserDirectory
): string | null => {
    if (!record.target_id) {
        return null;
    }

    return userDirectory[record.target_id]?.email ?? null;
};

const getIdentityPrimaryText = (record: AuditRecordIdentity): string => {
    if (record.actorEmail) {
        return record.actorEmail;
    }

    if (!record.actor_id) {
        return 'System';
    }

    return 'Email unavailable';
};

const getTargetPrimaryText = (record: AuditRecordIdentity): string => {
    if (record.targetEmail) {
        return record.targetEmail;
    }

    if (!record.target_id) {
        return 'N/A';
    }

    return truncateValue(record.target_id, 'N/A');
};

const getActionFilterLabel = (
    selectedCodes: string[],
    options: ActionTypeOption[]
): string => {
    if (selectedCodes.length === 0) {
        return 'All action types';
    }

    if (selectedCodes.length === 1) {
        return (
            options.find((option) => option.code === selectedCodes[0])?.label ??
            selectedCodes[0]
        );
    }

    return `${selectedCodes.length} action types selected`;
};

const copyTextToClipboard = async (value: string): Promise<boolean> => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(value);
            return true;
        } catch (error) {
            console.error(
                'Failed to copy text with navigator clipboard:',
                error
            );
        }
    }

    try {
        const textArea = document.createElement('textarea');
        textArea.value = value;
        textArea.setAttribute('readonly', 'true');
        textArea.style.position = 'absolute';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textArea);
        return copied;
    } catch (error) {
        console.error('Failed to copy text with document command:', error);
        return false;
    }
};

const AuditLogsPage: React.FC = () => {
    const [draftFilters, setDraftFilters] =
        useState<AuditLogFilters>(DEFAULT_FILTERS);
    const [appliedFilters, setAppliedFilters] =
        useState<AuditLogFilters>(DEFAULT_FILTERS);
    const [draftActionCodes, setDraftActionCodes] = useState<string[]>([]);
    const [appliedActionCodes, setAppliedActionCodes] = useState<string[]>([]);
    const [records, setRecords] = useState<CentralizedAuditLog[]>([]);
    const [summary, setSummary] = useState<AdminLogsSummary>(
        createDefaultSummary()
    );
    const [userDirectory, setUserDirectory] = useState<UserDirectory>({});
    const [unavailableServices, setUnavailableServices] = useState<
        AuditServiceName[]
    >([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
    const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
    const [copiedActorRecordId, setCopiedActorRecordId] = useState<
        string | null
    >(null);
    const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);

    const actionMenuRef = useRef<HTMLDivElement | null>(null);

    const loadAuditLogs = useCallback(async (filters: AuditLogFilters) => {
        setLoading(true);
        setError(null);

        try {
            const [auditResponse, usersResponse] = await Promise.allSettled([
                fetchCentralizedAuditLogs({
                    ...filters,
                    serviceName: 'all',
                }),
                fetchAdminUsers(),
            ]);

            if (auditResponse.status === 'rejected') {
                throw auditResponse.reason;
            }

            setRecords(auditResponse.value.records);
            setSummary(auditResponse.value.summary);
            setUnavailableServices(auditResponse.value.unavailableServices);

            if (usersResponse.status === 'fulfilled') {
                setUserDirectory(buildUserDirectory(usersResponse.value));
            } else {
                console.error(
                    'Failed to load admin users for audit identities:',
                    usersResponse.reason
                );
                setUserDirectory({});
            }

            setLastUpdatedAt(new Date().toISOString());
        } catch (loadError) {
            console.error('Failed to load centralized audit logs:', loadError);
            setRecords([]);
            setSummary(createDefaultSummary());
            setUnavailableServices([]);
            setUserDirectory({});
            setError(
                'Unable to load centralized audit logs right now. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadAuditLogs(appliedFilters);
    }, [appliedFilters, loadAuditLogs]);

    useEffect(() => {
        const handlePointerDown = (event: MouseEvent) => {
            if (
                actionMenuRef.current &&
                !actionMenuRef.current.contains(event.target as Node)
            ) {
                setIsActionMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
        };
    }, []);

    const recordsWithIdentity = useMemo<AuditRecordIdentity[]>(() => {
        return records.map((record) => ({
            ...record,
            actorEmail: getActorEmail(record, userDirectory),
            targetEmail: getTargetEmail(record, userDirectory),
        }));
    }, [records, userDirectory]);

    const availableActionOptions = useMemo<ActionTypeOption[]>(() => {
        const actionCounts = new Map<string, ActionTypeOption>();

        recordsWithIdentity.forEach((record) => {
            if (
                draftFilters.serviceName !== 'all' &&
                record.service_name !== draftFilters.serviceName
            ) {
                return;
            }

            const existingOption = actionCounts.get(record.action_code);
            if (existingOption) {
                existingOption.count += 1;
                return;
            }

            actionCounts.set(record.action_code, {
                code: record.action_code,
                label: record.actionLabel,
                count: 1,
            });
        });

        return Array.from(actionCounts.values()).sort((left, right) => {
            return left.label.localeCompare(right.label);
        });
    }, [draftFilters.serviceName, recordsWithIdentity]);

    useEffect(() => {
        const validCodes = new Set(
            availableActionOptions.map((option) => option.code)
        );

        setDraftActionCodes((previousCodes) =>
            previousCodes.filter((code) => validCodes.has(code))
        );
    }, [availableActionOptions]);

    const filteredRecords = useMemo(() => {
        const actorQuery = normalizeSearchValue(appliedFilters.actorQuery);

        return recordsWithIdentity.filter((record) => {
            const normalizedEmail = normalizeSearchValue(record.actorEmail);
            const normalizedActorId = normalizeSearchValue(record.actor_id);
            const matchesService =
                appliedFilters.serviceName === 'all' ||
                record.service_name === appliedFilters.serviceName;
            const matchesActor =
                actorQuery.length === 0 ||
                normalizedEmail.includes(actorQuery) ||
                normalizedActorId.includes(actorQuery);
            const matchesAction =
                appliedActionCodes.length === 0 ||
                appliedActionCodes.includes(record.action_code);

            return matchesService && matchesActor && matchesAction;
        });
    }, [
        appliedActionCodes,
        appliedFilters.actorQuery,
        appliedFilters.serviceName,
        recordsWithIdentity,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRecords.length / pageSize)
    );
    const safeCurrentPage = Math.min(currentPage, totalPages);
    const paginatedRecords = useMemo(() => {
        const startIndex = (safeCurrentPage - 1) * pageSize;
        return filteredRecords.slice(startIndex, startIndex + pageSize);
    }, [filteredRecords, pageSize, safeCurrentPage]);

    useEffect(() => {
        if (currentPage !== safeCurrentPage) {
            setCurrentPage(safeCurrentPage);
        }
    }, [currentPage, safeCurrentPage]);

    const handleFilterChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = event.target;

        setDraftFilters((previousFilters) => ({
            ...previousFilters,
            [name]: value,
        }));
    };

    const toggleDraftActionCode = (actionCode: string) => {
        setDraftActionCodes((previousCodes) => {
            if (previousCodes.includes(actionCode)) {
                return previousCodes.filter((code) => code !== actionCode);
            }

            return [...previousCodes, actionCode];
        });
    };

    const handleApplyFilters = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (
            draftFilters.createdFrom &&
            draftFilters.createdTo &&
            new Date(draftFilters.createdFrom).getTime() >
                new Date(draftFilters.createdTo).getTime()
        ) {
            setValidationError(
                'The start date must be earlier than the end date.'
            );
            return;
        }

        const validActionCodes = new Set(
            availableActionOptions.map((option) => option.code)
        );

        setValidationError(null);
        setCurrentPage(1);
        setAppliedFilters(draftFilters);
        setAppliedActionCodes(
            draftActionCodes.filter((code) => validActionCodes.has(code))
        );
        setIsActionMenuOpen(false);
    };

    const handleResetFilters = () => {
        setDraftFilters(DEFAULT_FILTERS);
        setAppliedFilters(DEFAULT_FILTERS);
        setDraftActionCodes([]);
        setAppliedActionCodes([]);
        setValidationError(null);
        setCurrentPage(1);
        setIsActionMenuOpen(false);
    };

    const handleRefresh = async () => {
        await loadAuditLogs(appliedFilters);
    };

    const handleCopyActorId = async (
        actorId: string | null,
        recordId: string
    ) => {
        if (!actorId) {
            return;
        }

        const copied = await copyTextToClipboard(actorId);
        if (!copied) {
            return;
        }

        setCopiedActorRecordId(recordId);
        window.setTimeout(() => {
            setCopiedActorRecordId((previousRecordId) =>
                previousRecordId === recordId ? null : previousRecordId
            );
        }, COPY_FEEDBACK_TIMEOUT);
    };

    const relevantUnavailableServices = useMemo(() => {
        if (appliedFilters.serviceName === 'all') {
            return unavailableServices;
        }

        return unavailableServices.filter(
            (serviceName) => serviceName === appliedFilters.serviceName
        );
    }, [appliedFilters.serviceName, unavailableServices]);

    const serviceFailureMessage = formatServiceFailureMessage(
        relevantUnavailableServices
    );
    const requestedServiceCount =
        appliedFilters.serviceName === 'all'
            ? AUDIT_SERVICE_OPTIONS.length - 1
            : 1;
    const availableServiceCount = Math.max(
        requestedServiceCount - relevantUnavailableServices.length,
        0
    );
    const summaryIssues = useMemo(
        () => ({
            errors: summary.issues.errors.map(formatIssueMessage),
            warnings: summary.issues.warnings.map(formatIssueMessage),
        }),
        [summary]
    );
    const dependencyWarning =
        summary.unavailable_dependencies.length > 0
            ? `Unavailable dependencies: ${summary.unavailable_dependencies
                  .map((dependency) => toTitleCase(dependency))
                  .join(', ')}.`
            : '';

    return (
        <div className={styles.auditLogsPage}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Centralized Audit Logs</h1>
                    <p className={styles.subtitle}>
                        Review security-relevant activity aggregated by the AUTH
                        control-plane across authentication, campaign, feedback,
                        and weather services.
                    </p>
                </div>

                <button
                    type="button"
                    className={styles.refreshButton}
                    onClick={() => {
                        void handleRefresh();
                    }}
                    disabled={loading}
                >
                    <FiRefreshCw
                        className={loading ? styles.spinningIcon : ''}
                    />
                    <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
                </button>
            </div>

            <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                    <div className={styles.summaryIcon}>
                        <FiShield />
                    </div>
                    <div>
                        <p className={styles.summaryLabel}>Loaded Logs</p>
                        <p className={styles.summaryValue}>{records.length}</p>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={styles.summaryIcon}>
                        <FiSearch />
                    </div>
                    <div>
                        <p className={styles.summaryLabel}>Filtered Result</p>
                        <p className={styles.summaryValue}>
                            {filteredRecords.length}
                        </p>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={styles.summaryIcon}>
                        <FiServer />
                    </div>
                    <div>
                        <p className={styles.summaryLabel}>
                            Available Services
                        </p>
                        <p className={styles.summaryValue}>
                            {availableServiceCount}/{requestedServiceCount}
                        </p>
                    </div>
                </div>

                <div className={styles.summaryCard}>
                    <div className={styles.summaryIcon}>
                        <FiClock />
                    </div>
                    <div>
                        <p className={styles.summaryLabel}>Last Updated</p>
                        <p className={styles.summaryValueSmall}>
                            {lastUpdatedAt
                                ? formatDateTime(lastUpdatedAt)
                                : 'Not loaded yet'}
                        </p>
                    </div>
                </div>
            </div>

            <form className={styles.filterCard} onSubmit={handleApplyFilters}>
                <div className={styles.filterHeader}>
                    <div className={styles.filterTitleGroup}>
                        <FiFilter />
                        <div>
                            <h2 className={styles.filterTitle}>
                                Audit Filters
                            </h2>
                            <p className={styles.filterDescription}>
                                Filter aggregated AUTH audit records by
                                identity, service, action type, and a custom
                                time window.
                            </p>
                        </div>
                    </div>
                </div>

                <div className={styles.filterGrid}>
                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Identity</span>
                        <div className={styles.inputWrapper}>
                            <FiUser className={styles.inputIcon} />
                            <input
                                type="text"
                                name="actorQuery"
                                value={draftFilters.actorQuery}
                                onChange={handleFilterChange}
                                className={styles.textInput}
                                placeholder="Search email or actor id"
                            />
                        </div>
                    </label>

                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Service</span>
                        <select
                            name="serviceName"
                            value={draftFilters.serviceName}
                            onChange={handleFilterChange}
                            className={styles.selectInput}
                        >
                            {AUDIT_SERVICE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <div className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>Action Type</span>
                        <div className={styles.multiSelect} ref={actionMenuRef}>
                            <button
                                type="button"
                                className={styles.multiSelectTrigger}
                                onClick={() => {
                                    setIsActionMenuOpen(
                                        (previousState) => !previousState
                                    );
                                }}
                                aria-expanded={isActionMenuOpen}
                            >
                                <div>
                                    <span className={styles.multiSelectValue}>
                                        {getActionFilterLabel(
                                            draftActionCodes,
                                            availableActionOptions
                                        )}
                                    </span>
                                    <span className={styles.multiSelectHint}>
                                        {draftFilters.serviceName === 'all'
                                            ? 'Showing actions from all services'
                                            : 'Restricted to the selected service'}
                                    </span>
                                </div>
                                <FiChevronDown
                                    className={`${styles.multiSelectChevron} ${
                                        isActionMenuOpen
                                            ? styles.multiSelectChevronOpen
                                            : ''
                                    }`}
                                />
                            </button>

                            {isActionMenuOpen ? (
                                <div className={styles.multiSelectMenu}>
                                    <div
                                        className={styles.multiSelectMenuHeader}
                                    >
                                        <span
                                            className={
                                                styles.multiSelectMenuTitle
                                            }
                                        >
                                            Available action types
                                        </span>
                                        <button
                                            type="button"
                                            className={
                                                styles.clearSelectionButton
                                            }
                                            onClick={() => {
                                                setDraftActionCodes([]);
                                            }}
                                            disabled={
                                                draftActionCodes.length === 0
                                            }
                                        >
                                            Clear
                                        </button>
                                    </div>

                                    {availableActionOptions.length > 0 ? (
                                        <div className={styles.optionList}>
                                            {availableActionOptions.map(
                                                (option) => {
                                                    const isSelected =
                                                        draftActionCodes.includes(
                                                            option.code
                                                        );

                                                    return (
                                                        <button
                                                            key={option.code}
                                                            type="button"
                                                            className={`${styles.optionButton} ${
                                                                isSelected
                                                                    ? styles.optionButtonActive
                                                                    : ''
                                                            }`}
                                                            onClick={() => {
                                                                toggleDraftActionCode(
                                                                    option.code
                                                                );
                                                            }}
                                                        >
                                                            <span
                                                                className={`${styles.optionTick} ${
                                                                    isSelected
                                                                        ? styles.optionTickActive
                                                                        : ''
                                                                }`}
                                                                aria-hidden="true"
                                                            >
                                                                {isSelected ? (
                                                                    <FiCheck />
                                                                ) : null}
                                                            </span>
                                                            <span
                                                                className={
                                                                    styles.optionText
                                                                }
                                                            >
                                                                <span
                                                                    className={
                                                                        styles.optionLabel
                                                                    }
                                                                >
                                                                    {
                                                                        option.label
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={
                                                                        styles.optionMeta
                                                                    }
                                                                >
                                                                    {
                                                                        option.code
                                                                    }{' '}
                                                                    •{' '}
                                                                    {
                                                                        option.count
                                                                    }{' '}
                                                                    log(s)
                                                                </span>
                                                            </span>
                                                        </button>
                                                    );
                                                }
                                            )}
                                        </div>
                                    ) : (
                                        <div
                                            className={styles.emptyOptionState}
                                        >
                                            No action types are available for
                                            the selected service.
                                        </div>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </div>

                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>From</span>
                        <div className={styles.inputWrapper}>
                            <FiCalendar className={styles.inputIcon} />
                            <input
                                type="datetime-local"
                                name="createdFrom"
                                value={draftFilters.createdFrom}
                                onChange={handleFilterChange}
                                className={styles.textInput}
                            />
                        </div>
                    </label>

                    <label className={styles.fieldGroup}>
                        <span className={styles.fieldLabel}>To</span>
                        <div className={styles.inputWrapper}>
                            <FiCalendar className={styles.inputIcon} />
                            <input
                                type="datetime-local"
                                name="createdTo"
                                value={draftFilters.createdTo}
                                onChange={handleFilterChange}
                                className={styles.textInput}
                            />
                        </div>
                    </label>
                </div>

                {(validationError ||
                    error ||
                    serviceFailureMessage ||
                    dependencyWarning ||
                    summaryIssues.errors.length > 0 ||
                    summaryIssues.warnings.length > 0) && (
                    <div className={styles.messageStack}>
                        {validationError && (
                            <div className={styles.errorBanner}>
                                <FiAlertCircle />
                                <span>{validationError}</span>
                            </div>
                        )}

                        {error && (
                            <div className={styles.errorBanner}>
                                <FiAlertCircle />
                                <span>{error}</span>
                            </div>
                        )}

                        {!error && summaryIssues.errors.length > 0 && (
                            <div className={styles.errorBanner}>
                                <FiAlertCircle />
                                <span>{summaryIssues.errors.join(' • ')}</span>
                            </div>
                        )}

                        {!error && serviceFailureMessage && (
                            <div className={styles.warningBanner}>
                                <FiAlertCircle />
                                <span>{serviceFailureMessage}</span>
                            </div>
                        )}

                        {!error && dependencyWarning && (
                            <div className={styles.warningBanner}>
                                <FiAlertCircle />
                                <span>{dependencyWarning}</span>
                            </div>
                        )}

                        {!error && summaryIssues.warnings.length > 0 && (
                            <div className={styles.warningBanner}>
                                <FiAlertCircle />
                                <span>
                                    {summaryIssues.warnings.join(' • ')}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                <div className={styles.buttonRow}>
                    <button type="submit" className={styles.primaryButton}>
                        Apply Filters
                    </button>
                    <button
                        type="button"
                        className={styles.secondaryButton}
                        onClick={handleResetFilters}
                    >
                        Reset
                    </button>
                </div>
            </form>

            <div className={styles.tableCard}>
                <div className={styles.tableHeader}>
                    <div>
                        <h2 className={styles.tableTitle}>Audit Timeline</h2>
                        <p className={styles.tableDescription}>
                            Centralized control-plane view of audit events
                            collected across all supported backend services.
                        </p>
                    </div>

                    <label className={styles.pageSizeControl}>
                        <span>Rows per page</span>
                        <select
                            value={pageSize}
                            onChange={(event) => {
                                setPageSize(Number(event.target.value));
                                setCurrentPage(1);
                            }}
                            className={styles.pageSizeSelect}
                        >
                            {PAGE_SIZE_OPTIONS.map((option) => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div className={styles.summaryGrid}>
                    <div className={styles.summaryCard}>
                        <div className={styles.summaryIcon}>
                            <FiShield />
                        </div>
                        <div>
                            <p className={styles.summaryLabel}>
                                Summary Status
                            </p>
                            <p className={styles.summaryValueSmall}>
                                {toTitleCase(summary.status)}
                            </p>
                        </div>
                    </div>
                    <div className={styles.summaryCard}>
                        <div className={styles.summaryIcon}>
                            <FiClock />
                        </div>
                        <div>
                            <p className={styles.summaryLabel}>Generated At</p>
                            <p className={styles.summaryValueSmall}>
                                {summary.generated_at
                                    ? formatDateTime(summary.generated_at)
                                    : 'Unavailable'}
                            </p>
                        </div>
                    </div>
                    <div className={styles.summaryCard}>
                        <div className={styles.summaryIcon}>
                            <FiClock />
                        </div>
                        <div>
                            <p className={styles.summaryLabel}>Latest Log</p>
                            <p className={styles.summaryValueSmall}>
                                {summary.centralized_overview.latest_log_at
                                    ? formatDateTime(
                                          summary.centralized_overview
                                              .latest_log_at
                                      )
                                    : 'Unavailable'}
                            </p>
                        </div>
                    </div>
                    <div className={styles.summaryCard}>
                        <div className={styles.summaryIcon}>
                            <FiServer />
                        </div>
                        <div>
                            <p className={styles.summaryLabel}>Partial Data</p>
                            <p className={styles.summaryValueSmall}>
                                {summary.partial_data ? 'Yes' : 'No'}
                            </p>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className={styles.stateCard}>
                        <div className={styles.loadingSpinner} />
                        <p>Loading audit logs...</p>
                    </div>
                ) : filteredRecords.length === 0 ? (
                    <div className={styles.stateCard}>
                        <FiSearch className={styles.stateIcon} />
                        <h3>No audit logs found</h3>
                        <p>
                            Try widening the selected time range or removing
                            some filters.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Time</th>
                                        <th>Service</th>
                                        <th>User</th>
                                        <th>Action</th>
                                        <th>Target Entity</th>
                                        <th>Target ID</th>
                                        <th>IP Address</th>
                                        <th>Payload</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedRecords.map((record) => {
                                        const identityPrimary =
                                            getIdentityPrimaryText(record);
                                        const targetPrimary =
                                            getTargetPrimaryText(record);
                                        const idCopied =
                                            copiedActorRecordId === record.id;

                                        return (
                                            <tr
                                                key={`${record.service_name}-${record.id}`}
                                            >
                                                <td>
                                                    <div
                                                        className={
                                                            styles.primaryCell
                                                        }
                                                    >
                                                        {formatDateTime(
                                                            record.created_at
                                                        )}
                                                    </div>
                                                    <div
                                                        className={
                                                            styles.secondaryCell
                                                        }
                                                    >
                                                        {record.created_at}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            styles.serviceBadge
                                                        }
                                                    >
                                                        {record.serviceLabel}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div
                                                        className={
                                                            styles.identityCell
                                                        }
                                                    >
                                                        <div
                                                            className={
                                                                styles.identityPrimary
                                                            }
                                                            title={
                                                                identityPrimary
                                                            }
                                                        >
                                                            {identityPrimary}
                                                        </div>
                                                        {record.actor_id ? (
                                                            <button
                                                                type="button"
                                                                className={
                                                                    styles.identitySecondaryButton
                                                                }
                                                                onClick={() => {
                                                                    void handleCopyActorId(
                                                                        record.actor_id,
                                                                        record.id
                                                                    );
                                                                }}
                                                                title={
                                                                    record.actor_id
                                                                }
                                                            >
                                                                <FiCopy />
                                                                <span>
                                                                    {idCopied
                                                                        ? 'Copied actor id'
                                                                        : record.actor_id}
                                                                </span>
                                                            </button>
                                                        ) : (
                                                            <span
                                                                className={
                                                                    styles.identitySecondaryText
                                                                }
                                                            >
                                                                System event
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <div
                                                        className={
                                                            styles.primaryCell
                                                        }
                                                    >
                                                        {record.actionLabel}
                                                    </div>
                                                    <div
                                                        className={
                                                            styles.secondaryCell
                                                        }
                                                    >
                                                        {record.action_code}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            styles.entityBadge
                                                        }
                                                    >
                                                        {record.target_entity}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div
                                                        className={
                                                            styles.identityCell
                                                        }
                                                    >
                                                        <div
                                                            className={
                                                                styles.identityPrimary
                                                            }
                                                            title={
                                                                record.targetEmail ??
                                                                record.target_id ??
                                                                'N/A'
                                                            }
                                                        >
                                                            {targetPrimary}
                                                        </div>
                                                        {record.target_id ? (
                                                            <span
                                                                className={
                                                                    styles.identitySecondaryText
                                                                }
                                                                title={
                                                                    record.target_id
                                                                }
                                                            >
                                                                {
                                                                    record.target_id
                                                                }
                                                            </span>
                                                        ) : (
                                                            <span
                                                                className={
                                                                    styles.identitySecondaryText
                                                                }
                                                            >
                                                                No target
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    <span
                                                        className={
                                                            styles.codeText
                                                        }
                                                    >
                                                        {record.ip_address ??
                                                            'N/A'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <details
                                                        className={
                                                            styles.payloadDetails
                                                        }
                                                    >
                                                        <summary>
                                                            {
                                                                record.payloadSummary
                                                            }
                                                        </summary>
                                                        <pre
                                                            className={
                                                                styles.payloadPre
                                                            }
                                                        >
                                                            {JSON.stringify(
                                                                record.changes_json,
                                                                null,
                                                                2
                                                            )}
                                                        </pre>
                                                    </details>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className={styles.paginationFooter}>
                            <span className={styles.paginationText}>
                                Showing {(safeCurrentPage - 1) * pageSize + 1}-
                                {Math.min(
                                    safeCurrentPage * pageSize,
                                    filteredRecords.length
                                )}{' '}
                                of {filteredRecords.length} logs
                            </span>

                            <div className={styles.paginationActions}>
                                <button
                                    type="button"
                                    className={styles.paginationButton}
                                    onClick={() =>
                                        setCurrentPage((previousPage) =>
                                            Math.max(previousPage - 1, 1)
                                        )
                                    }
                                    disabled={safeCurrentPage === 1}
                                >
                                    <FiChevronLeft />
                                </button>
                                <span className={styles.paginationIndicator}>
                                    Page {safeCurrentPage} / {totalPages}
                                </span>
                                <button
                                    type="button"
                                    className={styles.paginationButton}
                                    onClick={() =>
                                        setCurrentPage((previousPage) =>
                                            Math.min(
                                                previousPage + 1,
                                                totalPages
                                            )
                                        )
                                    }
                                    disabled={safeCurrentPage === totalPages}
                                >
                                    <FiChevronRight />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default AuditLogsPage;
