import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FiPlus, FiSearch } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import {
    VIETNAM_PROVINCES,
    getProvinceName,
} from '../../../config/vietnam-province';
import { useUser } from '../../../context/UserContext';
import { canManageCampaign, getUserRole } from '../../../lib/rbac';
import apiClient from '../../../services/apiClient';
import { getUserDisplayInfo } from '../../../services/userService';
import styles from './Dashboard.module.css';

interface BackendCampaign {
    id: string;
    creator_gov_id: string;
    creator_name: string;
    created_by: {
        name: string;
        id: string;
    };
    title: string;
    description: string;
    start_at: string;
    end_at: string;
    region_id: number;
    categories: 'community' | 'charity' | 'environment';
    status:
        | 'draft'
        | 'published'
        | 'in_progress'
        | 'completed'
        | 'cancelled'
        | 'archived';
    created_at: string;
    updated_at: string;
    activities_count?: number;
}

interface Campaign {
    id: string;
    title: string;
    createdBy: { name: string; avatar: string; avatarUrl: string | null };
    creatorId?: string;
    location: string;
    categories: string;
    activities: number;
    timeRange: string;
    description: string;
    tags: Array<{ name: string; className: string }>;
    status: string;
}

interface ApiResponse {
    results: BackendCampaign[];
    count: number;
    next: string | null;
    previous: string | null;
}

const formatDateToDisplay = (date: string): string => {
    return new Date(date).toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
    });
};

const getCategoryClassName = (category: string): string => {
    const lower = category.toLowerCase();
    if (lower.includes('environment')) return 'green';
    if (lower.includes('charity')) return 'pink';
    if (lower.includes('community')) return 'orange';
    return 'lightBlue';
};

const transformBackendCampaign = (campaign: BackendCampaign): Campaign => {
    const creatorName = campaign.created_by.name || 'Unknown';

    const locationName = getProvinceName(String(campaign.region_id));
    const categoryDisplay =
        campaign.categories.charAt(0).toUpperCase() +
        campaign.categories.slice(1);

    return {
        id: campaign.id,
        title: campaign.title,
        createdBy: {
            name: creatorName,
            avatar: creatorName.charAt(0).toUpperCase(),
            avatarUrl: null,
        },
        creatorId: campaign.created_by.id,
        location: locationName,
        categories: campaign.categories,
        activities: campaign.activities_count ?? 0,
        timeRange: `${formatDateToDisplay(campaign.start_at)} - ${formatDateToDisplay(
            campaign.end_at
        )}`,
        description: campaign.description,
        tags: [
            {
                name: categoryDisplay,
                className: getCategoryClassName(campaign.categories),
            },
        ],
        status: campaign.status,
    };
};

// Fetch avatar URLs for campaigns with creator IDs
const fetchCreatorAvatars = async (
    campaigns: Campaign[],
    setCampaigns: React.Dispatch<React.SetStateAction<Campaign[]>>
) => {
    const campaignsWithCreatorId = campaigns.filter((c) => c.creatorId);
    if (campaignsWithCreatorId.length === 0) return;

    // Fetch avatars in parallel but don't block UI
    for (const campaign of campaignsWithCreatorId) {
        if (!campaign.creatorId) continue;

        getUserDisplayInfo(campaign.creatorId).then((info) => {
            setCampaigns((prev) =>
                prev.map((c) =>
                    c.id === campaign.id
                        ? {
                              ...c,
                              createdBy: {
                                  name: info.name || c.createdBy.name,
                                  avatar:
                                      info.avatarInitial || c.createdBy.avatar,
                                  avatarUrl: info.avatarUrl,
                              },
                          }
                        : c
                )
            );
        });
    }
};

const Dashboard: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useUser();
    const userRole = getUserRole(user);
    const canCreateCampaign = canManageCampaign(userRole);

    // Data states
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Error + retry states (for UI)
    const [error, setError] = useState<string | null>(null);
    const [fetchAttempts, setFetchAttempts] = useState(0);
    const MAX_FETCH_ATTEMPTS = 3;

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [locationFilter, setLocationFilter] = useState('All');
    const [fromFilter, setFromFilter] = useState('');
    const [toFilter, setToFilter] = useState('');
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [myCampaigns, setMyCampaigns] = useState(false);
    const [sortBy, setSortBy] = useState('newest');

    // Infinite scroll
    const observerTarget = useRef<HTMLDivElement>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);

    // Guards
    const inFlightRef = useRef(false);

    // If auth fails once, we stop ALL future fetching in this page
    const authBlockedRef = useRef(false);

    // Keep attempts in a ref to avoid re-creating callbacks (prevents effect loops)
    const attemptsRef = useRef(0);
    useEffect(() => {
        attemptsRef.current = fetchAttempts;
    }, [fetchAttempts]);

    const buildQueryParams = useCallback(
        (page: number): URLSearchParams => {
            const params = new URLSearchParams();
            params.append('page', page.toString());
            params.append('page_size', pageSize.toString());

            if (searchQuery.trim()) params.append('search', searchQuery.trim());

            if (locationFilter && locationFilter !== 'All') {
                const province = VIETNAM_PROVINCES.find(
                    (p) => p.name === locationFilter
                );
                if (province)
                    params.append('region_id', province.code.toString());
            }

            if (selectedCategories.length > 0) {
                params.append('categories', selectedCategories.join(','));
            }

            if (fromFilter) params.append('min_start_date', fromFilter);
            if (toFilter) params.append('max_end_date', toFilter);

            if (myCampaigns) params.append('my_campaigns', 'true');

            let ordering = '-created_at';
            if (sortBy === 'hottest') ordering = '-activities_count';
            params.append('ordering', ordering);

            return params;
        },
        [
            searchQuery,
            locationFilter,
            selectedCategories,
            fromFilter,
            toFilter,
            myCampaigns,
            sortBy,
            pageSize,
        ]
    );

    const stopInfiniteScroll = useCallback(() => {
        setHasMore(false);
        observerRef.current?.disconnect();
    }, []);

    const fetchCampaigns = useCallback(
        async (page: number = 1, append: boolean = false) => {
            // Hard stop after auth failed
            if (authBlockedRef.current) return;

            // Hard stop after max attempts
            if (attemptsRef.current >= MAX_FETCH_ATTEMPTS) {
                stopInfiniteScroll();
                return;
            }

            // Prevent overlapping requests
            if (inFlightRef.current) return;
            inFlightRef.current = true;

            try {
                setIsLoading(true);

                const queryParams = buildQueryParams(page);
                const url = `/campaign/?${queryParams.toString()}`;

                // THAY fetch() BẰNG apiClient.get()
                const response = await apiClient.get<ApiResponse>(url);
                const data = response.data; // Lấy data trực tiếp từ axios/apiClient

                const transformed = data.results.map(transformBackendCampaign);

                setCampaigns((prev) =>
                    append ? [...prev, ...transformed] : transformed
                );

                // Fetch creator avatars asynchronously (non-blocking)
                fetchCreatorAvatars(transformed, setCampaigns);
                setHasMore(data.next !== null);
                setCurrentPage(page);

                // Success => clear errors and reset attempts
                attemptsRef.current = 0;
                setFetchAttempts(0);
                setError(null);
            } catch (err: unknown) {
                // apiClient already handles 401/403 redirects via interceptor,
                // but we catch and log network errors here
                const nextAttempt = attemptsRef.current + 1;
                attemptsRef.current = nextAttempt;
                setFetchAttempts(nextAttempt);

                let errorMsg = 'Network error.';
                if (err instanceof Error) {
                    errorMsg = err.message;
                } else if (
                    typeof err === 'object' &&
                    err !== null &&
                    'message' in err
                ) {
                    errorMsg = String((err as Record<string, unknown>).message);
                }
                setError(errorMsg);

                if (nextAttempt >= MAX_FETCH_ATTEMPTS) stopInfiniteScroll();
            } finally {
                inFlightRef.current = false;
                setIsLoading(false);
            }
        },
        [buildQueryParams, stopInfiniteScroll]
    );

    // Initial load + reload on filter changes
    useEffect(() => {
        authBlockedRef.current = false;
        attemptsRef.current = 0;

        setCampaigns([]);
        setCurrentPage(1);
        setFetchAttempts(0);
        setError(null);
        setHasMore(true);

        fetchCampaigns(1, false);
    }, [
        searchQuery,
        locationFilter,
        selectedCategories,
        fromFilter,
        toFilter,
        myCampaigns,
        sortBy,
        fetchCampaigns,
    ]);

    // Retry with delay (ONLY if not auth blocked)
    useEffect(() => {
        if (authBlockedRef.current) return;
        if (!error) return;
        if (isLoading) return;
        if (fetchAttempts <= 0) return;
        if (fetchAttempts >= MAX_FETCH_ATTEMPTS) return;

        const timeoutId: ReturnType<typeof setTimeout> = setTimeout(() => {
            const isAppend = currentPage > 1;
            fetchCampaigns(currentPage, isAppend);
        }, 1000);

        return () => clearTimeout(timeoutId);
    }, [error, isLoading, fetchAttempts, currentPage, fetchCampaigns]);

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
                    fetchCampaigns(currentPage + 1, true);
                }
            },
            { threshold: 0.1 }
        );

        observerRef.current = observer;

        if (observerTarget.current) observer.observe(observerTarget.current);

        return () => observer.disconnect();
    }, [currentPage, hasMore, isLoading, error, fetchCampaigns]);

    const toggleCategory = (category: string) => {
        setSelectedCategories((prev) =>
            prev.includes(category)
                ? prev.filter((c) => c !== category)
                : [...prev, category]
        );
    };

    const handleViewCampaign = (id: string) => {
        navigate(`/campaign/${id}`);
    };

    const handleCreateCampaign = () => {
        navigate('/campaign/create');
    };

    const handleRetry = () => {
        authBlockedRef.current = false;
        attemptsRef.current = 0;

        setFetchAttempts(0);
        setError(null);
        setHasMore(true);

        fetchCampaigns(1, false);
    };

    const provinceOptions = VIETNAM_PROVINCES.map((p) => p.name);

    return (
        <div className={styles.dashboardContainer}>
            <div className={styles.dashboardMain}>
                {/* Header */}
                <div className={styles.dashboardHeader}>
                    <h1 className={styles.headerTitle}>Campaign</h1>
                    {canCreateCampaign && (
                        <button
                            className={styles.createBtn}
                            onClick={handleCreateCampaign}
                        >
                            <FiPlus size={16} />
                            Add New Campaign
                        </button>
                    )}
                </div>

                <div className={styles.controlsContainer}>
                    {/* Search Bar */}
                    <div className={styles.searchBar}>
                        <FiSearch className={styles.searchIcon} />
                        <input
                            type="text"
                            placeholder="Search Campaign by keyword"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        <button className={styles.searchBtn}>
                            <FiSearch size={16} />
                            Search
                        </button>
                    </div>

                    {/* Filters Row */}
                    <div className={styles.filtersRow}>
                        {/* Location Filter */}
                        <div className={styles.filterGroup}>
                            <LocationOnOutlinedIcon
                                className={styles.filterIconMui}
                            />
                            <label className={styles.filterLabel}>
                                Location
                            </label>
                            <select
                                className={styles.filterDropdown}
                                value={locationFilter}
                                onChange={(e) =>
                                    setLocationFilter(e.target.value)
                                }
                                aria-label="Filter by location"
                            >
                                <option value="All">All</option>
                                {provinceOptions.map((province) => (
                                    <option key={province} value={province}>
                                        {province}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Time Range Filter */}
                        <div className={styles.filterGroup}>
                            <label className={styles.filterLabel}>
                                Time Range
                            </label>
                            <div className={styles.dateInputGroup}>
                                <input
                                    type="date"
                                    className={styles.filterInputDate}
                                    value={fromFilter}
                                    onChange={(e) =>
                                        setFromFilter(e.target.value)
                                    }
                                    aria-label="Filter from date"
                                />
                            </div>
                            <div className={styles.dateInputGroup}>
                                <span>-</span>
                                <input
                                    type="date"
                                    className={styles.filterInputDate}
                                    value={toFilter}
                                    onChange={(e) =>
                                        setToFilter(e.target.value)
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
                                className={`${styles.filterTag} ${styles.orange} ${
                                    selectedCategories.includes('community')
                                        ? styles.active
                                        : ''
                                }`}
                                onClick={() => toggleCategory('community')}
                            >
                                Community Support
                            </button>

                            <button
                                className={`${styles.filterTag} ${styles.pink} ${
                                    selectedCategories.includes('charity')
                                        ? styles.active
                                        : ''
                                }`}
                                onClick={() => toggleCategory('charity')}
                            >
                                Charity
                            </button>

                            <button
                                className={`${styles.filterTag} ${styles.green} ${
                                    selectedCategories.includes('environment')
                                        ? styles.active
                                        : ''
                                }`}
                                onClick={() => toggleCategory('environment')}
                            >
                                Environment
                            </button>
                        </div>
                    </div>
                </div>

                {/* Sort By Section */}
                <div className={styles.sortSection}>
                    <span className={styles.sortLabel}>Sort by</span>

                    <button
                        className={`${styles.filterTag} ${sortBy === 'newest' ? styles.active : ''}`}
                        onClick={() => {
                            setMyCampaigns(false);
                            setSortBy('newest');
                        }}
                    >
                        Newest
                    </button>

                    <button
                        className={`${styles.filterTag} ${sortBy === 'hottest' ? styles.active : ''}`}
                        onClick={() => {
                            setMyCampaigns(false);
                            setSortBy('hottest');
                        }}
                    >
                        Hottest
                    </button>

                    <button
                        className={`${styles.filterTag} ${sortBy === 'your' ? styles.active : ''}`}
                        onClick={() => {
                            setMyCampaigns(true);
                            setSortBy('your');
                        }}
                    >
                        Your Campaign
                    </button>
                </div>

                {/* Campaigns List */}
                <div className={styles.campaignsList}>
                    {error && (
                        <div className={styles.errorMessage}>
                            <p>{error}</p>
                            <button
                                className={styles.retryBtn}
                                onClick={handleRetry}
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {campaigns.length === 0 && !isLoading && !error ? (
                        <div className={styles.noResults}>
                            <p>
                                No campaigns found. Try adjusting your filters.
                            </p>
                        </div>
                    ) : (
                        campaigns.map((campaign) => (
                            <div
                                key={campaign.id}
                                className={styles.campaignCard}
                            >
                                <div className={styles.campaignCardHeader}>
                                    <div>
                                        <h3 className={styles.campaignTitle}>
                                            {campaign.title}
                                        </h3>
                                        <div className={styles.campaignMeta}>
                                            <span>Created by</span>
                                            {campaign.createdBy.avatarUrl ? (
                                                <img
                                                    src={
                                                        campaign.createdBy
                                                            .avatarUrl
                                                    }
                                                    alt={
                                                        campaign.createdBy.name
                                                    }
                                                    className={
                                                        styles.creatorAvatar
                                                    }
                                                    style={{
                                                        width: 24,
                                                        height: 24,
                                                        borderRadius: '50%',
                                                        objectFit: 'cover',
                                                    }}
                                                />
                                            ) : (
                                                <div
                                                    className={
                                                        styles.creatorAvatar
                                                    }
                                                >
                                                    {campaign.createdBy.avatar}
                                                </div>
                                            )}
                                            <span
                                                className={styles.creatorName}
                                            >
                                                {campaign.createdBy.name}
                                            </span>

                                            <span
                                                style={{
                                                    margin: '0 8px',
                                                    color: '#ccc',
                                                }}
                                            >
                                                |
                                            </span>
                                            <span
                                                className={styles.metaTimeRange}
                                            >
                                                {campaign.timeRange}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={styles.campaignTags}>
                                        {campaign.tags.map((tag, idx) => (
                                            <span
                                                key={idx}
                                                className={`${styles.filterTag} ${styles[tag.className]}`}
                                            >
                                                {tag.name}
                                            </span>
                                        ))}
                                        {campaign.location && (
                                            <span
                                                className={styles.locationTag}
                                            >
                                                {campaign.location}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className={styles.campaignDetailsRow}>
                                    <div className={styles.detailItem}>
                                        <span className={styles.detailLabel}>
                                            Number of Activity
                                        </span>
                                        <span className={styles.detailValue}>
                                            {campaign.activities}
                                        </span>
                                    </div>
                                </div>

                                <div className={styles.campaignDescriptionRow}>
                                    <span className={styles.detailLabel}>
                                        Description
                                    </span>
                                    <p className={styles.campaignDescription}>
                                        {campaign.description}
                                    </p>
                                </div>

                                <div className={styles.campaignActions}>
                                    <button
                                        className={styles.viewActivityBtn}
                                        onClick={() =>
                                            handleViewCampaign(campaign.id)
                                        }
                                    >
                                        View Activity
                                    </button>
                                </div>
                            </div>
                        ))
                    )}

                    <div
                        ref={observerTarget}
                        style={{ height: '20px', marginTop: '20px' }}
                    />

                    {/* IMPORTANT: do not show loading when an error is shown */}
                    {isLoading && !error && (
                        <div className={styles.loadingMessage}>
                            <p>Loading more campaigns...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
