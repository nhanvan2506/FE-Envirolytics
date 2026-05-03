import CalendarCheck from 'lucide-react/dist/esm/icons/calendar-check';
import LogIn from 'lucide-react/dist/esm/icons/log-in';
import LogOut from 'lucide-react/dist/esm/icons/log-out';
import Pencil from 'lucide-react/dist/esm/icons/pencil';
import { useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import ChangePasswordModal from '../../components/modals/ChangePasswordModal';
import UpdateProfileModal from '../../components/modals/UpdateProfileModal';
import UserAvatar from '../../components/UserAvatar';
import { getProvinceName } from '../../config/vietnam-province';
import { useUser } from '../../context/UserContext';
import {
    fetchUserActivity,
    fetchUserEngagementSummary,
    type UserActivitySummary,
    type UserEngagementSummary,
} from '../../services/userService';
import styles from './Settings.module.css';

type ProfileState = {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    region_id: number | null;
    avatar_url: string | null;
    role: string;
    status: string;
};

type ChartEntry = {
    day: string;
    value: number;
};

const defaultChartData: ChartEntry[] = [
    { day: 'MON', value: 0 },
    { day: 'TUE', value: 0 },
    { day: 'WED', value: 0 },
    { day: 'THU', value: 0 },
    { day: 'FRI', value: 0 },
    { day: 'SAT', value: 0 },
    { day: 'SUN', value: 0 },
];

const toTitleCase = (value: string): string => {
    return value
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[._-]+/g, ' ')
        .split(' ')
        .filter(Boolean)
        .map(
            (part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
        )
        .join(' ');
};

const readProfileString = (value: unknown): string => {
    return typeof value === 'string' ? value : '';
};

const readProfileRegionId = (value: unknown): number | null => {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const normalizeProfile = (value: unknown): ProfileState => {
    const data =
        typeof value === 'object' && value !== null && !Array.isArray(value)
            ? (value as Record<string, unknown>)
            : {};

    return {
        first_name: readProfileString(data.first_name),
        last_name: readProfileString(data.last_name),
        email: readProfileString(data.email),
        phone: readProfileString(data.phone),
        region_id: readProfileRegionId(data.region_id),
        avatar_url:
            typeof data.avatar_url === 'string' && data.avatar_url.length > 0
                ? data.avatar_url
                : null,
        role: readProfileString(data.role),
        status: readProfileString(data.status),
    };
};

const Settings = () => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [profile, setProfile] = useState<ProfileState | null>(null);
    const [activity, setActivity] = useState<UserActivitySummary | null>(null);
    const [engagementSummary, setEngagementSummary] =
        useState<UserEngagementSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const { fetchUser } = useUser();

    useEffect(() => {
        const loadData = async () => {
            try {
                const [profileResponse, activityResponse, engagementResponse] =
                    await Promise.all([
                        fetchUser(),
                        fetchUserActivity(),
                        fetchUserEngagementSummary(),
                    ]);

                if (!profileResponse) {
                    setError('Failed to load account data');
                    return;
                }

                setProfile(normalizeProfile(profileResponse));
                setActivity(activityResponse);
                setEngagementSummary(engagementResponse);
            } catch (err) {
                console.error('Failed to load account settings data:', err);
                setError('Failed to load account data');
            } finally {
                setLoading(false);
            }
        };

        void loadData();
    }, [fetchUser]);

    const handleEditClick = () => {
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    const handleChangePasswordClick = () => {
        setIsPasswordModalOpen(true);
    };

    const handleClosePasswordModal = () => {
        setIsPasswordModalOpen(false);
    };

    const handleUpdateSuccess = (
        updatedProfile: Record<string, unknown> | unknown
    ) => {
        const normalizedProfile = normalizeProfile(updatedProfile);

        setProfile((previousProfile) => ({
            ...normalizedProfile,
            role: normalizedProfile.role || previousProfile?.role || '',
            status: normalizedProfile.status || previousProfile?.status || '',
        }));
        setIsModalOpen(false);
    };

    const getProfileValue = (
        key:
            | 'first_name'
            | 'last_name'
            | 'email'
            | 'phone'
            | 'region_id'
            | 'avatar_url'
            | 'role'
            | 'status'
    ): string => {
        if (!profile) {
            return 'Loading...';
        }

        const value = profile[key];
        return String(value ?? '') || 'Loading...';
    };

    const displayName = profile
        ? `${profile.first_name} ${profile.last_name}`.trim() || 'Unknown User'
        : 'Loading...';
    const locationName = profile?.region_id
        ? getProvinceName(profile.region_id)
        : 'Unknown';
    const roleLabel = profile?.role ? toTitleCase(profile.role) : 'Unknown';
    const chartData: ChartEntry[] = activity?.daily_activity.length
        ? activity.daily_activity.map((entry) => ({
              day: entry.day,
              value: entry.count,
          }))
        : defaultChartData;
    const maxValue = Math.max(...chartData.map((entry) => entry.value), 0);
    const participatedActivities =
        engagementSummary?.participated_activities ?? 0;
    const viewedForecasts = engagementSummary?.viewed_forecasts ?? 0;
    const feedbackCount = engagementSummary?.feedback_count ?? 0;

    if (loading) {
        return (
            <div className={styles.settingsContainer}>Loading profile...</div>
        );
    }

    if (error) {
        return <div className={styles.settingsContainer}>Error: {error}</div>;
    }

    return (
        <div className={styles.settingsContainer}>
            <div className={styles.settingsContent}>
                {/* Account Settings Section */}
                <section className={styles.section}>
                    <h1 className={styles.sectionTitle}>Account Settings</h1>

                    <div className={styles.profileSection}>
                        {/* Profile Avatar */}
                        <div className={styles.profileAvatarWrapper}>
                            <UserAvatar
                                name={displayName}
                                src={profile?.avatar_url}
                                alt="profile avatar"
                                size={120}
                                className={styles.profileAvatar}
                            />
                            <div className={styles.verifiedBadge}>
                                <svg viewBox="0 0 24 24" fill="#1b7b4f">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                </svg>
                            </div>
                        </div>

                        {/* Form Section */}
                        <div className={styles.formSection}>
                            <div className={styles.formHeader}>
                                <div className={styles.formTitleRow}>
                                    <h2 className={styles.formTitle}>
                                        Personal Information
                                    </h2>
                                    <button
                                        className={styles.editBtn}
                                        onClick={handleEditClick}
                                    >
                                        <Pencil size={14} />
                                        <span>Edit</span>
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    className={styles.changePasswordBtn}
                                    onClick={handleChangePasswordClick}
                                >
                                    Change Password
                                </button>
                            </div>

                            <div className={styles.formGrid}>
                                <div className={styles.formField}>
                                    <label>Name</label>
                                    <input
                                        type="text"
                                        value={displayName}
                                        readOnly
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label>Email</label>
                                    <input
                                        type="text"
                                        value={getProfileValue('email')}
                                        readOnly
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label>Location</label>
                                    <input
                                        type="text"
                                        value={locationName}
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className={styles.formGrid}>
                                <div className={styles.formField}>
                                    <label>Role</label>
                                    <input
                                        type="text"
                                        value={roleLabel}
                                        readOnly
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label>Status</label>
                                    <input
                                        type="text"
                                        value={toTitleCase(
                                            getProfileValue('status')
                                        )}
                                        readOnly
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label>Phone number</label>
                                    <input
                                        type="text"
                                        value={getProfileValue('phone')}
                                        readOnly
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Activity Section */}
                <section className={styles.activitySection}>
                    <h2 className={styles.sectionTitle}>Activity</h2>

                    <div className={styles.activityContent}>
                        <div className={styles.chartContainer}>
                            <ResponsiveContainer width="100%" height={250}>
                                <BarChart
                                    data={chartData}
                                    margin={{
                                        top: 20,
                                        right: 10,
                                        left: -20,
                                        bottom: 0,
                                    }}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                >
                                    <XAxis
                                        dataKey="day"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 11, fill: '#888' }}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 11, fill: '#888' }}
                                        domain={[0, 20]}
                                        ticks={[0, 5, 10, 15, 20]}
                                    />
                                    <Tooltip
                                        content={({ active, payload }) =>
                                            active && payload?.length ? (
                                                <div
                                                    className={
                                                        styles.chartTooltip
                                                    }
                                                >
                                                    {payload[0].value}
                                                </div>
                                            ) : null
                                        }
                                        cursor={false}
                                    />
                                    <Bar
                                        dataKey="value"
                                        radius={[6, 6, 6, 6]}
                                        maxBarSize={24}
                                        onMouseEnter={(_, index) =>
                                            setHoveredIndex(index)
                                        }
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell
                                                key={index}
                                                fill={
                                                    hoveredIndex === index
                                                        ? '#1b7b4f'
                                                        : entry.value ===
                                                                maxValue &&
                                                            maxValue > 0
                                                          ? '#c5f3cd'
                                                          : '#D8FFDD'
                                                }
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        <div className={styles.statsGrid}>
                            <div className={styles.statCard}>
                                <div className={styles.statLabel}>
                                    <CalendarCheck size={16} />
                                    <span>Participated in Activities</span>
                                </div>
                                <div className={styles.statValue}>
                                    <span
                                        style={{
                                            fontSize: '28px',
                                            fontWeight: 700,
                                            color: '#1b7b4f',
                                        }}
                                    >
                                        {participatedActivities}
                                    </span>
                                    <span className={styles.statSublabel}>
                                        Activities
                                    </span>
                                </div>
                            </div>
                            <div className={styles.statCard}>
                                <div className={styles.statLabel}>
                                    <LogIn size={16} />
                                    <span>Viewed Forecasts</span>
                                </div>
                                <div className={styles.statValue}>
                                    <span
                                        style={{
                                            fontSize: '28px',
                                            fontWeight: 700,
                                            color: '#1b7b4f',
                                        }}
                                    >
                                        {viewedForecasts}
                                    </span>
                                    <span className={styles.statSublabel}>
                                        Views
                                    </span>
                                </div>
                            </div>
                            <div className={styles.statCard}>
                                <div className={styles.statLabel}>
                                    <LogOut size={16} />
                                    <span>Send Feedback</span>
                                </div>
                                <div className={styles.statValue}>
                                    <span
                                        style={{
                                            fontSize: '28px',
                                            fontWeight: 700,
                                            color: '#1b7b4f',
                                        }}
                                    >
                                        {feedbackCount}
                                    </span>
                                    <span className={styles.statSublabel}>
                                        Feedback Items
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* Update Profile Modal */}
            {profile && (
                <UpdateProfileModal
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    profile={profile}
                    onUpdateSuccess={handleUpdateSuccess}
                />
            )}

            <ChangePasswordModal
                isOpen={isPasswordModalOpen}
                onClose={handleClosePasswordModal}
            />
        </div>
    );
};

export default Settings;
