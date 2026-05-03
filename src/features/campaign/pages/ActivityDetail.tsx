import dayjs from 'dayjs';
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import UserAvatar from '../../../components/UserAvatar';
import { getProvinceName } from '../../../config/vietnam-province';
import { useUser } from '../../../context/UserContext';
import { canJoinActivities, getUserRole } from '../../../lib/rbac';
import apiClient from '../../../services/apiClient';
import {
    CAMPAIGN_ATTACHMENT_ACCEPT,
    deleteAttachment,
    formatFileSize,
    getAttachmentFileType,
    getFileIconType,
    getUploadErrorMessage,
    listActivityAttachments,
    uploadAttachment,
    validateCampaignAttachmentFile,
    type Attachment,
} from '../../../services/attachmentService';
import {
    ACTIVITY_STATUS_TRANSITIONS,
    transitionActivityStatus,
    type ActivityStatus,
} from '../../../services/campaignService';
import {
    getUserDisplayInfo,
    getUsersDisplayInfo,
    type UserDisplayInfo,
} from '../../../services/userService';
import { getUserAvatarInitial } from '../../../utils/userAvatar';
import styles from './ActivityDetail.module.css';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import DownloadIcon from '@mui/icons-material/Download';
import EventIcon from '@mui/icons-material/Event';
import GroupIcon from '@mui/icons-material/Group';
import ImageIcon from '@mui/icons-material/Image';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PersonIcon from '@mui/icons-material/Person';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import TableChartIcon from '@mui/icons-material/TableChart';
import UploadFileIcon from '@mui/icons-material/UploadFile';

// =====================
// Backend types (align Activity.tsx)
// =====================
type ActivityCategory =
    | 'community_support'
    | 'charity'
    | 'environment'
    | 'education'
    | 'healthcare';

interface BackendActivity {
    id: string;
    campaign: string;
    title: string;
    description: string;
    max_participants: number;
    category: ActivityCategory;
    status: ActivityStatus;
    start_at: string;
    end_at: string;
    creator_name: string;
    creator_id?: string; // User ID of the creator
    participants_count?: number;
    current_participants?: number;
    attachments_count?: number;
    created_at: string;
    updated_at: string;
}

interface BackendCampaign {
    id: string;
    title: string;
    region_id: number;
    categories: 'community' | 'charity' | 'environment';
    status:
        | 'draft'
        | 'published'
        | 'in_progress'
        | 'completed'
        | 'cancelled'
        | 'archived';
    creator_gov_id?: string;
    creator_id?: string;
    created_by?: {
        id: string;
        name: string;
    };
}

type ParticipantStatus =
    | 'active'
    | 'inactive'
    | 'completed'
    | 'pending'
    | 'cancelled'
    | string;

interface BackendParticipant {
    id: string;
    user_id: string;
    user_name: string;
    user_email: string;
    status: ParticipantStatus;
    description: string;
    joined_at: string;
    left_at: string | null;
}

interface JoinStatusResponse {
    is_joined: boolean;
    participant_id?: string | null;
    status?: ParticipantStatus | null;
    can_cancel?: boolean;
    cancel_reason?: string | null;
}

interface CancelParticipationContact {
    name?: string;
    email?: string;
}

interface CancelParticipationResponse {
    status?: ParticipantStatus;
    left_at?: string;
    detail?: string;
    contact?: CancelParticipationContact;
}

interface ParticipantWithAvatar {
    id: string;
    name: string;
    email: string;
    joinDate: string;
    status: string;
    avatarInitial: string;
    avatarUrl: string | null;
    userId: string;
}

// =====================
// Helpers (same concept as Activity.tsx)
// =====================
const formatDateToDisplay = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    return dayjs(dateStr).format('DD/MM/YYYY');
};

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

const ActivityDetail: React.FC = () => {
    const navigate = useNavigate();
    const { campaignId, id } = useParams<{ campaignId: string; id: string }>();
    const activityId = id;
    const { user } = useUser();
    const userRole = getUserRole(user);
    const canJoinThisActivity = canJoinActivities(userRole);

    const [activeTab, setActiveTab] = useState<
        'overview' | 'participants' | 'attachments'
    >('overview');

    const [campaign, setCampaign] = useState<BackendCampaign | null>(null);
    const [activity, setActivity] = useState<BackendActivity | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [participants, setParticipants] = useState<BackendParticipant[]>([]);
    const [participantsLoading, setParticipantsLoading] = useState(false);
    const [participantsError, setParticipantsError] = useState<string | null>(
        null
    );

    // Join functionality
    const [joinLoading, setJoinLoading] = useState(false);
    const [joinError, setJoinError] = useState<string | null>(null);
    const [joined, setJoined] = useState(false);
    const [joinStatus, setJoinStatus] = useState<JoinStatusResponse | null>(
        null
    );
    const [cancelLoading, setCancelLoading] = useState(false);
    const [cancelMessage, setCancelMessage] = useState<string | null>(null);

    // Attachments
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [attachmentsLoading, setAttachmentsLoading] = useState(false);
    const [attachmentsError, setAttachmentsError] = useState<string | null>(
        null
    );
    const [uploadingFiles, setUploadingFiles] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Status updates
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [statusError, setStatusError] = useState<string | null>(null);

    // User avatar data
    const [creatorInfo, setCreatorInfo] = useState<UserDisplayInfo | null>(
        null
    );
    const [participantAvatars, setParticipantAvatars] = useState<
        Map<string, UserDisplayInfo>
    >(new Map());

    // ==============
    // Fetch activity + campaign
    // ==============
    const fetchDetail = useCallback(async () => {
        if (!campaignId || !activityId) return;

        try {
            setLoading(true);
            setError(null);

            const [aRes, cRes] = await Promise.all([
                apiClient.get<BackendActivity>(
                    `/campaign/${campaignId}/activity/${activityId}/`
                ),
                apiClient.get<BackendCampaign>(`/campaign/${campaignId}/`),
            ]);

            setActivity(aRes.data);
            setCampaign(cRes.data);
        } catch (e) {
            console.error(e);
            setError('Failed to load activity details.');
        } finally {
            setLoading(false);
        }
    }, [campaignId, activityId]);

    const fetchParticipants = useCallback(async () => {
        if (!campaignId || !activityId) return;

        try {
            setParticipantsLoading(true);
            setParticipantsError(null);

            const res = await apiClient.get<BackendParticipant[]>(
                `/campaign/${campaignId}/activity/${activityId}/participants/`
            );
            setParticipants(res.data);

            // Fetch avatar info for all participants
            const userIds = res.data.map((p) => p.user_id).filter(Boolean);
            if (userIds.length > 0) {
                const avatarMap = await getUsersDisplayInfo(userIds);
                setParticipantAvatars(avatarMap);
            }
        } catch (e) {
            console.error(e);
            setParticipantsError('Failed to load participants.');
        } finally {
            setParticipantsLoading(false);
        }
    }, [campaignId, activityId]);

    const checkIfUserJoined = useCallback(async () => {
        if (!campaignId || !activityId) return;

        try {
            const res = await apiClient.get<JoinStatusResponse>(
                `/campaign/${campaignId}/activity/${activityId}/check-joined/`
            );
            setJoinStatus(res.data);
            setJoined(res.data.is_joined);
        } catch (e) {
            console.error('Failed to check join status:', e);
            setJoinStatus(null);
            setJoined(false);
        }
    }, [campaignId, activityId]);

    // Fetch creator info when activity is loaded
    useEffect(() => {
        if (!activity) return;

        const fetchCreatorInfo = async () => {
            if (activity.creator_id) {
                const info = await getUserDisplayInfo(activity.creator_id);
                setCreatorInfo(info);
            } else if (activity.creator_name) {
                setCreatorInfo({
                    id: '',
                    name: activity.creator_name,
                    email: '',
                    avatarUrl: null,
                    avatarInitial: activity.creator_name
                        .charAt(0)
                        .toUpperCase(),
                });
            }
        };

        fetchCreatorInfo();
    }, [activity]);

    // ==============
    // Fetch attachments
    // ==============
    const fetchAttachments = useCallback(async () => {
        if (!campaignId || !activityId) return;

        try {
            setAttachmentsLoading(true);
            setAttachmentsError(null);

            const data = await listActivityAttachments(campaignId, activityId);
            setAttachments(data);
            // Update the activity's attachments_count
            setActivity((prev) =>
                prev ? { ...prev, attachments_count: data.length } : prev
            );
        } catch (e) {
            console.error('Failed to load attachments:', e);
            setAttachmentsError('Failed to load attachments.');
        } finally {
            setAttachmentsLoading(false);
        }
    }, [campaignId, activityId]);

    // ==============
    // Upload attachment
    // ==============
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0 || !activityId) return;
        if (!canManageThisCampaign) {
            setUploadError(
                'Only local government users can upload attachments.'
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
                    owner_type: 'activity',
                    owner_id: activityId,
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

    // ==============
    // Delete attachment
    // ==============
    const handleDeleteAttachment = async (attachmentId: string) => {
        if (!canManageThisCampaign) {
            setAttachmentsError(
                'Only local government users can delete attachments.'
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
                // Update the activity's attachments_count
                setActivity((prevActivity) =>
                    prevActivity
                        ? {
                              ...prevActivity,
                              attachments_count: newAttachments.length,
                          }
                        : prevActivity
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

    // ==============
    // Get file icon component
    // ==============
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

    useEffect(() => {
        fetchDetail();
        checkIfUserJoined();
    }, [campaignId, activityId, fetchDetail, checkIfUserJoined]);

    // ==============
    // Fetch participants when tab changes
    // ==============
    useEffect(() => {
        if (activeTab !== 'participants') return;
        fetchParticipants();
    }, [activeTab, campaignId, activityId, fetchParticipants]);

    // ==============
    // Fetch attachments when tab changes
    // ==============
    useEffect(() => {
        if (activeTab !== 'attachments') return;
        fetchAttachments();
    }, [activeTab, campaignId, activityId, fetchAttachments]);

    const campaignCreatorId =
        campaign?.created_by?.id ||
        campaign?.creator_id ||
        campaign?.creator_gov_id;
    const canManageThisCampaign = Boolean(
        userRole === 'admin' ||
        (userRole === 'local_government' &&
            campaignCreatorId &&
            user?.id &&
            String(campaignCreatorId) === String(user.id))
    );
    const canJoinNow = Boolean(
        canJoinThisActivity &&
        campaign &&
        ['published', 'in_progress'].includes(campaign.status) &&
        activity?.status === 'open'
    );
    const joinDisabledReason = !canJoinThisActivity
        ? 'Your role is not allowed to join this activity.'
        : campaign && !['published', 'in_progress'].includes(campaign.status)
          ? 'Campaign is not open for participation.'
          : activity && activity.status !== 'open'
            ? 'Activity is not open for participation.'
            : null;

    const ui = useMemo(() => {
        if (!activity || !campaign) return null;

        const locationName = getProvinceName(String(campaign.region_id));

        const creatorName =
            creatorInfo?.name || activity.creator_name || 'Unknown';
        const creatorAvatar =
            creatorInfo?.avatarInitial || getUserAvatarInitial(creatorName);
        const creatorAvatarUrl = creatorInfo?.avatarUrl || null;

        const currentParticipants =
            activity.current_participants ?? activity.participants_count ?? 0;

        const mappedParticipants: ParticipantWithAvatar[] = participants.map(
            (p) => {
                const avatarInfo = participantAvatars.get(p.user_id);
                const name =
                    avatarInfo?.name ||
                    p.user_name ||
                    `User ${String(p.user_id).slice(0, 6)}`;
                const email = avatarInfo?.email || p.user_email || '—';
                return {
                    id: p.id,
                    userId: p.user_id,
                    name,
                    email,
                    joinDate: formatDateToDisplay(p.joined_at),
                    status: p.status,
                    avatarInitial:
                        avatarInfo?.avatarInitial || getUserAvatarInitial(name),
                    avatarUrl: avatarInfo?.avatarUrl || null,
                };
            }
        );

        return {
            // keep JSX mostly unchanged, but now data is real
            campaignTitle: campaign.title,
            activityTitle: activity.title || 'Untitled Activity',
            activityIdLabel: `Activity ID: ${activity.id}`,
            description: activity.description || '',
            location: locationName,
            categoryDisplay: getActivityCategoryDisplay(activity.category),
            categoryClass: getActivityCategoryClassName(activity.category),
            startDate: formatDateToDisplay(activity.start_at),
            endDate: formatDateToDisplay(activity.end_at),
            maxParticipants: activity.max_participants ?? 0,
            currentParticipants,
            createdBy: {
                name: creatorName,
                avatar: creatorAvatar,
                avatarUrl: creatorAvatarUrl,
            },
            createdDate: formatDateToDisplay(activity.created_at),
            status: activity.status,
            tags: [
                {
                    name: getActivityCategoryDisplay(activity.category),
                    className: getActivityCategoryClassName(activity.category),
                },
                { name: locationName, className: 'lightBlue' },
            ],
            participants: mappedParticipants,
            attachments: attachments,
            attachmentsCount: activity.attachments_count ?? attachments.length,
        };
    }, [
        activity,
        campaign,
        participants,
        attachments,
        creatorInfo,
        participantAvatars,
    ]);

    const getStatusBadgeClass = (status: string) => {
        // Participant statuses
        if (
            status === 'active' ||
            status === 'inactive' ||
            status === 'completed'
        ) {
            return `${styles.statusBadge} ${styles[status] ?? ''}`;
        }

        // Activity statuses
        if (
            status === 'planned' ||
            status === 'open' ||
            status === 'in_progress' ||
            status === 'cancelled' ||
            status === 'completed'
        ) {
            return `${styles.statusBadge} ${styles[status] ?? ''}`;
        }

        return styles.statusBadge;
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
        const data = (error as { response?: { data?: unknown } })?.response
            ?.data;
        return formatApiErrorValue(data) ?? fallback;
    };

    const getStatusLabel = (status: string) => {
        // participant
        if (status === 'active') return 'Active';
        if (status === 'inactive') return 'Inactive';
        if (status === 'completed') return 'Completed';

        // activity
        if (status === 'planned') return 'Planned';
        if (status === 'open') return 'Open';
        if (status === 'in_progress') return 'In Progress';
        if (status === 'cancelled') return 'Cancelled';

        return status;
    };

    const handleActivityStatusChange = async (targetStatus: ActivityStatus) => {
        if (!campaignId || !activityId) return;

        try {
            setStatusUpdating(true);
            setStatusError(null);
            const updated = await transitionActivityStatus(
                campaignId,
                activityId,
                targetStatus
            );
            setActivity((prev) =>
                prev ? { ...prev, status: updated.status } : prev
            );
        } catch (e) {
            setStatusError(
                getApiErrorMessage(e, 'Failed to update activity status.')
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    const handleJoin = async () => {
        if (!campaignId || !activityId) return;
        if (!canJoinNow) {
            setJoinError(
                joinDisabledReason ||
                    'This activity is not open for participation.'
            );
            return;
        }

        try {
            setJoinLoading(true);
            setJoinError(null);

            await apiClient.post(
                `/campaign/${campaignId}/activity/${activityId}/participants/create/`,
                { description: '' }
            );

            // Refresh join status from API
            await checkIfUserJoined();
            // Refresh activity detail to update participant count
            await fetchDetail();
            setCancelMessage(null);
            setActiveTab('participants');
        } catch (e: unknown) {
            const error = e as {
                response?: {
                    status: number;
                };
            };
            const httpStatus = error?.response?.status;
            const serverMsg = getApiErrorMessage(e, 'Failed to join activity.');

            if (httpStatus === 401) {
                setJoinError('Please login to join this activity.');
                return;
            }
            if (
                httpStatus === 400 &&
                String(serverMsg).toLowerCase().includes('already')
            ) {
                // User already joined, refresh status and details
                await checkIfUserJoined();
                await fetchDetail();
                setActiveTab('participants');
                return;
            }

            setJoinError(serverMsg);
        } finally {
            setJoinLoading(false);
        }
    };

    const handleCancelParticipation = async () => {
        if (!campaignId || !activityId) return;

        try {
            setCancelLoading(true);
            setJoinError(null);
            setCancelMessage(null);

            const response = await apiClient.post<CancelParticipationResponse>(
                `/campaign/${campaignId}/activity/${activityId}/participants/me/cancel/`
            );
            setCancelMessage(
                response.data.status === 'cancelled'
                    ? 'Your participation has been cancelled.'
                    : 'Your participation status was updated.'
            );
            await checkIfUserJoined();
            await fetchDetail();
            if (activeTab === 'participants') {
                await fetchParticipants();
            }
        } catch (e: unknown) {
            const error = e as {
                response?: {
                    status?: number;
                    data?: {
                        detail?: string;
                        guidance?: string;
                        contact?: CancelParticipationContact;
                    };
                };
            };
            const contact = error.response?.data?.contact;
            const contactText = contact
                ? ` Contact PIC${contact.name ? ` ${contact.name}` : ''}${contact.email ? ` at ${contact.email}` : ''}.`
                : '';
            const message =
                error.response?.data?.guidance ||
                error.response?.data?.detail ||
                'Failed to cancel participation.';
            setJoinError(
                `${message}${error.response?.status === 409 ? contactText : ''}`
            );
        } finally {
            setCancelLoading(false);
        }
    };

    const handleBack = () => {
        navigate(`/campaign/${campaignId}`);
    };

    if (loading) {
        return (
            <div
                style={{
                    padding: '32px',
                    textAlign: 'center',
                    color: '#909090',
                }}
            >
                <p>Loading activity details...</p>
            </div>
        );
    }

    if (error || !ui) {
        return (
            <div
                style={{
                    padding: '32px',
                    textAlign: 'center',
                    color: '#909090',
                }}
            >
                <p>{error ?? 'Activity not found.'}</p>
                <button
                    onClick={handleBack}
                    style={{
                        marginTop: 16,
                        padding: '8px 16px',
                        cursor: 'pointer',
                    }}
                >
                    Back
                </button>
            </div>
        );
    }

    return (
        <div className={styles.activityDetailContainer}>
            <div className={styles.detailMain}>
                {/* Header */}
                <div className={styles.headerTop}>
                    <button className={styles.backBtn} onClick={handleBack}>
                        <ArrowBackIcon sx={{ fontSize: 20 }} />
                        <span>Back</span>
                    </button>
                    <h1 className={styles.headerTitle}>Activity Details</h1>
                </div>

                {/* Campaign Title Section */}
                <div className={styles.campaignSection}>
                    <div className={styles.campaignHeaderDetail}>
                        <h2 className={styles.campaignTitleDetail}>
                            {ui.campaignTitle}
                        </h2>
                        <div className={styles.campaignMeta}>
                            <span className={getStatusBadgeClass(ui.status)}>
                                {getStatusLabel(ui.status)}
                            </span>

                            {canManageThisCampaign &&
                                activity &&
                                ACTIVITY_STATUS_TRANSITIONS[activity.status]
                                    .length > 0 && (
                                    <div className={styles.statusActions}>
                                        {ACTIVITY_STATUS_TRANSITIONS[
                                            activity.status
                                        ].map((status) => (
                                            <button
                                                key={status}
                                                type="button"
                                                className={`${styles.statusActionBtn} ${styles[`statusAction_${status}`] ?? ''}`}
                                                disabled={statusUpdating}
                                                onClick={() =>
                                                    handleActivityStatusChange(
                                                        status
                                                    )
                                                }
                                            >
                                                {statusUpdating
                                                    ? 'Updating...'
                                                    : `Mark ${getStatusLabel(status)}`}
                                            </button>
                                        ))}
                                    </div>
                                )}

                            {/* Join Button or Tag */}
                            {joined ? (
                                <>
                                    <div
                                        className={`${styles.joinedTag} ${styles.status_open}`}
                                    >
                                        ✓{' '}
                                        {joinStatus?.status === 'cancelled'
                                            ? 'Cancelled'
                                            : 'Joined'}
                                    </div>
                                    {joinStatus?.can_cancel && (
                                        <button
                                            type="button"
                                            className={styles.cancelJoinBtn}
                                            onClick={handleCancelParticipation}
                                            disabled={cancelLoading}
                                        >
                                            {cancelLoading
                                                ? 'Cancelling...'
                                                : 'Cancel participation'}
                                        </button>
                                    )}
                                </>
                            ) : ui.currentParticipants >= ui.maxParticipants ? (
                                <div className={`${styles.fullTag}`}>Full</div>
                            ) : canJoinThisActivity ? (
                                <button
                                    type="button"
                                    className={styles.joinBtn}
                                    onClick={handleJoin}
                                    disabled={joinLoading || !canJoinNow}
                                    title={
                                        joinDisabledReason ||
                                        'Click to join this activity'
                                    }
                                >
                                    {joinLoading ? 'Joining...' : 'Join'}
                                </button>
                            ) : null}
                        </div>
                    </div>

                    {statusError && (
                        <div className={styles.statusError}>{statusError}</div>
                    )}

                    {joinDisabledReason && !joined && canJoinThisActivity && (
                        <div className={styles.joinNotice}>
                            {joinDisabledReason}
                        </div>
                    )}

                    {joinStatus?.cancel_reason && !joinStatus.can_cancel && (
                        <div className={styles.joinNotice}>
                            {joinStatus.cancel_reason}
                        </div>
                    )}

                    {cancelMessage && (
                        <div className={styles.joinNotice}>{cancelMessage}</div>
                    )}

                    {joinError && (
                        <div className={styles.joinError}>{joinError}</div>
                    )}
                </div>

                {/* Activity Title and Basic Info */}
                <div className={styles.activityTitleSection}>
                    <div className={styles.titleWrapper}>
                        <h1 className={styles.activityTitleDetail}>
                            {/*{ui.activityTitle} ({ui.activityIdLabel})*/}
                            {ui.activityTitle}
                        </h1>
                        <div className={styles.activityMetaDetail}>
                            <div className={styles.metaItem}>
                                <UserAvatar
                                    name={ui.createdBy.name}
                                    src={ui.createdBy.avatarUrl}
                                    size={32}
                                    className={styles.creatorAvatarDetail}
                                    initial={ui.createdBy.avatar}
                                />
                                <span>Created by: {ui.createdBy.name}</span>
                                <span className={styles.divider}>•</span>
                                <span>{ui.createdDate}</span>
                            </div>
                        </div>
                    </div>

                    {/* Tags */}
                    <div className={styles.tagsSection}>
                        {ui.tags.map(
                            (
                                tag: { name: string; className: string },
                                idx: number
                            ) => (
                                <div
                                    key={idx}
                                    className={`${styles.filterTag} ${styles[tag.className]}`}
                                >
                                    {tag.name}
                                </div>
                            )
                        )}
                    </div>
                </div>

                {/* Stats Cards */}
                <div className={styles.statsGrid}>
                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <GroupIcon />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statLabel}>
                                Total Participants
                            </span>
                            <span className={styles.statValue}>
                                {ui.currentParticipants}
                            </span>
                        </div>
                        <span className={styles.statMax}>
                            /{ui.maxParticipants}
                        </span>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <LocationOnIcon />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statLabel}>Location</span>
                            <span className={styles.statValue}>
                                {ui.location}
                            </span>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <EventIcon />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statLabel}>Duration</span>
                            <span className={styles.statValue}>
                                {ui.startDate} - {ui.endDate}
                            </span>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <div className={styles.statIcon}>
                            <PersonIcon />
                        </div>
                        <div className={styles.statContent}>
                            <span className={styles.statLabel}>Category</span>
                            <span className={styles.statValue}>
                                {ui.categoryDisplay}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Tabs Navigation */}
                <div className={styles.tabsNavigation}>
                    <button
                        className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.active : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        Overview
                    </button>
                    <button
                        className={`${styles.tabBtn} ${activeTab === 'participants' ? styles.active : ''}`}
                        onClick={() => setActiveTab('participants')}
                    >
                        Participants ({ui.currentParticipants})
                    </button>
                    <button
                        className={`${styles.tabBtn} ${activeTab === 'attachments' ? styles.active : ''}`}
                        onClick={() => setActiveTab('attachments')}
                    >
                        Attachments ({ui.attachmentsCount})
                    </button>
                </div>

                {/* Tab Content */}
                <div className={styles.tabContent}>
                    {/* Overview Tab */}
                    {activeTab === 'overview' && (
                        <div className={styles.overviewContent}>
                            <div className={styles.descriptionSection}>
                                <h3 className={styles.sectionTitle}>
                                    Description
                                </h3>
                                <p className={styles.descriptionText}>
                                    {ui.description}
                                </p>
                            </div>

                            {/*<div className={styles.detailsSection}>
                <h3 className={styles.sectionTitle}>Activity Details</h3>
                <div className={styles.detailsGrid}>
                  <div className={styles.detailItemBox}>
                    <span className={styles.detailLabel}>Start Date</span>
                    <span className={styles.detailValue}>{ui.startDate}</span>
                  </div>
                  <div className={styles.detailItemBox}>
                    <span className={styles.detailLabel}>End Date</span>
                    <span className={styles.detailValue}>{ui.endDate}</span>
                  </div>
                  <div className={styles.detailItemBox}>
                    <span className={styles.detailLabel}>Location</span>
                    <span className={styles.detailValue}>{ui.location}</span>
                  </div>
                  <div className={styles.detailItemBox}>
                    <span className={styles.detailLabel}>Category</span>
                    <span className={styles.detailValue}>{ui.categoryDisplay}</span>
                  </div>
                  <div className={styles.detailItemBox}>
                    <span className={styles.detailLabel}>Max Participants</span>
                    <span className={styles.detailValue}>{ui.maxParticipants}</span>
                  </div>
                  <div className={styles.detailItemBox}>
                    <span className={styles.detailLabel}>Current Participants</span>
                    <span className={styles.detailValue}>{ui.currentParticipants}</span>
                  </div>
                </div>
              </div>*/}
                        </div>
                    )}

                    {/* Participants Tab */}
                    {activeTab === 'participants' && (
                        <div className={styles.participantsContent}>
                            <div className={styles.participantsHeader}>
                                <h3 className={styles.sectionTitle}>
                                    Participants ({ui.currentParticipants}/
                                    {ui.maxParticipants})
                                </h3>
                            </div>

                            {participantsLoading && (
                                <div style={{ color: '#909090' }}>
                                    Loading participants...
                                </div>
                            )}
                            {participantsError && (
                                <div style={{ color: '#e74c3c' }}>
                                    {participantsError}
                                </div>
                            )}

                            <div className={styles.participantsList}>
                                {ui.participants.map(
                                    (participant: ParticipantWithAvatar) => (
                                        <div
                                            key={participant.id}
                                            className={styles.participantCard}
                                        >
                                            <UserAvatar
                                                name={participant.name}
                                                src={participant.avatarUrl}
                                                size={40}
                                                className={
                                                    styles.participantAvatar
                                                }
                                                initial={
                                                    participant.avatarInitial
                                                }
                                            />
                                            <div
                                                className={
                                                    styles.participantInfo
                                                }
                                            >
                                                <div
                                                    className={
                                                        styles.participantName
                                                    }
                                                >
                                                    {participant.name}
                                                </div>
                                                <div
                                                    className={
                                                        styles.participantEmail
                                                    }
                                                >
                                                    {participant.email}
                                                </div>
                                                <div
                                                    className={
                                                        styles.participantMeta
                                                    }
                                                >
                                                    <span>
                                                        Joined:{' '}
                                                        {participant.joinDate}
                                                    </span>
                                                </div>
                                            </div>
                                            <div
                                                className={
                                                    styles.participantStatus
                                                }
                                            >
                                                <span
                                                    className={getStatusBadgeClass(
                                                        participant.status
                                                    )}
                                                >
                                                    {getStatusLabel(
                                                        participant.status
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    )}

                    {/* Attachments Tab */}
                    {activeTab === 'attachments' && (
                        <div className={styles.attachmentsContent}>
                            <div className={styles.attachmentsHeader}>
                                <h3 className={styles.sectionTitle}>
                                    Attachments ({attachments.length})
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
                                            id="attachment-upload"
                                        />
                                        <label
                                            htmlFor="attachment-upload"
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
                                                opacity: uploadingFiles
                                                    ? 0.7
                                                    : 1,
                                                fontSize: '14px',
                                                fontWeight: 500,
                                            }}
                                        >
                                            <UploadFileIcon
                                                sx={{ fontSize: 18 }}
                                            />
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
                                    Loading attachments...
                                </div>
                            )}

                            {attachmentsError && (
                                <div style={{ color: '#e74c3c' }}>
                                    {attachmentsError}
                                </div>
                            )}

                            <div className={styles.attachmentsList}>
                                {attachments.length === 0 &&
                                !attachmentsLoading ? (
                                    <div
                                        className={styles.attachmentCard}
                                        style={{ opacity: 0.6 }}
                                    >
                                        <div className={styles.attachmentIcon}>
                                            <AttachFileIcon />
                                        </div>
                                        <div className={styles.attachmentInfo}>
                                            <div
                                                className={
                                                    styles.attachmentName
                                                }
                                            >
                                                No attachments yet
                                            </div>
                                            <div
                                                className={
                                                    styles.attachmentMeta
                                                }
                                            >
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
                                            <div
                                                className={
                                                    styles.attachmentIcon
                                                }
                                            >
                                                {getFileIcon(attachment)}
                                            </div>
                                            <div
                                                className={
                                                    styles.attachmentInfo
                                                }
                                            >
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
                                                        className={
                                                            styles.divider
                                                        }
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
                                                    className={
                                                        styles.downloadBtn
                                                    }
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
                                                            styles.participantActionBtn
                                                        }
                                                        onClick={() =>
                                                            handleDeleteAttachment(
                                                                attachment.id
                                                            )
                                                        }
                                                        title="Delete attachment"
                                                    >
                                                        <DeleteIcon
                                                            sx={{
                                                                fontSize: 18,
                                                            }}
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
        </div>
    );
};

export default ActivityDetail;
