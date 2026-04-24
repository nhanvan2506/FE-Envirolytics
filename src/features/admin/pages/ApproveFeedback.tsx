import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    FiCheck,
    FiEye,
    FiEyeOff,
    FiFilter,
    FiPaperclip,
    FiRefreshCw,
    FiSearch,
    FiTrash2,
    FiX,
} from 'react-icons/fi';
import UserAvatar from '../../../components/UserAvatar';
import {
    listModerationFeedbacks,
    moderateFeedback,
    softDeleteFeedback,
    type FeedbackModerationRecord,
} from '../../../services/approveFeedbackService';
import { getUsersDisplayInfo } from '../../../services/userService';
import { getUserAvatarInitial } from '../../../utils/userAvatar';
import styles from './ApproveFeedback.module.css';

type FeedbackTab = 'Pending' | 'Approved' | 'Rejected' | 'Hidden';

type FeedbackAction = 'approved' | 'rejected' | 'hidden' | 'deleted';

interface FeedbackCard {
    id: string;
    user: {
        id: string;
        name: string;
        avatar: string;
        avatarUrl: string | null;
    };
    role: 'Citizen' | 'Local Gov' | 'Admin' | 'Unknown';
    category: 'Hazard' | 'UI/System' | 'Forecast';
    title: string;
    description: string;
    date: string;
    createdAt: string | null;
    status: FeedbackTab;
    moderationReason: string | null;
    attachments: Array<{
        id: string;
        name: string;
        url: string | null;
        mimeType: string | null;
    }>;
}

const STATUS_TAB_MAP: Record<string, FeedbackTab | null> = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    hidden: 'Hidden',
};

const ROLE_LABEL_MAP: Record<string, FeedbackCard['role']> = {
    civilian: 'Citizen',
    local_government: 'Local Gov',
    admin: 'Admin',
};

const getRoleLabel = (role: string): FeedbackCard['role'] => {
    const normalizedRole = role.trim().toLowerCase();
    return ROLE_LABEL_MAP[normalizedRole] ?? 'Unknown';
};

const SUBJECT_LABEL_MAP: Record<string, FeedbackCard['category']> = {
    hazard: 'Hazard',
    system: 'UI/System',
    forecast: 'Forecast',
};

type CategoryFilter = 'All' | FeedbackCard['category'];
type RoleFilter = 'All' | FeedbackCard['role'];
type SortOrder = 'newest' | 'oldest' | 'az';

const CATEGORY_FILTER_OPTIONS: CategoryFilter[] = [
    'All',
    'Hazard',
    'UI/System',
    'Forecast',
];

const ROLE_FILTER_OPTIONS: RoleFilter[] = [
    'All',
    'Citizen',
    'Local Gov',
    'Admin',
];

const SORT_ORDER_OPTIONS: Array<{ value: SortOrder; label: string }> = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'az', label: 'Title A-Z' },
];

const formatDate = (value: string | null): string => {
    if (!value) {
        return 'Unknown date';
    }

    const parsedDate = new Date(value);
    if (Number.isNaN(parsedDate.getTime())) {
        return 'Unknown date';
    }

    return parsedDate.toLocaleDateString('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
};

const buildTitle = (text: string): string => {
    const normalizedText = text.replace(/\s+/g, ' ').trim();
    if (!normalizedText) {
        return 'Untitled feedback';
    }

    const sentenceBoundary = normalizedText.search(/[.!?]/);
    const firstSentence =
        sentenceBoundary >= 0
            ? normalizedText.slice(0, sentenceBoundary + 1)
            : normalizedText;

    const titleSource =
        firstSentence.length > 72
            ? `${firstSentence.slice(0, 69).trimEnd()}...`
            : firstSentence;

    return titleSource || 'Untitled feedback';
};

const formatLoadError = (error: unknown): string => {
    if (
        typeof error === 'object' &&
        error !== null &&
        'response' in error &&
        typeof error.response === 'object' &&
        error.response !== null &&
        'data' in error.response
    ) {
        const { data } = error.response as {
            data?: { detail?: string; message?: string };
        };

        if (typeof data?.detail === 'string' && data.detail.trim().length > 0) {
            return data.detail;
        }

        if (
            typeof data?.message === 'string' &&
            data.message.trim().length > 0
        ) {
            return data.message;
        }
    }

    if (error instanceof Error && error.message.trim().length > 0) {
        return error.message;
    }

    return 'Unable to load feedback moderation data.';
};

const isImageAttachment = (
    fileName: string,
    mimeType: string | null,
    url: string | null
): boolean => {
    const normalizedMimeType = mimeType?.toLowerCase() ?? '';
    if (normalizedMimeType.startsWith('image/')) {
        return true;
    }

    const source = (url || fileName).toLowerCase();
    return /\.(avif|bmp|gif|ico|jpe?g|png|svg|webp)(\?|#|$)/.test(source);
};

const normalizeSearchValue = (value: string): string => {
    return value.trim().toLowerCase();
};

const getCreatedAtTimestamp = (value: string | null): number => {
    if (!value) {
        return 0;
    }

    const parsedValue = new Date(value).getTime();
    return Number.isNaN(parsedValue) ? 0 : parsedValue;
};

const mapFeedbackRecordToCard = (
    feedback: FeedbackModerationRecord,
    authorName: string,
    authorAvatarUrl: string | null
): FeedbackCard | null => {
    if (feedback.is_deleted) {
        return null;
    }

    const mappedStatus = STATUS_TAB_MAP[feedback.status];
    if (!mappedStatus) {
        return null;
    }

    return {
        id: feedback.id,
        user: {
            id: feedback.author_id,
            name: authorName,
            avatar: getUserAvatarInitial(authorName),
            avatarUrl: authorAvatarUrl,
        },
        role: getRoleLabel(feedback.author_role),
        category: SUBJECT_LABEL_MAP[feedback.subject_type] ?? 'UI/System',
        title: buildTitle(feedback.text),
        description: feedback.text,
        date: formatDate(feedback.created_at),
        createdAt: feedback.created_at,
        status: mappedStatus,
        moderationReason: feedback.moderation_reason,
        attachments: feedback.attachments.map((attachment) => ({
            id: attachment.id,
            name: attachment.file_name,
            url: attachment.file_url ?? attachment.file,
            mimeType: attachment.mime_type,
        })),
    };
};

const ApproveFeedback: React.FC = () => {
    const [activeTab, setActiveTab] = useState<FeedbackTab>('Pending');
    const [feedbacks, setFeedbacks] = useState<FeedbackCard[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actingId, setActingId] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<{
        action: FeedbackAction;
        text: string;
    } | null>(null);
    const [hiddenCount, setHiddenCount] = useState(0);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
    const [roleFilter, setRoleFilter] = useState<RoleFilter>('All');
    const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

    const loadFeedbacks = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const records = await listModerationFeedbacks();
            const authorIds = records.map((record) => record.author_id);
            const userDirectory = await getUsersDisplayInfo(authorIds);

            const mappedFeedbacks = records
                .map((record) => {
                    const author = userDirectory.get(record.author_id);
                    const authorName = author?.name || 'Unknown User';
                    return mapFeedbackRecordToCard(
                        record,
                        authorName,
                        author?.avatarUrl || null
                    );
                })
                .filter((record): record is FeedbackCard => record !== null);

            setHiddenCount(records.length - mappedFeedbacks.length);
            setFeedbacks(mappedFeedbacks);
        } catch (loadError) {
            console.error(
                'Failed to load feedback moderation data:',
                loadError
            );
            setFeedbacks([]);
            setHiddenCount(0);
            setError(formatLoadError(loadError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadFeedbacks();
    }, [loadFeedbacks]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearchQuery(searchInput);
        }, 300);

        return () => window.clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        if (!actionMessage) {
            return undefined;
        }

        const timer = window.setTimeout(() => {
            setActionMessage(null);
        }, 2500);

        return () => window.clearTimeout(timer);
    }, [actionMessage]);

    const feedbackCounts = useMemo(() => {
        return feedbacks.reduce<Record<FeedbackTab, number>>(
            (accumulator, feedback) => {
                accumulator[feedback.status] += 1;
                return accumulator;
            },
            {
                Pending: 0,
                Approved: 0,
                Rejected: 0,
                Hidden: 0,
            }
        );
    }, [feedbacks]);

    const tabFeedbacks = useMemo(() => {
        return feedbacks.filter((feedback) => feedback.status === activeTab);
    }, [activeTab, feedbacks]);

    const filteredFeedbacks = useMemo(() => {
        const normalizedSearchQuery =
            normalizeSearchValue(debouncedSearchQuery);

        return [...tabFeedbacks]
            .filter((feedback) => {
                if (
                    categoryFilter !== 'All' &&
                    feedback.category !== categoryFilter
                ) {
                    return false;
                }

                if (roleFilter !== 'All' && feedback.role !== roleFilter) {
                    return false;
                }

                if (!normalizedSearchQuery) {
                    return true;
                }

                const searchableContent = [
                    feedback.title,
                    feedback.description,
                    feedback.user.name,
                ]
                    .map((value) => normalizeSearchValue(value))
                    .join(' ');

                return searchableContent.includes(normalizedSearchQuery);
            })
            .sort((left, right) => {
                if (sortOrder === 'az') {
                    return left.title.localeCompare(right.title, undefined, {
                        sensitivity: 'base',
                    });
                }

                const leftTimestamp = getCreatedAtTimestamp(left.createdAt);
                const rightTimestamp = getCreatedAtTimestamp(right.createdAt);

                return sortOrder === 'oldest'
                    ? leftTimestamp - rightTimestamp
                    : rightTimestamp - leftTimestamp;
            });
    }, [
        categoryFilter,
        debouncedSearchQuery,
        roleFilter,
        sortOrder,
        tabFeedbacks,
    ]);

    const hasActiveFilters =
        normalizeSearchValue(searchInput).length > 0 ||
        categoryFilter !== 'All' ||
        roleFilter !== 'All';

    const handleModeration = useCallback(
        async (
            feedbackId: string,
            nextStatus: 'approved' | 'rejected' | 'hidden',
            successAction: FeedbackAction,
            successText: string,
            reasonPrompt?: string
        ) => {
            let moderationReason: string | undefined;

            if (reasonPrompt) {
                const promptedReason = window.prompt(reasonPrompt, '')?.trim();
                if (!promptedReason) {
                    setError(
                        'A moderation reason is required for this action.'
                    );
                    return;
                }
                moderationReason = promptedReason;
            }

            setActingId(feedbackId);
            setError(null);

            try {
                const updatedFeedback = await moderateFeedback(feedbackId, {
                    status: nextStatus,
                    moderation_reason: moderationReason,
                });
                const authorInfo = await getUsersDisplayInfo([
                    updatedFeedback.author_id,
                ]);
                const resolvedAuthor = authorInfo.get(
                    updatedFeedback.author_id
                );
                const authorName = resolvedAuthor?.name || 'Unknown User';
                const mappedFeedback = mapFeedbackRecordToCard(
                    updatedFeedback,
                    authorName,
                    resolvedAuthor?.avatarUrl || null
                );

                if (!mappedFeedback) {
                    throw new Error(
                        'The backend returned a feedback status that is not supported by this page.'
                    );
                }

                setFeedbacks((previousFeedbacks) =>
                    previousFeedbacks.map((feedback) =>
                        feedback.id === feedbackId ? mappedFeedback : feedback
                    )
                );
                setActionMessage({
                    action: successAction,
                    text: successText,
                });
            } catch (mutationError) {
                console.error('Failed to moderate feedback:', mutationError);
                setError(formatLoadError(mutationError));
            } finally {
                setActingId(null);
            }
        },
        []
    );

    const handleSoftDelete = useCallback(async (feedback: FeedbackCard) => {
        const confirmed = window.confirm(
            `Soft-delete this feedback?\n\n${feedback.title}\n\nThis will remove it from the moderation board without permanently deleting the database record.`
        );

        if (!confirmed) {
            return;
        }

        const deletionReason = window
            .prompt('Optional delete reason:', feedback.moderationReason ?? '')
            ?.trim();

        setActingId(feedback.id);
        setError(null);

        try {
            await softDeleteFeedback(feedback.id, {
                deletion_reason: deletionReason || undefined,
            });
            setFeedbacks((previousFeedbacks) =>
                previousFeedbacks.filter(
                    (currentFeedback) => currentFeedback.id !== feedback.id
                )
            );
            setActionMessage({
                action: 'deleted',
                text: 'Feedback soft-deleted successfully.',
            });
        } catch (mutationError) {
            console.error('Failed to soft-delete feedback:', mutationError);
            setError(formatLoadError(mutationError));
        } finally {
            setActingId(null);
        }
    }, []);

    return (
        <div className={styles.approveFeedback}>
            <div className={styles.header}>
                <h2 className={styles.title}>Feedback Management</h2>
            </div>

            <div className={styles.toolbarHeader}>
                {hiddenCount > 0 ? (
                    <div className={styles.hiddenNotice}>
                        {hiddenCount} feedback item{hiddenCount > 1 ? 's' : ''}{' '}
                        with unsupported or deleted state are hidden.
                    </div>
                ) : (
                    <div className={styles.toolbarSpacer} />
                )}

                <button
                    type="button"
                    onClick={() => void loadFeedbacks()}
                    disabled={loading}
                    className={`${styles.btn} ${styles.approveBtn} ${styles.refreshButton}`}
                >
                    <FiRefreshCw />
                    <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
                </button>
            </div>

            <div className={styles.filterToolbar}>
                <label className={styles.searchField}>
                    <FiSearch className={styles.searchIcon} />
                    <input
                        type="search"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Search by title, content, or author"
                        className={styles.searchInput}
                        aria-label="Search feedback"
                    />
                </label>

                <label className={styles.selectField}>
                    <FiFilter className={styles.selectIcon} />
                    <select
                        value={categoryFilter}
                        onChange={(event) =>
                            setCategoryFilter(
                                event.target.value as CategoryFilter
                            )
                        }
                        className={styles.filterSelect}
                        aria-label="Filter feedback by category"
                    >
                        {CATEGORY_FILTER_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option === 'All' ? 'All categories' : option}
                            </option>
                        ))}
                    </select>
                </label>

                <label className={styles.selectField}>
                    <FiFilter className={styles.selectIcon} />
                    <select
                        value={roleFilter}
                        onChange={(event) =>
                            setRoleFilter(event.target.value as RoleFilter)
                        }
                        className={styles.filterSelect}
                        aria-label="Filter feedback by author role"
                    >
                        {ROLE_FILTER_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option === 'All' ? 'All roles' : option}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {error ? (
                <div
                    style={{
                        marginBottom: '16px',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        color: '#b91c1c',
                        fontFamily: 'Poppins, sans-serif',
                        fontSize: '14px',
                    }}
                >
                    {error}
                </div>
            ) : null}

            {actionMessage ? (
                <div
                    className={`${styles.actionMessage} ${styles[actionMessage.action]}`}
                    style={{ marginBottom: '16px' }}
                >
                    {actionMessage.text}
                </div>
            ) : null}

            <div className={styles.tabs}>
                {(['Pending', 'Approved', 'Rejected', 'Hidden'] as const).map(
                    (tab) => (
                        <button
                            key={tab}
                            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
                            onClick={() => setActiveTab(tab)}
                            type="button"
                        >
                            {tab}
                            <span className={styles.tabCount}>
                                {feedbackCounts[tab]}
                            </span>
                        </button>
                    )
                )}
            </div>

            <div className={styles.sortBar}>
                <div className={styles.sortControls}>
                    <span className={styles.sortLabel}>Sort by</span>
                    <select
                        value={sortOrder}
                        onChange={(event) =>
                            setSortOrder(event.target.value as SortOrder)
                        }
                        className={styles.sortSelect}
                        aria-label="Sort feedback list"
                    >
                        {SORT_ORDER_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className={styles.resultCount}>
                    Showing {filteredFeedbacks.length} of {tabFeedbacks.length}{' '}
                    {activeTab.toLowerCase()} feedback item
                    {tabFeedbacks.length === 1 ? '' : 's'}
                </div>
            </div>

            <div className={styles.feedbackGrid}>
                {loading ? (
                    <div className={styles.emptyState}>
                        <p>Loading feedback moderation data...</p>
                    </div>
                ) : filteredFeedbacks.length > 0 ? (
                    filteredFeedbacks.map((feedback) => {
                        const isMutating = actingId === feedback.id;

                        return (
                            <div key={feedback.id} className={styles.card}>
                                <div className={styles.cardHeader}>
                                    <div className={styles.userInfo}>
                                        <UserAvatar
                                            name={feedback.user.name}
                                            src={feedback.user.avatarUrl}
                                            size={48}
                                            className={styles.avatar}
                                            initial={feedback.user.avatar}
                                        />
                                        <div className={styles.userDetails}>
                                            <h4 className={styles.userName}>
                                                {feedback.user.name}
                                            </h4>
                                            <div className={styles.userMeta}>
                                                <span
                                                    className={`${styles.roleBadge} ${
                                                        feedback.role ===
                                                        'Local Gov'
                                                            ? styles.roleBadgeGov
                                                            : styles.roleBadgeCitizen
                                                    }`}
                                                >
                                                    {feedback.role}
                                                </span>
                                                <span className={styles.date}>
                                                    {feedback.date}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <span
                                        className={`${styles.categoryBadge} ${
                                            feedback.category === 'Hazard'
                                                ? styles.catHazard
                                                : feedback.category ===
                                                    'UI/System'
                                                  ? styles.catSystem
                                                  : styles.catForecast
                                        }`}
                                    >
                                        {feedback.category}
                                    </span>
                                </div>

                                <div className={styles.cardBody}>
                                    <h3 className={styles.feedbackTitle}>
                                        {feedback.title}
                                    </h3>
                                    <p className={styles.description}>
                                        {feedback.description}
                                    </p>

                                    {feedback.attachments.length > 0 ? (
                                        <div className={styles.attachments}>
                                            {feedback.attachments.map(
                                                (file) => {
                                                    const isImage =
                                                        isImageAttachment(
                                                            file.name,
                                                            file.mimeType,
                                                            file.url
                                                        );

                                                    return (
                                                        <div
                                                            key={file.id}
                                                            className={
                                                                styles.attachmentItem
                                                            }
                                                        >
                                                            {isImage &&
                                                            file.url ? (
                                                                <a
                                                                    href={
                                                                        file.url
                                                                    }
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className={
                                                                        styles.attachmentPreviewLink
                                                                    }
                                                                >
                                                                    <img
                                                                        src={
                                                                            file.url
                                                                        }
                                                                        alt={
                                                                            file.name
                                                                        }
                                                                        className={
                                                                            styles.attachmentPreviewImage
                                                                        }
                                                                        loading="lazy"
                                                                    />
                                                                </a>
                                                            ) : (
                                                                <FiPaperclip
                                                                    className={
                                                                        styles.attachmentIcon
                                                                    }
                                                                />
                                                            )}
                                                            {file.url ? (
                                                                <a
                                                                    href={
                                                                        file.url
                                                                    }
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className={
                                                                        styles.attachmentLink
                                                                    }
                                                                >
                                                                    {file.name}
                                                                </a>
                                                            ) : (
                                                                <span>
                                                                    {file.name}
                                                                </span>
                                                            )}
                                                        </div>
                                                    );
                                                }
                                            )}
                                        </div>
                                    ) : null}

                                    {feedback.moderationReason ? (
                                        <div
                                            style={{
                                                padding: '10px 12px',
                                                borderRadius: '10px',
                                                background: '#f8fafc',
                                                border: '1px solid #e2e8f0',
                                                color: '#475569',
                                                fontSize: '13px',
                                                lineHeight: 1.5,
                                                fontFamily:
                                                    'Poppins, sans-serif',
                                            }}
                                        >
                                            <strong>Moderation note:</strong>{' '}
                                            {feedback.moderationReason}
                                        </div>
                                    ) : null}
                                </div>

                                {feedback.status === 'Pending' ? (
                                    <div className={styles.cardFooter}>
                                        <button
                                            type="button"
                                            className={`${styles.btn} ${styles.rejectBtn}`}
                                            onClick={() =>
                                                void handleModeration(
                                                    feedback.id,
                                                    'rejected',
                                                    'rejected',
                                                    'Feedback rejected successfully.',
                                                    'Enter a moderation reason for rejecting this feedback:'
                                                )
                                            }
                                            disabled={isMutating}
                                        >
                                            <FiX />
                                            <span>
                                                {isMutating
                                                    ? 'Processing...'
                                                    : 'Reject'}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            className={`${styles.btn} ${styles.approveBtn}`}
                                            onClick={() =>
                                                void handleModeration(
                                                    feedback.id,
                                                    'approved',
                                                    'approved',
                                                    'Feedback approved successfully.'
                                                )
                                            }
                                            disabled={isMutating}
                                        >
                                            <FiCheck />
                                            <span>
                                                {isMutating
                                                    ? 'Processing...'
                                                    : 'Approve'}
                                            </span>
                                        </button>
                                    </div>
                                ) : feedback.status === 'Approved' ? (
                                    <div className={styles.cardFooter}>
                                        <button
                                            type="button"
                                            className={`${styles.btn} ${styles.deleteBtn}`}
                                            onClick={() =>
                                                void handleSoftDelete(feedback)
                                            }
                                            disabled={isMutating}
                                        >
                                            <FiTrash2 />
                                            <span>
                                                {isMutating
                                                    ? 'Processing...'
                                                    : 'Delete'}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            className={`${styles.btn} ${styles.hideBtn}`}
                                            onClick={() =>
                                                void handleModeration(
                                                    feedback.id,
                                                    'hidden',
                                                    'hidden',
                                                    'Feedback hidden successfully.',
                                                    'Enter a moderation reason for hiding this feedback:'
                                                )
                                            }
                                            disabled={isMutating}
                                        >
                                            <FiEyeOff />
                                            <span>
                                                {isMutating
                                                    ? 'Processing...'
                                                    : 'Hide'}
                                            </span>
                                        </button>
                                    </div>
                                ) : feedback.status === 'Hidden' ? (
                                    <div className={styles.cardFooter}>
                                        <button
                                            type="button"
                                            className={`${styles.btn} ${styles.deleteBtn}`}
                                            onClick={() =>
                                                void handleSoftDelete(feedback)
                                            }
                                            disabled={isMutating}
                                        >
                                            <FiTrash2 />
                                            <span>
                                                {isMutating
                                                    ? 'Processing...'
                                                    : 'Delete'}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            className={`${styles.btn} ${styles.approveBtn}`}
                                            onClick={() =>
                                                void handleModeration(
                                                    feedback.id,
                                                    'approved',
                                                    'approved',
                                                    'Feedback restored to approved visibility.'
                                                )
                                            }
                                            disabled={isMutating}
                                        >
                                            <FiEye />
                                            <span>
                                                {isMutating
                                                    ? 'Processing...'
                                                    : 'Unhide'}
                                            </span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className={styles.statusBadge}>
                                        <span
                                            className={`${styles.status} ${styles.statusRejected}`}
                                        >
                                            ✗ Rejected
                                        </span>
                                    </div>
                                )}
                            </div>
                        );
                    })
                ) : (
                    <div className={styles.emptyState}>
                        <p>
                            {hasActiveFilters
                                ? `No ${activeTab.toLowerCase()} feedback matches the current filters.`
                                : `No ${activeTab.toLowerCase()} feedback at the moment.`}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ApproveFeedback;
