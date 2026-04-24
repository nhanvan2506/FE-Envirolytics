import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseIcon from '@mui/icons-material/Close';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import SendIcon from '@mui/icons-material/Send';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbUpAltOutlinedIcon from '@mui/icons-material/ThumbUpAltOutlined';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './Feedback.module.css';

import UserAvatar from '../../../components/UserAvatar';
import {
    VIETNAM_PROVINCES,
    getProvinceName,
} from '../../../config/vietnam-province';
import { useUser } from '../../../context/UserContext';
import apiClient from '../../../services/apiClient';
import { uploadAttachments } from '../../../services/attachmentService';
import { getUserDisplayInfo } from '../../../services/userService';
import { getUserAvatarInitial } from '../../../utils/userAvatar';

interface User {
    id?: string;
    name: string;
    avatar?: string;
    avatarUrl?: string | null;
    role?: string;
}

interface Comment {
    id: string;
    user: User;
    text: string;
    timestamp: string;
}

interface ApiErrorResponse {
    response?: {
        status?: number;
        data?: unknown;
    };
}

interface FeedbackApiUser {
    username?: string;
}

interface FeedbackAttachmentApiRecord {
    file_url?: string | null;
}

interface FeedbackCommentApiRecord {
    id?: string;
    author_id?: string;
    author_name_snapshot?: string;
    author?: FeedbackApiUser;
    text?: string;
    content?: string;
    created_at?: string;
}

interface FeedbackApiRecord {
    id?: string;
    title?: string;
    text?: string;
    content?: string;
    subject_type?: string;
    status?: string;
    location_code?: number | string | null;
    author_id?: string;
    author_name_snapshot?: string;
    author?: FeedbackApiUser;
    author_role?: string;
    created_at?: string;
    attachments?: FeedbackAttachmentApiRecord[];
    likes_count?: number;
    is_liked_by_user?: boolean;
    comments_count?: number;
    comments?: FeedbackCommentApiRecord[];
}

interface FeedbackListApiResponse {
    results?: FeedbackApiRecord[];
}

interface CommentListApiResponse {
    results?: FeedbackCommentApiRecord[];
}

interface LikeApiResponse {
    liked: boolean;
    likes_count: number;
}

interface CreatedFeedbackResponse {
    id?: string;
}

interface FeedbackPost {
    id: string;
    title: string;
    content: string;
    category: string;
    status: string;
    location?: string;
    user: User;
    timestamp: string;
    image?: string;
    likes: number;
    liked: boolean;
    commentsCount: number;
    comments: Comment[];
    commentsLoaded?: boolean;
}

const categoryClass = (cat: string) => {
    if (cat === 'Hazard') return styles['cat-Hazard'];
    if (cat === 'UI/System') return styles['cat-System'];
    if (cat === 'Forecast') return styles['cat-Forecast'];
    return styles['cat-System'];
};

const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (diffInSeconds < 60) return 'Just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
};

const getStatusLabel = (status: string) => {
    const normalizedStatus = status.trim().toLowerCase();

    if (normalizedStatus === 'in_progress') {
        return 'In Progress';
    }

    return normalizedStatus
        ? normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1)
        : 'Unknown';
};

const getStatusClassName = (status: string) => {
    const normalizedStatus = status.trim().toLowerCase();

    if (normalizedStatus === 'approved') return styles.statusApproved;
    if (normalizedStatus === 'rejected') return styles.statusRejected;
    if (normalizedStatus === 'canceled') return styles.statusCanceled;
    return styles.statusPending;
};

const getErrorResponse = (error: unknown): ApiErrorResponse['response'] => {
    if (typeof error !== 'object' || error === null || !('response' in error)) {
        return undefined;
    }

    const response = (error as ApiErrorResponse).response;
    return typeof response === 'object' && response !== null
        ? response
        : undefined;
};

const getFeedbackItems = (
    data: FeedbackApiRecord[] | FeedbackListApiResponse
) => {
    return Array.isArray(data) ? data : (data.results ?? []);
};

const getCommentItems = (
    data: FeedbackCommentApiRecord[] | CommentListApiResponse
) => {
    return Array.isArray(data) ? data : (data.results ?? []);
};

const hasFeedbackId = (
    item: FeedbackApiRecord
): item is FeedbackApiRecord & { id: string } => {
    return typeof item.id === 'string' && item.id.trim().length > 0;
};

const buildFallbackCommentId = (
    comment: FeedbackCommentApiRecord,
    postId: string,
    index: number
): string => {
    return comment.id ?? `${postId}-comment-${index}`;
};

const fetchFeedbackAvatars = async (
    feedbacks: FeedbackPost[],
    setPosts: React.Dispatch<React.SetStateAction<FeedbackPost[]>>
) => {
    for (const feedback of feedbacks) {
        if (feedback.user.id) {
            getUserDisplayInfo(feedback.user.id).then((info) => {
                setPosts((prev) =>
                    prev.map((p) =>
                        p.id === feedback.id
                            ? {
                                  ...p,
                                  user: {
                                      ...p.user,
                                      name: info.name || p.user.name,
                                      avatar:
                                          info.avatarInitial || p.user.avatar,
                                      avatarUrl: info.avatarUrl,
                                  },
                              }
                            : p
                    )
                );
            });
        }

        // Fetch avatars for comments as well
        if (feedback.comments && feedback.comments.length > 0) {
            feedback.comments.forEach((comment) => {
                if (comment.user.id) {
                    getUserDisplayInfo(comment.user.id).then((info) => {
                        setPosts((prev) =>
                            prev.map((p) =>
                                p.id === feedback.id
                                    ? {
                                          ...p,
                                          comments: p.comments.map((c) =>
                                              c.id === comment.id
                                                  ? {
                                                        ...c,
                                                        user: {
                                                            ...c.user,
                                                            name:
                                                                info.name ||
                                                                c.user.name,
                                                            avatar:
                                                                info.avatarInitial ||
                                                                c.user.avatar,
                                                            avatarUrl:
                                                                info.avatarUrl,
                                                        },
                                                    }
                                                  : c
                                          ),
                                      }
                                    : p
                            )
                        );
                    });
                }
            });
        }
    }
};

const Feedback: React.FC = () => {
    const { user } = useUser();
    const currentUserName = user
        ? `${user.first_name} ${user.last_name}`.trim() || 'Unknown'
        : 'Unknown User';
    const currentUserId = user?.id;

    const navigate = useNavigate();

    useEffect(() => {
        if (!user) {
            navigate('/login', { replace: true });
        }
    }, [user, navigate]);

    const [posts, setPosts] = useState<FeedbackPost[]>([]);
    const [loading, setLoading] = useState(false);

    const [sortBy, setSortBy] = useState<'newest' | 'hottest' | 'your'>(
        'newest'
    );
    const [newComments, setNewComments] = useState<Record<string, string>>({});

    const categoryValueMap: Record<string, string> = {
        Hazard: 'hazard',
        'UI/System': 'system',
        Forecast: 'forecast',
    };

    const [newPostText, setNewPostText] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('Hazard');
    const [locationCode, setLocationCode] = useState<string>('');

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const defaultLocationCode =
        typeof user?.region_id === 'number' && user.region_id > 0
            ? user.region_id.toString()
            : '';
    const currentUserLocationName = defaultLocationCode
        ? getProvinceName(defaultLocationCode)
        : null;
    const createFormLocationName = locationCode
        ? getProvinceName(locationCode)
        : currentUserLocationName;

    const fetchPosts = useCallback(async () => {
        setLoading(true);
        try {
            let url = '/feedback/';
            const params: Record<string, string> = {};
            if (sortBy === 'hottest') params.sort = 'popular';
            else if (sortBy === 'your') url = '/feedback/me/';
            else params.sort = 'newest';

            const res = await apiClient.get<
                FeedbackApiRecord[] | FeedbackListApiResponse
            >(url, { params });
            const items = getFeedbackItems(res.data);

            const formattedPosts: FeedbackPost[] = items
                .filter(hasFeedbackId)
                .map((item) => ({
                    id: item.id,
                    title: item.title ?? '',
                    content: item.text || item.content || '',
                    category: item.subject_type ?? 'system',
                    status: item.status || 'pending',
                    location: item.location_code
                        ? getProvinceName(item.location_code)
                        : undefined,
                    user: {
                        id: item.author_id,
                        name:
                            item.author_name_snapshot ||
                            item.author?.username ||
                            'Unknown User',
                        avatar: getUserAvatarInitial(
                            item.author_name_snapshot ||
                                item.author?.username ||
                                'Unknown User'
                        ),
                        avatarUrl: null,
                        role: item.author_role,
                    },
                    timestamp: item.created_at
                        ? timeAgo(item.created_at)
                        : 'Recently',
                    image: item.attachments?.[0]?.file_url || undefined,
                    likes: item.likes_count || 0,
                    liked: item.is_liked_by_user || false,
                    commentsCount:
                        item.comments_count ||
                        (item.comments ? item.comments.length : 0),
                    comments: (item.comments || []).map((c, index) => ({
                        id: buildFallbackCommentId(c, item.id, index),
                        user: {
                            id: c.author_id,
                            name:
                                c.author_name_snapshot ||
                                c.author?.username ||
                                'Unknown',
                            avatar: getUserAvatarInitial(
                                c.author_name_snapshot ||
                                    c.author?.username ||
                                    'Unknown'
                            ),
                            avatarUrl: null,
                        },
                        text: c.text || c.content || '',
                        timestamp: c.created_at
                            ? timeAgo(c.created_at)
                            : 'Recently',
                    })) as Comment[],
                    commentsLoaded: true,
                }));

            setPosts(formattedPosts);
            fetchFeedbackAvatars(formattedPosts, setPosts);
        } catch (error) {
            const response = getErrorResponse(error);
            if (response?.status === 401 || response?.status === 403) {
                navigate('/login', { replace: true });
                return;
            }
            console.error('Error fetching feedbacks:', error);
        } finally {
            setLoading(false);
        }
    }, [sortBy, navigate]);

    useEffect(() => {
        fetchPosts();
    }, [fetchPosts]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const removeImage = () => {
        setImageFile(null);
        setImagePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const loadCommentsForPost = async (postId: string) => {
        const post = posts.find((p) => p.id === postId);
        if (post?.commentsLoaded) return;
        try {
            const res = await apiClient.get<
                FeedbackCommentApiRecord[] | CommentListApiResponse
            >(`/feedback/${postId}/comments/`);
            const commentsData = getCommentItems(res.data);

            const formattedComments: Comment[] = commentsData.map(
                (c, index) => ({
                    id: buildFallbackCommentId(c, postId, index),
                    user: {
                        id: c.author_id,
                        name:
                            c.author_name_snapshot ||
                            c.author?.username ||
                            'Unknown',
                        avatar: getUserAvatarInitial(
                            c.author_name_snapshot ||
                                c.author?.username ||
                                'Unknown'
                        ),
                        avatarUrl: null,
                    },
                    text: c.text || c.content || '',
                    timestamp: c.created_at
                        ? timeAgo(c.created_at)
                        : 'Recently',
                })
            ) as Comment[];

            setPosts((prev) =>
                prev.map((p) =>
                    p.id === postId
                        ? {
                              ...p,
                              comments: formattedComments,
                              commentsLoaded: true,
                          }
                        : p
                )
            );

            formattedComments.forEach((comment) => {
                if (comment.user.id) {
                    getUserDisplayInfo(comment.user.id).then((info) => {
                        setPosts((prev) =>
                            prev.map((p) =>
                                p.id === postId
                                    ? {
                                          ...p,
                                          comments: p.comments.map((c) =>
                                              c.id === comment.id
                                                  ? {
                                                        ...c,
                                                        user: {
                                                            ...c.user,
                                                            name: info.name,
                                                            avatar: info.avatarInitial,
                                                            avatarUrl:
                                                                info.avatarUrl,
                                                        },
                                                    }
                                                  : c
                                          ),
                                      }
                                    : p
                            )
                        );
                    });
                }
            });
        } catch (error) {
            console.error('Error fetching comments:', error);
        }
    };

    const toggleLike = async (id: string) => {
        try {
            const res = await apiClient.post<LikeApiResponse>(
                `/feedback/${id}/like/`
            );
            const { liked, likes_count } = res.data;
            setPosts((prev) =>
                prev.map((p) =>
                    p.id === id ? { ...p, liked: liked, likes: likes_count } : p
                )
            );
        } catch (error) {
            console.error('Error toggling like:', error);
        }
    };

    const addCommentToPost = async (postId: string) => {
        const text = (newComments[postId] || '').trim();
        if (!text) return;
        try {
            const res = await apiClient.post<FeedbackCommentApiRecord>(
                `/feedback/${postId}/comments/`,
                {
                    feedback: postId,
                    text: text,
                }
            );
            const newC = res.data;

            const commentObj: Comment = {
                id: newC.id || Date.now().toString(),
                user: {
                    id: currentUserId ? String(currentUserId) : '',
                    name: currentUserName,
                    avatar: getUserAvatarInitial(currentUserName),
                    avatarUrl: user?.avatar_url || null,
                },
                text: newC.text || newC.content || text,
                timestamp: 'Just now',
            };

            setPosts((prev) =>
                prev.map((p) =>
                    p.id === postId
                        ? {
                              ...p,
                              comments: [...p.comments, commentObj],
                              commentsCount: p.commentsCount + 1,
                          }
                        : p
                )
            );
            setNewComments((prev) => ({ ...prev, [postId]: '' }));
        } catch (error) {
            console.error('Error posting comment:', error);
            const response = getErrorResponse(error);
            if (response?.data) {
                console.error('Server validation error:', response.data);
                alert(
                    'Failed to post comment. Server response: ' +
                        JSON.stringify(response.data)
                );
            }
        }
    };

    const createPost = async () => {
        if (!newPostText.trim()) {
            alert('Please enter your feedback.');
            return;
        }
        const resolvedLocationCode = locationCode || defaultLocationCode;
        if (!resolvedLocationCode) {
            alert('Please select a location for your feedback.');
            return;
        }

        const formData = new FormData();
        formData.append('text', newPostText.trim());
        formData.append('subject_type', categoryValueMap[selectedCategory]);
        formData.append('location_code', resolvedLocationCode);

        try {
            const response = await apiClient.post<CreatedFeedbackResponse>(
                '/feedback/',
                formData,
                {
                    transformRequest: [
                        (data: FormData, headers: Record<string, unknown>) => {
                            delete headers['Content-Type'];
                            delete headers['content-type'];
                            return data;
                        },
                    ],
                }
            );

            const createdFeedbackId = response.data.id;

            if (imageFile && createdFeedbackId) {
                try {
                    await uploadAttachments(
                        [imageFile],
                        'feedback',
                        createdFeedbackId
                    );
                } catch (uploadError) {
                    console.error(
                        'Failed to upload feedback attachment:',
                        uploadError
                    );
                }
            }

            setNewPostText('');
            setLocationCode('');
            removeImage();

            fetchPosts();
        } catch (error) {
            console.error('Error creating post:', error);
            const response = getErrorResponse(error);
            if (response?.data) {
                alert('Server response: ' + JSON.stringify(response.data));
            }
        }
    };

    const renderAvatar = (userToRender: User, size: number = 36) => (
        <UserAvatar
            name={userToRender.name}
            src={userToRender.avatarUrl}
            size={size}
            initial={userToRender.avatar}
        />
    );

    return (
        <div className={styles.page}>
            <div className={styles.pageTitle}>Feedback Feed</div>

            {/* Create feedback form */}
            <div
                className={`${styles.card} ${styles.postCard} ${styles.createFull}`}
            >
                <div
                    className={styles.createRow}
                    style={{ alignItems: 'flex-start' }}
                >
                    <UserAvatar
                        name={currentUserName}
                        src={user?.avatar_url}
                        alt="Your avatar"
                        size={40}
                        style={{ marginRight: 12 }}
                    />

                    <div
                        className={styles.inputBox}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            flex: 1,
                        }}
                    >
                        <textarea
                            value={newPostText}
                            onChange={(e) => setNewPostText(e.target.value)}
                            placeholder={`What's on your mind, ${user?.first_name || 'there'}?`}
                            rows={3}
                            style={{
                                width: '100%',
                                border: 'none',
                                outline: 'none',
                                resize: 'none',
                                fontFamily: 'inherit',
                                marginTop: '4px',
                            }}
                        />

                        <div className={styles.locationInputWrapper}>
                            <LocationOnOutlinedIcon
                                style={{ fontSize: 18, color: '#d32f2f' }}
                            />
                            <select
                                value={locationCode}
                                onChange={(e) =>
                                    setLocationCode(e.target.value)
                                }
                                className={styles.locationSelect}
                                style={{
                                    color: locationCode ? '#000' : '#888',
                                }}
                            >
                                <option value="" disabled>
                                    Select a province/city
                                </option>
                                {VIETNAM_PROVINCES.map((province) => (
                                    <option
                                        key={province.code}
                                        value={province.code}
                                        style={{ color: '#000' }}
                                    >
                                        {province.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {createFormLocationName ? (
                            <div className={styles.locationHint}>
                                Posting location: {createFormLocationName}
                                {!locationCode && currentUserLocationName
                                    ? ' (from your profile)'
                                    : ''}
                            </div>
                        ) : null}

                        {imagePreview && (
                            <div
                                style={{
                                    position: 'relative',
                                    width: 'fit-content',
                                    marginTop: 8,
                                }}
                            >
                                <img
                                    src={imagePreview}
                                    alt="Preview"
                                    style={{ maxHeight: 150, borderRadius: 8 }}
                                />
                                <button
                                    onClick={removeImage}
                                    style={{
                                        position: 'absolute',
                                        top: 4,
                                        right: 4,
                                        background: 'rgba(0,0,0,0.5)',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '50%',
                                        cursor: 'pointer',
                                        padding: 2,
                                    }}
                                >
                                    <CloseIcon fontSize="small" />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className={styles.createFooter}>
                    <div className={styles.pillRow}>
                        <input
                            type="file"
                            accept="image/*"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            onChange={handleImageChange}
                        />
                        <ImageOutlinedIcon
                            style={{ color: '#666', cursor: 'pointer' }}
                            onClick={() => fileInputRef.current?.click()}
                        />
                        <LocationOnOutlinedIcon
                            style={{ color: '#1b7b4f' }}
                            titleAccess="Feedback location"
                        />

                        <div style={{ width: 8 }} />
                        <div style={{ fontSize: 12, color: '#666' }}>
                            Category
                        </div>
                        <div className={styles.pillRow}>
                            {['Hazard', 'UI/System', 'Forecast'].map((cat) => (
                                <div
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={`${styles.pill} ${selectedCategory === cat ? styles.active : ''}`}
                                >
                                    {cat}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <button className={styles.postBtn} onClick={createPost}>
                            Post
                        </button>
                    </div>
                </div>
            </div>

            {/* Sort controls */}
            <div
                className={styles.filterRow}
                style={{ marginTop: 12, marginBottom: 12 }}
            >
                <div className={styles.filterLabel}>Sort by:</div>
                <button
                    onClick={() => setSortBy('newest')}
                    className={`${styles.filterTag} ${sortBy === 'newest' ? styles.active : ''}`}
                >
                    Newest
                </button>
                <button
                    onClick={() => setSortBy('hottest')}
                    className={`${styles.filterTag} ${sortBy === 'hottest' ? styles.active : ''}`}
                >
                    Hottest
                </button>
                <button
                    onClick={() => setSortBy('your')}
                    className={`${styles.filterTag} ${sortBy === 'your' ? styles.active : ''}`}
                >
                    Your feedback
                </button>
            </div>

            {/* Feedback feed */}
            <div className={styles.feed}>
                {loading && (
                    <div style={{ textAlign: 'center', padding: 20 }}>
                        Loading feedbacks...
                    </div>
                )}
                {!loading && posts.length === 0 && (
                    <div
                        style={{
                            textAlign: 'center',
                            padding: 20,
                            color: '#666',
                        }}
                    >
                        No feedbacks found.
                    </div>
                )}

                {posts.map((post) => (
                    <div key={post.id} className={styles.postRow}>
                        <div
                            className={`${styles.card} ${styles.postCard} ${styles.postCardFull}`}
                        >
                            <div className={styles.postInner}>
                                <div
                                    className={styles.postMain}
                                    onClick={() => loadCommentsForPost(post.id)}
                                >
                                    {/* Feedback header */}
                                    <div className={styles.postHeader}>
                                        <div
                                            className={styles.userMeta}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 12,
                                            }}
                                        >
                                            {renderAvatar(post.user, 48)}
                                            <div>
                                                <div
                                                    className={styles.userName}
                                                >
                                                    {post.user.name}
                                                </div>
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        gap: 8,
                                                        alignItems: 'center',
                                                    }}
                                                >
                                                    {post.user.role ? (
                                                        <div
                                                            className={
                                                                styles.userRole
                                                            }
                                                        >
                                                            {post.user.role}
                                                        </div>
                                                    ) : null}
                                                    <div
                                                        className={styles.time}
                                                    >
                                                        {post.timestamp}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        {/* Tags: category, status, and location */}
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'flex-end',
                                                gap: '6px',
                                            }}
                                        >
                                            <div
                                                className={
                                                    styles.categoryTag +
                                                    ' ' +
                                                    categoryClass(post.category)
                                                }
                                            >
                                                {post.category}
                                            </div>
                                            <div
                                                className={`${styles.statusTag} ${getStatusClassName(post.status)}`}
                                            >
                                                {getStatusLabel(post.status)}
                                            </div>

                                            {post.location && (
                                                <div
                                                    className={
                                                        styles.locationTag
                                                    }
                                                >
                                                    <LocationOnOutlinedIcon
                                                        style={{ fontSize: 14 }}
                                                    />
                                                    {post.location}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        {post.title && (
                                            <h3
                                                style={{
                                                    margin: '10px 0 0 0',
                                                    fontSize: '16px',
                                                }}
                                            >
                                                {post.title}
                                            </h3>
                                        )}
                                        <div
                                            style={{
                                                whiteSpace: 'pre-wrap',
                                                marginTop: '10px',
                                                marginBottom: '10px',
                                            }}
                                        >
                                            {post.content}
                                        </div>
                                        {post.image && (
                                            <img
                                                src={post.image}
                                                className={styles.postImage}
                                                alt="post"
                                                loading="lazy"
                                            />
                                        )}
                                    </div>

                                    <div className={styles.postFooter}>
                                        <div
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleLike(post.id);
                                            }}
                                            className={`${styles.btnInline} ${post.liked ? styles.active : ''}`}
                                        >
                                            {post.liked ? (
                                                <ThumbUpIcon fontSize="small" />
                                            ) : (
                                                <ThumbUpAltOutlinedIcon fontSize="small" />
                                            )}
                                            <span>{post.likes}</span>
                                        </div>
                                        <div
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                loadCommentsForPost(post.id);
                                            }}
                                            className={styles.btnInline}
                                        >
                                            <ChatBubbleOutlineIcon fontSize="small" />
                                            <span>
                                                {post.commentsCount ||
                                                    post.comments.length}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.verticalDivider} />

                                <div className={styles.postComments}>
                                    <div className={styles.commentsInner}>
                                        <div className={styles.commentsTitle}>
                                            Comments (
                                            {post.commentsCount ||
                                                post.comments.length}
                                            )
                                        </div>
                                        <div className={styles.commentsBox}>
                                            {post.comments.length === 0 &&
                                                post.commentsLoaded && (
                                                    <div
                                                        style={{
                                                            fontSize: 13,
                                                            color: '#999',
                                                            padding: '10px 0',
                                                        }}
                                                    >
                                                        No comments yet.
                                                    </div>
                                                )}

                                            {/* Comments list */}
                                            {post.comments.map((c) => (
                                                <div
                                                    key={c.id}
                                                    className={
                                                        styles.commentRow
                                                    }
                                                    style={{
                                                        display: 'flex',
                                                        gap: 8,
                                                        marginBottom: 12,
                                                    }}
                                                >
                                                    {renderAvatar(c.user, 36)}
                                                    <div>
                                                        <div
                                                            style={{
                                                                fontWeight: 700,
                                                            }}
                                                        >
                                                            {c.user.name}{' '}
                                                            <span
                                                                style={{
                                                                    fontSize:
                                                                        '0.8em',
                                                                    color: '#888',
                                                                    fontWeight:
                                                                        'normal',
                                                                    marginLeft: 6,
                                                                }}
                                                            >
                                                                {c.timestamp}
                                                            </span>
                                                        </div>
                                                        <div
                                                            className={
                                                                styles.commentBubble
                                                            }
                                                        >
                                                            {c.text}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div style={{ height: 12 }} />
                                        <div
                                            className={styles.commentInput}
                                            style={{
                                                display: 'flex',
                                                gap: 8,
                                                alignItems: 'center',
                                            }}
                                        >
                                            <UserAvatar
                                                name={currentUserName}
                                                src={user?.avatar_url}
                                                alt="Your avatar"
                                                size={36}
                                            />
                                            <input
                                                placeholder="What do you think?"
                                                value={
                                                    newComments[post.id] || ''
                                                }
                                                onChange={(e) =>
                                                    setNewComments((prev) => ({
                                                        ...prev,
                                                        [post.id]:
                                                            e.target.value,
                                                    }))
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter')
                                                        addCommentToPost(
                                                            post.id
                                                        );
                                                }}
                                                style={{ flex: 1 }}
                                            />
                                            <button
                                                onClick={() =>
                                                    addCommentToPost(post.id)
                                                }
                                                style={{
                                                    background: 'transparent',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                <SendIcon
                                                    style={{ color: '#1b7b4f' }}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Feedback;
