import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './Activity.module.css';

import AttachFileIcon from '@mui/icons-material/AttachFile';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import DownloadIcon from '@mui/icons-material/Download';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import ImageIcon from '@mui/icons-material/Image';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import TableChartIcon from '@mui/icons-material/TableChart';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { FiPlus, FiSearch } from 'react-icons/fi';

import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import CustomSelect from '../../../components/CustomSelect';
import DateTimeField from '../../../components/DateTimeField';
import { getProvinceName } from '../../../config/vietnam-province';
import { useUser } from '../../../context/UserContext';
import { getUserRole } from '../../../lib/rbac';
import apiClient from '../../../services/apiClient';
import {
    CAMPAIGN_ATTACHMENT_ACCEPT,
    deleteAttachment,
    formatFileSize,
    getAttachmentFileType,
    getFileIconType,
    getUploadErrorMessage,
    listCampaignAttachments,
    uploadAttachment,
    validateCampaignAttachmentFile,
    type Attachment,
} from '../../../services/attachmentService';
import {
    CAMPAIGN_STATUS_TRANSITIONS,
    transitionCampaignStatus,
    type CampaignStatus,
} from '../../../services/campaignService';
import { getUserDisplayInfo } from '../../../services/userService';
import { getUserAvatarInitial } from '../../../utils/userAvatar';

dayjs.extend(customParseFormat);

// =====================
// Backend types
// =====================
interface BackendCampaign {
    id: string;
    creator_gov_id: string;
    creator_id?: string; // User ID of the creator
    creator_name: string;
    created_by?: {
        id: string;
        name: string;
    };
    title: string;
    description: string;
    start_at: string;
    end_at: string;
    region_id: number;
    categories: 'community' | 'charity' | 'environment';
    status: CampaignStatus;
    created_at: string;
    updated_at: string;
    activities_count?: number;
    attachments_count?: number;
}

type ActivityCategory =
    | 'community_support'
    | 'charity'
    | 'environment'
    | 'education'
    | 'healthcare';

type ActivityStatus =
    | 'planned'
    | 'open'
    | 'in_progress'
    | 'completed'
    | 'cancelled';

interface BackendActivity {
    id: string;
    title: string;
    description: string;
    category: ActivityCategory;
    status: ActivityStatus;
    start_at: string;
    end_at: string;
    creator_name: string;
    creator_id?: string; // User ID of the creator
    max_participants: number;
    current_participants?: number;
    participants_count?: number;
    attachments_count?: number;
    created_at: string;
}

interface ApiListResponse<T> {
    results: T[];
    count: number;
    next: string | null;
    previous: string | null;
}

// =====================
// UI types
// =====================
interface CampaignDetail {
    id: string;
    title: string;
    createdBy: { name: string; avatar: string; avatarUrl: string | null };
    location: string;
    category: BackendCampaign['categories'];
    status: BackendCampaign['status'];
    timeRange: string;
    description: string;
    tags: { name: string; className: string }[]; // Category first, then Location
    attachmentsCount: number;
    creatorId?: string;
}

interface ActivityItem {
    id: string;
    title: string;
    createdBy: { name: string; avatar: string; avatarUrl: string | null };
    creatorId?: string;
    category: ActivityCategory;
    status: ActivityStatus;
    maxParticipants: number;
    currentParticipants: number;
    timeRange: string;
    description: string;
}

// =====================
// Helpers
// =====================
const formatDateToDisplay = (dateStr?: string): string => {
    if (!dateStr) return 'N/A';
    return dayjs(dateStr).format('DD/MM/YYYY');
};

// ---- Campaign category helpers (community/charity/environment) ----
const getCampaignCategoryDisplay = (cat: BackendCampaign['categories']) => {
    const m: Record<BackendCampaign['categories'], string> = {
        community: 'Community Support',
        charity: 'Charity',
        environment: 'Environment',
    };
    return m[cat];
};

const getCampaignCategoryClassName = (cat: BackendCampaign['categories']) => {
    if (cat === 'environment') return 'green';
    if (cat === 'charity') return 'pink';
    return 'orange';
};

// ---- Campaign status helpers (draft/published/completed/cancelled) ----
const getCampaignStatusDisplay = (status: BackendCampaign['status']) => {
    const m: Record<BackendCampaign['status'], string> = {
        draft: 'Draft',
        published: 'Published',
        in_progress: 'In Progress',
        completed: 'Completed',
        cancelled: 'Cancelled',
        archived: 'Archived',
    };
    return m[status];
};

const formatApiErrorValue = (value: unknown): string | null => {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) {
        const messages = value
            .map((item) => formatApiErrorValue(item))
            .filter((item): item is string => Boolean(item));
        return messages.length > 0 ? messages.join(' ') : null;
    }
    if (value && typeof value === 'object') {
        const messages = Object.values(value)
            .map((item) => formatApiErrorValue(item))
            .filter((item): item is string => Boolean(item));
        return messages.length > 0 ? messages.join(' ') : null;
    }
    return null;
};

const getApiErrorMessage = (error: unknown, fallback: string): string => {
    const data = (error as { response?: { data?: unknown } })?.response?.data;
    return formatApiErrorValue(data) ?? fallback;
};

// ---- Activity category helpers (community_support/...) ----
const getActivityCategoryDisplay = (cat: ActivityCategory) => {
    const m: Record<ActivityCategory, string> = {
        community_support: 'Community Support',
        charity: 'Charity',
        environment: 'Environment',
        education: 'Education',
        healthcare: 'Healthcare',
    };
    return m[cat];
};

const getActivityCategoryClassName = (cat: ActivityCategory) => {
    switch (cat) {
        case 'community_support':
            return 'orange';
        case 'charity':
            return 'pink';
        case 'environment':
            return 'green';
        case 'education':
            return 'lightBlue';
        case 'healthcare':
            return 'purple';
        default:
            return 'lightBlue';
    }
};

// ---- Activity status helpers (planned/open/...) ----
const getActivityStatusDisplay = (status: ActivityStatus) => {
    const m: Record<ActivityStatus, string> = {
        planned: 'Planned',
        open: 'Open',
        in_progress: 'In Progress',
        completed: 'Completed',
        cancelled: 'Cancelled',
    };
    return m[status];
};

const Activity: React.FC = () => {
    const navigate = useNavigate();
    const { campaignId } = useParams<{ campaignId: string }>();
    const { user } = useUser();
    const userRole = getUserRole(user);

    // ===== Campaign detail =====
    const [campaignData, setCampaignData] = useState<CampaignDetail | null>(
        null
    );
    const [campaignLoading, setCampaignLoading] = useState(true);
    const [campaignError, setCampaignError] = useState<string | null>(null);
    const [campaignStatusError, setCampaignStatusError] = useState<
        string | null
    >(null);
    const [campaignStatusUpdating, setCampaignStatusUpdating] = useState(false);

    // ===== Activities list (lazy loading) =====
    const [activities, setActivities] = useState<ActivityItem[]>([]);
    const [activitiesCount, setActivitiesCount] = useState(0);

    const [isLoading, setIsLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);

    const [error, setError] = useState<string | null>(null);
    const [fetchAttempts, setFetchAttempts] = useState(0);
    const MAX_FETCH_ATTEMPTS = 3;
    const [pageSize] = useState(10);

    // ===== Filters (same layout as Dashboard) =====
    const [searchQuery, setSearchQuery] = useState('');
    const [fromFilter, setFromFilter] = useState<Dayjs | undefined>(undefined);
    const [toFilter, setToFilter] = useState<Dayjs | undefined>(undefined);

    const [selectedCategories, setSelectedCategories] = useState<
        ActivityCategory[]
    >([]);
    const [statusFilter, setStatusFilter] = useState<'All' | ActivityStatus>(
        'All'
    );

    const [myActivities, setMyActivities] = useState(false);
    const [sortBy, setSortBy] = useState<'newest' | 'hottest' | 'your'>(
        'newest'
    );

    // ===== Tabs =====
    const [activeTab, setActiveTab] = useState<'activities' | 'files'>(
        'activities'
    );

    // ===== Attachments =====
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [attachmentsLoading, setAttachmentsLoading] = useState(false);
    const [attachmentsError, setAttachmentsError] = useState<string | null>(
        null
    );
    const [uploadingFiles, setUploadingFiles] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // ===== Infinite scroll refs =====
    const observerTarget = useRef<HTMLDivElement>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);

    const inFlightRef = useRef(false);
    const authBlockedRef = useRef(false);

    const attemptsRef = useRef(0);
    useEffect(() => {
        attemptsRef.current = fetchAttempts;
    }, [fetchAttempts]);

    // ===== Endpoints =====
    const ACTIVITY_LIST_URL = campaignId
        ? `/campaign/${campaignId}/activity/`
        : '';

    // =====================
    // Fetch campaign detail
    // =====================
    useEffect(() => {
        const run = async () => {
            if (!campaignId) return;

            try {
                setCampaignLoading(true);
                setCampaignError(null);

                const res = await apiClient.get<BackendCampaign>(
                    `/campaign/${campaignId}/`
                );
                const c = res.data;

                const locationName = getProvinceName(String(c.region_id));
                const startDate = formatDateToDisplay(c.start_at);
                const endDate = formatDateToDisplay(c.end_at);

                const creatorId =
                    c.created_by?.id || c.creator_id || c.creator_gov_id;
                const creatorName =
                    c.created_by?.name || c.creator_name || 'Unknown';
                const creatorAvatar = getUserAvatarInitial(creatorName);

                // Category tag should be before Location tag
                const categoryDisplay = getCampaignCategoryDisplay(
                    c.categories
                );

                setCampaignData({
                    id: c.id,
                    title: c.title,
                    createdBy: {
                        name: creatorName,
                        avatar: creatorAvatar,
                        avatarUrl: null,
                    },
                    location: locationName,
                    category: c.categories,
                    status: c.status,
                    timeRange: `${startDate} - ${endDate}`,
                    description: c.description,
                    tags: [
                        {
                            name: categoryDisplay,
                            className: getCampaignCategoryClassName(
                                c.categories
                            ),
                        },
                        { name: locationName, className: 'lightBlue' },
                    ],
                    attachmentsCount: c.attachments_count ?? 0,
                    creatorId,
                });

                // Fetch creator avatar info
                if (creatorId) {
                    getUserDisplayInfo(creatorId).then((info) => {
                        setCampaignData((prev) =>
                            prev
                                ? {
                                      ...prev,
                                      createdBy: {
                                          name:
                                              info.name || prev.createdBy.name,
                                          avatar:
                                              info.avatarInitial ||
                                              prev.createdBy.avatar,
                                          avatarUrl: info.avatarUrl,
                                      },
                                  }
                                : prev
                        );
                    });
                }
            } catch (e) {
                console.error(e);
                setCampaignError('Failed to load campaign details.');
            } finally {
                setCampaignLoading(false);
            }
        };

        run();
    }, [campaignId]);

    // =====================
    // Transform activity
    // =====================
    const transformActivity = (a: BackendActivity): ActivityItem => {
        const creatorName = a.creator_name || 'Unknown';
        const avatar = getUserAvatarInitial(creatorName);

        const start = formatDateToDisplay(a.start_at);
        const end = formatDateToDisplay(a.end_at);

        const currentParticipants =
            a.current_participants ?? a.participants_count ?? 0;

        return {
            id: a.id,
            title: a.title || 'Untitled Activity',
            createdBy: { name: creatorName, avatar, avatarUrl: null },
            creatorId: a.creator_id,
            category: a.category,
            status: a.status,
            maxParticipants: a.max_participants ?? 0,
            currentParticipants,
            timeRange: `${start} - ${end}`,
            description: a.description || '',
        };
    };

    // =====================
    // Build query params
    // =====================
    const buildQueryParams = useCallback(
        (page: number) => {
            const params: Record<string, string | number | boolean> = {
                page,
                page_size: pageSize,
            };

            if (searchQuery.trim()) params.search = searchQuery.trim();

            // Backend field is "category" (comma-separated)
            if (selectedCategories.length > 0)
                params.category = selectedCategories.join(',');

            if (statusFilter !== 'All') params.status = statusFilter;

            if (fromFilter)
                params.min_start_date = fromFilter.format('YYYY-MM-DD');
            if (toFilter) params.max_end_date = toFilter.format('YYYY-MM-DD');

            if (myActivities) params.my_activities = 'true';

            let ordering = '-created_at';
            if (sortBy === 'hottest') ordering = '-current_participants';
            params.ordering = ordering;

            return params;
        },
        [
            pageSize,
            searchQuery,
            selectedCategories,
            statusFilter,
            fromFilter,
            toFilter,
            myActivities,
            sortBy,
        ]
    );

    const stopInfiniteScroll = useCallback(() => {
        setHasMore(false);
        observerRef.current?.disconnect();
    }, []);

    // =====================
    // Fetch activities (lazy + retry)
    // =====================
    const fetchActivities = useCallback(
        async (page: number = 1, append: boolean = false) => {
            if (!ACTIVITY_LIST_URL) return;
            if (authBlockedRef.current) return;

            if (attemptsRef.current >= MAX_FETCH_ATTEMPTS) {
                stopInfiniteScroll();
                return;
            }

            if (inFlightRef.current) return;
            inFlightRef.current = true;

            try {
                setIsLoading(true);
                setError(null);

                const params = buildQueryParams(page);
                const res = await apiClient.get<
                    ApiListResponse<BackendActivity>
                >(ACTIVITY_LIST_URL, { params });

                const data = res.data;
                const mapped = data.results.map(transformActivity);

                setActivities((prev) =>
                    append ? [...prev, ...mapped] : mapped
                );
                setActivitiesCount(data.count);

                setHasMore(data.next !== null);
                setCurrentPage(page);

                attemptsRef.current = 0;
                setFetchAttempts(0);
            } catch (e: unknown) {
                console.error(e);

                // If auth fails, apiClient may redirect; stop scroll to avoid spam.
                const axiosError = e as { response?: { status?: number } };
                if (
                    axiosError?.response?.status === 401 ||
                    axiosError?.response?.status === 403
                ) {
                    authBlockedRef.current = true;
                    stopInfiniteScroll();
                    return;
                }

                const nextAttempt = attemptsRef.current + 1;
                attemptsRef.current = nextAttempt;
                setFetchAttempts(nextAttempt);

                setError(
                    e instanceof Error
                        ? e.message
                        : 'Failed to load activities.'
                );
                if (nextAttempt >= MAX_FETCH_ATTEMPTS) stopInfiniteScroll();
            } finally {
                inFlightRef.current = false;
                setIsLoading(false);
            }
        },
        [ACTIVITY_LIST_URL, buildQueryParams, stopInfiniteScroll]
    );

    // Reset & load page 1 when filters change
    useEffect(() => {
        if (!campaignId) return;

        authBlockedRef.current = false;
        attemptsRef.current = 0;

        setActivities([]);
        setActivitiesCount(0);
        setCurrentPage(1);
        setFetchAttempts(0);
        setError(null);
        setHasMore(true);

        fetchActivities(1, false);
    }, [
        campaignId,
        searchQuery,
        selectedCategories,
        statusFilter,
        fromFilter,
        toFilter,
        myActivities,
        sortBy,
        fetchActivities,
    ]);

    // Retry delay (like Dashboard)
    useEffect(() => {
        if (authBlockedRef.current) return;
        if (!error) return;
        if (isLoading) return;
        if (fetchAttempts <= 0) return;
        if (fetchAttempts >= MAX_FETCH_ATTEMPTS) return;

        const t = setTimeout(() => {
            const isAppend = currentPage > 1;
            fetchActivities(currentPage, isAppend);
        }, 1000);

        return () => clearTimeout(t);
    }, [error, isLoading, fetchAttempts, currentPage, fetchActivities]);

    // Infinite scroll observer
    useEffect(() => {
        if (authBlockedRef.current) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (authBlockedRef.current) return;

                if (
                    entries[0].isIntersecting &&
                    hasMore &&
                    !isLoading &&
                    !error &&
                    attemptsRef.current < MAX_FETCH_ATTEMPTS
                ) {
                    fetchActivities(currentPage + 1, true);
                }
            },
            { threshold: 0.1 }
        );

        observerRef.current = observer;

        if (observerTarget.current) observer.observe(observerTarget.current);

        return () => observer.disconnect();
    }, [currentPage, hasMore, isLoading, error, fetchActivities]);

    // =====================
    // UI actions
    // =====================
    const handleBack = () => navigate('/campaign');

    const handleViewActivity = (activityId: string) =>
        navigate(`/campaign/${campaignId}/activity/${activityId}`);

    const handleEditCampaign = () => {
        if (!campaignId) return;
        navigate(`/campaign/${campaignId}/edit`);
    };

    const canManageThisCampaign = Boolean(
        userRole === 'admin' ||
        (userRole === 'local_government' &&
            campaignData?.creatorId &&
            user?.id &&
            String(campaignData.creatorId) === String(user.id))
    );

    const handleCampaignStatusChange = async (targetStatus: CampaignStatus) => {
        if (!campaignData) return;

        try {
            setCampaignStatusUpdating(true);
            setCampaignStatusError(null);
            const updated = await transitionCampaignStatus(
                campaignData.id,
                targetStatus
            );
            setCampaignData((prev) =>
                prev && updated.status
                    ? { ...prev, status: updated.status }
                    : prev
            );
        } catch (e) {
            setCampaignStatusError(
                getApiErrorMessage(e, 'Failed to update campaign status.')
            );
        } finally {
            setCampaignStatusUpdating(false);
        }
    };

    const handleCreateActivity = () => {
        if (!canManageThisCampaign) {
            setError('Only local government users can create activities.');
            return;
        }

        navigate(`/campaign/${campaignId}/activity/create`);
    };

    const handleRetry = () => {
        authBlockedRef.current = false;
        attemptsRef.current = 0;

        setFetchAttempts(0);
        setError(null);
        setHasMore(true);

        fetchActivities(1, false);
    };

    const toggleCategory = (cat: ActivityCategory) => {
        setSelectedCategories((prev) =>
            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
        );
    };

    // =====================
    // Fetch attachments
    // =====================
    const fetchAttachments = useCallback(async () => {
        if (!campaignId) return;

        try {
            setAttachmentsLoading(true);
            setAttachmentsError(null);

            const data = await listCampaignAttachments(campaignId);
            setAttachments(data);
            // Update the count in campaignData
            setCampaignData((prev) =>
                prev ? { ...prev, attachmentsCount: data.length } : prev
            );
        } catch (e) {
            console.error('Failed to load attachments:', e);
            setAttachmentsError('Failed to load attachments.');
        } finally {
            setAttachmentsLoading(false);
        }
    }, [campaignId]);

    // Fetch attachments when tab changes to files
    useEffect(() => {
        if (activeTab !== 'files') return;
        fetchAttachments();
    }, [activeTab, campaignId, fetchAttachments]);

    // =====================
    // Upload attachment
    // =====================
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !campaignId) return;
        if (!canManageThisCampaign) {
            setUploadError(
                'Only local government users can upload campaign files.'
            );
            return;
        }

        setUploadingFiles(true);
        setUploadError(null);

        try {
            for (const file of Array.from(files)) {
                const validationError = validateCampaignAttachmentFile(file);
                if (validationError) {
                    setUploadError(validationError);
                    continue;
                }

                await uploadAttachment({
                    file,
                    owner_type: 'campaign',
                    owner_id: campaignId,
                });
            }

            // Refresh attachments list
            await fetchAttachments();
        } catch (err: unknown) {
            console.error('Upload failed:', err);
            setUploadError(
                getUploadErrorMessage(err, 'Failed to upload file.')
            );
        } finally {
            setUploadingFiles(false);
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    // =====================
    // Delete attachment
    // =====================
    const handleDeleteAttachment = async (attachmentId: string) => {
        if (!canManageThisCampaign) {
            setAttachmentsError(
                'Only local government users can delete campaign files.'
            );
            return;
        }

        if (
            !window.confirm('Are you sure you want to delete this attachment?')
        ) {
            return;
        }

        try {
            await deleteAttachment(attachmentId);
            setAttachments((prev) => {
                const newAttachments = prev.filter(
                    (a) => a.id !== attachmentId
                );
                // Update the count in campaignData
                setCampaignData((prevCampaign) =>
                    prevCampaign
                        ? {
                              ...prevCampaign,
                              attachmentsCount: newAttachments.length,
                          }
                        : prevCampaign
                );
                return newAttachments;
            });
        } catch (err: unknown) {
            console.error('Delete failed:', err);
            const axiosError = err as {
                response?: { data?: { detail?: string; message?: string } };
            };
            setAttachmentsError(
                axiosError?.response?.data?.detail ||
                    axiosError?.response?.data?.message ||
                    'Failed to delete attachment.'
            );
        }
    };

    // =====================
    // Get file icon component
    // =====================
    const getFileIcon = (attachment: Attachment) => {
        const fileType = getAttachmentFileType(attachment);
        const iconType = getFileIconType(fileType);
        switch (iconType) {
            case 'image':
                return <ImageIcon />;
            case 'pdf':
                return <PictureAsPdfIcon />;
            case 'doc':
                return <DescriptionIcon />;
            case 'excel':
                return <TableChartIcon />;
            default:
                return <InsertDriveFileIcon />;
        }
    };

    const totalParticipants =
        activities.reduce((sum, a) => sum + a.currentParticipants, 0) || 0;

    if (campaignLoading) {
        return (
            <div
                style={{
                    padding: '32px',
                    textAlign: 'center',
                    color: '#909090',
                }}
            >
                <p>Loading campaign details...</p>
            </div>
        );
    }

    if (campaignError || !campaignData) {
        return (
            <div
                style={{
                    padding: '32px',
                    textAlign: 'center',
                    color: '#909090',
                }}
            >
                <p>{campaignError ?? 'Campaign not found.'}</p>
                <button
                    onClick={handleBack}
                    style={{
                        marginTop: '16px',
                        padding: '8px 16px',
                        cursor: 'pointer',
                    }}
                >
                    Back to Campaigns
                </button>
            </div>
        );
    }

    return (
        <div className={styles.activityContainer}>
            <div className={styles.activityMain}>
                {/* Header */}
                <div className={styles.activityHeader}>
                    <div className={styles.headerTop}>
                        <button
                            className={styles.backBtn}
                            onClick={handleBack}
                            type="button"
                        >
                            ← Back
                        </button>
                        <div>
                            <h1 className={styles.headerTitle}>
                                {campaignData.title}
                            </h1>
                            <div className={styles.campaignInfoMeta}>
                                <span>{campaignData.location}</span>
                                <span>•</span>
                                <span>{campaignData.timeRange}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Campaign Info */}
                <div className={styles.campaignInfoSection}>
                    <div className={styles.campaignInfoHeader}>
                        <div className={styles.campaignInfoTitleSection}>
                            <h2 className={styles.sectionTitle}>
                                Campaign Details
                            </h2>
                            {canManageThisCampaign && (
                                <button
                                    type="button"
                                    className={styles.editCampaignBtn}
                                    onClick={handleEditCampaign}
                                >
                                    Edit Campaign
                                </button>
                            )}
                        </div>

                        {/* Tags: Category FIRST then Location */}
                        <div className={styles.campaignInfoTags}>
                            {campaignData.tags.map((tag, idx) => (
                                <div
                                    key={idx}
                                    className={`${styles.filterTag} ${styles[tag.className]}`}
                                >
                                    {tag.name}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={styles.campaignDescriptionSection}>
                        <p className={styles.campaignDescriptionText}>
                            {campaignData.description}
                        </p>
                    </div>

                    <div className={styles.campaignStats}>
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>Status</span>
                            <span
                                className={`${styles.statusBadge} ${styles[`status_${campaignData.status}`]}`}
                            >
                                {getCampaignStatusDisplay(campaignData.status)}
                            </span>
                            {canManageThisCampaign &&
                                CAMPAIGN_STATUS_TRANSITIONS[campaignData.status]
                                    .length > 0 && (
                                    <div className={styles.statusActions}>
                                        {CAMPAIGN_STATUS_TRANSITIONS[
                                            campaignData.status
                                        ].map((status) => (
                                            <button
                                                key={status}
                                                type="button"
                                                className={`${styles.statusActionBtn} ${styles[`statusAction_${status}`] ?? ''}`}
                                                disabled={
                                                    campaignStatusUpdating
                                                }
                                                onClick={() =>
                                                    handleCampaignStatusChange(
                                                        status
                                                    )
                                                }
                                            >
                                                {campaignStatusUpdating
                                                    ? 'Updating...'
                                                    : `Mark ${getCampaignStatusDisplay(status)}`}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            {campaignStatusError && (
                                <div className={styles.statusError}>
                                    {campaignStatusError}
                                </div>
                            )}
                        </div>

                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>Category</span>
                            <span className={styles.statValue}>
                                {getCampaignCategoryDisplay(
                                    campaignData.category
                                )}
                            </span>
                        </div>

                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>Location</span>
                            <span className={styles.statValue}>
                                {campaignData.location}
                            </span>
                        </div>

                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>Activities</span>
                            <span className={styles.statValue}>
                                {activitiesCount}
                            </span>
                        </div>

                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>
                                Participants
                            </span>
                            <span className={styles.statValue}>
                                {totalParticipants}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Tabs Navigation */}
                <div className={styles.tabsNavigation}>
                    <button
                        className={`${styles.tabBtn} ${activeTab === 'activities' ? styles.active : ''}`}
                        onClick={() => setActiveTab('activities')}
                    >
                        Activities ({activitiesCount})
                    </button>
                    <button
                        className={`${styles.tabBtn} ${activeTab === 'files' ? styles.active : ''}`}
                        onClick={() => setActiveTab('files')}
                    >
                        Files ({campaignData.attachmentsCount})
                    </button>
                </div>

                {/* Activities Tab */}
                {activeTab === 'activities' && (
                    <div>
                        <div className={styles.activitiesSectionHeader}>
                            <div>
                                <h2 className={styles.sectionTitle}>
                                    Activities
                                </h2>
                                <p
                                    className={styles.campaignDescriptionText}
                                    style={{ marginTop: '4px' }}
                                >
                                    {activities.length} loaded •{' '}
                                    {activitiesCount} total •{' '}
                                    {totalParticipants} participants
                                </p>
                            </div>

                            {canManageThisCampaign && (
                                <button
                                    className={styles.downloadBtn}
                                    onClick={handleCreateActivity}
                                    style={{ marginLeft: 'auto' }}
                                    type="button"
                                >
                                    <FiPlus size={16} />
                                    Create Activity
                                </button>
                            )}
                        </div>

                        {/* Search + Filters (Dashboard layout) */}
                        <div className={styles.controlsContainer}>
                            {/* Search Bar */}
                            <div className={styles.searchBar}>
                                <FiSearch className={styles.searchIcon} />
                                <input
                                    type="text"
                                    placeholder="Search Activity by keyword"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                />
                                <button
                                    className={styles.searchBtn}
                                    type="button"
                                >
                                    <FiSearch size={16} />
                                    Search
                                </button>
                            </div>

                            {/* Filters Row */}
                            <div className={styles.filtersRow}>
                                {/* Status Filter */}
                                <div className={styles.filterGroup}>
                                    <FilterAltOutlinedIcon
                                        className={styles.filterIconMui}
                                    />
                                    <label className={styles.filterLabel}>
                                        Status
                                    </label>
                                    <CustomSelect
                                        value={statusFilter}
                                        onChange={(value) =>
                                            setStatusFilter(
                                                value as 'All' | ActivityStatus
                                            )
                                        }
                                        options={[
                                            { value: 'All', label: 'All' },
                                            {
                                                value: 'planned',
                                                label: 'Planned',
                                            },
                                            { value: 'open', label: 'Open' },
                                            {
                                                value: 'in_progress',
                                                label: 'In Progress',
                                            },
                                            {
                                                value: 'completed',
                                                label: 'Completed',
                                            },
                                            {
                                                value: 'cancelled',
                                                label: 'Cancelled',
                                            },
                                        ]}
                                        ariaLabel="Filter by status"
                                    />
                                </div>

                                {/* Time Range */}
                                <div className={styles.filterGroup}>
                                    <label className={styles.filterLabel}>
                                        Time Range
                                    </label>

                                    <div className={styles.dateInputGroup}>
                                        <DateTimeField
                                            type="date"
                                            className={styles.filterInputDate}
                                            value={
                                                fromFilter
                                                    ? fromFilter.format(
                                                          'YYYY-MM-DD'
                                                      )
                                                    : ''
                                            }
                                            onChange={(e) =>
                                                setFromFilter(
                                                    e.target.value
                                                        ? dayjs(e.target.value)
                                                        : undefined
                                                )
                                            }
                                            aria-label="Filter from date"
                                        />
                                    </div>

                                    <div className={styles.dateInputGroup}>
                                        <span>-</span>
                                        <DateTimeField
                                            type="date"
                                            className={styles.filterInputDate}
                                            value={
                                                toFilter
                                                    ? toFilter.format(
                                                          'YYYY-MM-DD'
                                                      )
                                                    : ''
                                            }
                                            onChange={(e) =>
                                                setToFilter(
                                                    e.target.value
                                                        ? dayjs(e.target.value)
                                                        : undefined
                                                )
                                            }
                                            aria-label="Filter to date"
                                        />
                                    </div>
                                </div>

                                {/* Category Filter */}
                                <div className={styles.filterGroup}>
                                    <CategoryOutlinedIcon
                                        className={styles.filterIconMui}
                                    />
                                    <label className={styles.filterLabel}>
                                        Category
                                    </label>

                                    <button
                                        type="button"
                                        className={`${styles.filterTag} ${styles.orange} ${
                                            selectedCategories.includes(
                                                'community_support'
                                            )
                                                ? styles.active
                                                : ''
                                        }`}
                                        onClick={() =>
                                            toggleCategory('community_support')
                                        }
                                    >
                                        Community Support
                                    </button>

                                    <button
                                        type="button"
                                        className={`${styles.filterTag} ${styles.pink} ${
                                            selectedCategories.includes(
                                                'charity'
                                            )
                                                ? styles.active
                                                : ''
                                        }`}
                                        onClick={() =>
                                            toggleCategory('charity')
                                        }
                                    >
                                        Charity
                                    </button>

                                    <button
                                        type="button"
                                        className={`${styles.filterTag} ${styles.green} ${
                                            selectedCategories.includes(
                                                'environment'
                                            )
                                                ? styles.active
                                                : ''
                                        }`}
                                        onClick={() =>
                                            toggleCategory('environment')
                                        }
                                    >
                                        Environment
                                    </button>

                                    <button
                                        type="button"
                                        className={`${styles.filterTag} ${styles.lightBlue} ${
                                            selectedCategories.includes(
                                                'education'
                                            )
                                                ? styles.active
                                                : ''
                                        }`}
                                        onClick={() =>
                                            toggleCategory('education')
                                        }
                                    >
                                        Education
                                    </button>

                                    <button
                                        type="button"
                                        className={`${styles.filterTag} ${styles.purple} ${
                                            selectedCategories.includes(
                                                'healthcare'
                                            )
                                                ? styles.active
                                                : ''
                                        }`}
                                        onClick={() =>
                                            toggleCategory('healthcare')
                                        }
                                    >
                                        Healthcare
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Sort section (like Dashboard) */}
                        <div className={styles.sortSection}>
                            <span className={styles.sortLabel}>Sort by</span>

                            <button
                                className={`${styles.filterTag} ${sortBy === 'newest' ? styles.active : ''}`}
                                onClick={() => {
                                    setMyActivities(false);
                                    setSortBy('newest');
                                }}
                                type="button"
                            >
                                Newest
                            </button>

                            <button
                                className={`${styles.filterTag} ${sortBy === 'hottest' ? styles.active : ''}`}
                                onClick={() => {
                                    setMyActivities(false);
                                    setSortBy('hottest');
                                }}
                                type="button"
                            >
                                Hottest
                            </button>

                            <button
                                className={`${styles.filterTag} ${sortBy === 'your' ? styles.active : ''}`}
                                onClick={() => {
                                    setMyActivities(true);
                                    setSortBy('your');
                                }}
                                type="button"
                            >
                                Your Activities
                            </button>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className={styles.campaignInfoSection}>
                                <p className={styles.campaignDescriptionText}>
                                    {error}
                                </p>
                                <button
                                    className={styles.downloadBtn}
                                    onClick={handleRetry}
                                    type="button"
                                >
                                    Try Again
                                </button>
                            </div>
                        )}

                        {/* Activities list */}
                        <div className={styles.activitiesList}>
                            {activities.map((a) => (
                                <div key={a.id} className={styles.activityCard}>
                                    <div className={styles.activityCardHeader}>
                                        <div
                                            className={
                                                styles.activityTitleSection
                                            }
                                        >
                                            <h3
                                                className={styles.activityTitle}
                                            >
                                                {a.title}
                                            </h3>

                                            <div
                                                className={styles.activityMeta}
                                            >
                                                {/*<div className={styles.creatorAvatar}>{a.createdBy.avatar}</div>
                      <span>Created by: {a.createdBy.name}</span>
                      <span>•</span>*/}
                                                <span
                                                    className={
                                                        styles.detailValue
                                                    }
                                                >
                                                    {a.currentParticipants}/
                                                    {a.maxParticipants}{' '}
                                                    Participants
                                                </span>
                                            </div>
                                        </div>

                                        {/* Tags: Category + Status (Status replaces old Location tag) */}
                                        <div className={styles.activityTags}>
                                            <span
                                                className={`${styles.filterTag} ${styles[getActivityCategoryClassName(a.category)]}`}
                                            >
                                                {getActivityCategoryDisplay(
                                                    a.category
                                                )}
                                            </span>

                                            <span
                                                className={`${styles.statusBadge} ${styles[`status_${a.status}`]}`}
                                            >
                                                {getActivityStatusDisplay(
                                                    a.status
                                                )}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={styles.activityDetails}>
                                        <div className={styles.detailItem}>
                                            <span
                                                className={`${styles.detailValue} ${styles.dateValue}`}
                                            >
                                                {a.timeRange}
                                            </span>
                                        </div>
                                    </div>

                                    <p className={styles.activityDescription}>
                                        {a.description}
                                    </p>

                                    <div className={styles.activityActions}>
                                        <button
                                            className={styles.viewActivityBtn}
                                            onClick={() =>
                                                handleViewActivity(a.id)
                                            }
                                            type="button"
                                        >
                                            View Details
                                        </button>
                                    </div>
                                </div>
                            ))}

                            {/* Sentinel */}
                            <div
                                ref={observerTarget}
                                style={{ height: 20, marginTop: 20 }}
                            />

                            {/* Loading */}
                            {isLoading && !error && (
                                <div
                                    style={{
                                        padding: 16,
                                        textAlign: 'center',
                                        color: '#909090',
                                    }}
                                >
                                    <p>Loading more activities...</p>
                                </div>
                            )}

                            {/* Empty */}
                            {!isLoading &&
                                !error &&
                                activities.length === 0 && (
                                    <div
                                        style={{
                                            padding: 32,
                                            textAlign: 'center',
                                            color: '#909090',
                                        }}
                                    >
                                        <p>No activities found.</p>
                                    </div>
                                )}
                        </div>
                    </div>
                )}

                {/* Files Tab */}
                {activeTab === 'files' && (
                    <div className={styles.attachmentsContent}>
                        <div className={styles.attachmentsHeader}>
                            <h3 className={styles.sectionTitle}>
                                Campaign Files ({attachments.length})
                            </h3>
                            {canManageThisCampaign && (
                                <div className={styles.uploadSection}>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileUpload}
                                        multiple
                                        accept={CAMPAIGN_ATTACHMENT_ACCEPT}
                                        style={{ display: 'none' }}
                                        id="campaign-attachment-upload"
                                    />
                                    <label
                                        htmlFor="campaign-attachment-upload"
                                        className={styles.uploadBtn}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            padding: '8px 16px',
                                            background: '#1890ff',
                                            color: '#fff',
                                            borderRadius: '8px',
                                            cursor: uploadingFiles
                                                ? 'not-allowed'
                                                : 'pointer',
                                            opacity: uploadingFiles ? 0.7 : 1,
                                            fontSize: '14px',
                                            fontWeight: 500,
                                        }}
                                    >
                                        <UploadFileIcon sx={{ fontSize: 18 }} />
                                        {uploadingFiles
                                            ? 'Uploading...'
                                            : 'Upload Files'}
                                    </label>
                                </div>
                            )}
                        </div>

                        {uploadError && (
                            <div
                                style={{
                                    color: '#e74c3c',
                                    marginBottom: '12px',
                                }}
                            >
                                {uploadError}
                            </div>
                        )}

                        {attachmentsLoading && (
                            <div style={{ color: '#909090' }}>
                                Loading files...
                            </div>
                        )}

                        {attachmentsError && (
                            <div style={{ color: '#e74c3c' }}>
                                {attachmentsError}
                            </div>
                        )}

                        <div className={styles.attachmentsList}>
                            {attachments.length === 0 && !attachmentsLoading ? (
                                <div
                                    className={styles.attachmentCard}
                                    style={{ opacity: 0.6 }}
                                >
                                    <div className={styles.attachmentIcon}>
                                        <AttachFileIcon />
                                    </div>
                                    <div className={styles.attachmentInfo}>
                                        <div className={styles.attachmentName}>
                                            No files yet
                                        </div>
                                        <div className={styles.attachmentMeta}>
                                            Upload files to get started
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                attachments.map((attachment) => (
                                    <div
                                        key={attachment.id}
                                        className={styles.attachmentCard}
                                    >
                                        <div className={styles.attachmentIcon}>
                                            {getFileIcon(attachment)}
                                        </div>
                                        <div className={styles.attachmentInfo}>
                                            <div
                                                className={
                                                    styles.attachmentName
                                                }
                                            >
                                                {attachment.file_name}
                                            </div>
                                            <div
                                                className={
                                                    styles.attachmentMeta
                                                }
                                            >
                                                {formatFileSize(
                                                    attachment.file_size
                                                )}
                                                <span
                                                    className={styles.divider}
                                                >
                                                    •
                                                </span>
                                                {dayjs(
                                                    attachment.created_at
                                                ).format('DD/MM/YYYY')}
                                                {attachment.uploaded_by_name && (
                                                    <>
                                                        <span
                                                            className={
                                                                styles.divider
                                                            }
                                                        >
                                                            •
                                                        </span>
                                                        {
                                                            attachment.uploaded_by_name
                                                        }
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                            }}
                                        >
                                            <a
                                                href={attachment.file}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={styles.downloadBtn}
                                                download
                                            >
                                                <DownloadIcon
                                                    sx={{ fontSize: 20 }}
                                                />
                                                Download
                                            </a>
                                            {canManageThisCampaign && (
                                                <button
                                                    className={
                                                        styles.deleteAttachmentBtn
                                                    }
                                                    onClick={() =>
                                                        handleDeleteAttachment(
                                                            attachment.id
                                                        )
                                                    }
                                                    title="Delete file"
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent:
                                                            'center',
                                                        width: '36px',
                                                        height: '36px',
                                                        border: '1px solid #e8e8e8',
                                                        borderRadius: '8px',
                                                        background: '#fff',
                                                        cursor: 'pointer',
                                                        color: '#909090',
                                                    }}
                                                >
                                                    <DeleteIcon
                                                        sx={{ fontSize: 18 }}
                                                    />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Activity;
