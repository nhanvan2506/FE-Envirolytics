import { useState, useEffect } from "react";
import Pencil from "lucide-react/dist/esm/icons/pencil";
import CalendarCheck from "lucide-react/dist/esm/icons/calendar-check";
import Eye from "lucide-react/dist/esm/icons/eye";
import MessageSquare from "lucide-react/dist/esm/icons/message-square";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import styles from "./Settings.module.css";
import avatarPanda from "../../assets/avatar/panda.jpg";
import apiClient from "../../services/apiClient";
import { getProvinceName } from "../../config/vietnam-province";
import UpdateProfileModal from "../../components/modals/UpdateProfileModal";

const chartData = [
  { day: "MON", value: 8 },
  { day: "TUE", value: 6 },
  { day: "WED", value: 9 },
  { day: "THU", value: 17 },
  { day: "FRI", value: 7 },
  { day: "SAT", value: 5 },
  { day: "SUN", value: 4 },
];

const Settings = () => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const maxValue = Math.max(...chartData.map((d) => d.value));

  const [profile, setProfile] = useState<{
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    region_id: number | null;
    avatar_url: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await apiClient.get("/auth/users/profile/");
        const data = response.data as Record<string, unknown>;
        setProfile({
          first_name: String(data.first_name) || "",
          last_name: String(data.last_name) || "",
          email: String(data.email) || "",
          phone: String(data.phone) || "",
          region_id: (data.region_id as number) || null,
          avatar_url: (data.avatar_url as string) || null,
        });
      } catch (err) {
        console.error("Failed to fetch user profile:", err);
        setError("Failed to load profile data");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleEditClick = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleUpdateSuccess = (
    updatedProfile: Record<string, unknown> | unknown,
  ) => {
    const profileData = updatedProfile as Record<string, unknown>;
    setProfile({
      first_name: String(profileData.first_name) || "",
      last_name: String(profileData.last_name) || "",
      email: String(profileData.email) || "",
      phone: String(profileData.phone) || "",
      region_id: (profileData.region_id as number) || null,
      avatar_url: (profileData.avatar_url as string) || null,
    });
    setIsModalOpen(false);
  };

  const getProfileValue = (
    key:
      | "first_name"
      | "last_name"
      | "email"
      | "phone"
      | "region_id"
      | "avatar_url",
  ): string => {
    if (!profile) return "Loading...";
    const value = profile[key];
    return String(value) || "Loading...";
  };

  const displayName = profile
    ? `${profile.first_name} ${profile.last_name}`.trim() || "Unknown User"
    : "Loading...";
  const avatarSrc = profile?.avatar_url || avatarPanda;
  const locationName = profile?.region_id
    ? getProvinceName(profile.region_id)
    : "Unknown";

  if (loading) {
    return <div className={styles.settingsContainer}>Loading profile...</div>;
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
              <img
                src={avatarSrc}
                alt="profile avatar"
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
                  <h2 className={styles.formTitle}>Personal Information</h2>
                  <button className={styles.editBtn} onClick={handleEditClick}>
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                </div>
                <button className={styles.changePasswordBtn}>
                  Change Password
                </button>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label>Name</label>
                  <input type="text" value={displayName} readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Email</label>
                  <input
                    type="text"
                    value={getProfileValue("email")}
                    readOnly
                  />
                </div>
                <div className={styles.formField}>
                  <label>Location</label>
                  <input type="text" value={locationName} readOnly />
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label>Age</label>
                  <input type="text" value="28" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Role</label>
                  <input type="text" value="Local Government" readOnly />
                </div>
                <div className={styles.formField}>
                  <label>Phone number</label>
                  <input
                    type="text"
                    value={getProfileValue("phone")}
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
                  margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#888" }}
                    domain={[0, 20]}
                    ticks={[0, 5, 10, 15, 20]}
                  />
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className={styles.chartTooltip}>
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
                    onMouseEnter={(_, index) => setHoveredIndex(index)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={
                          hoveredIndex === index
                            ? "#1b7b4f"
                            : entry.value === maxValue
                              ? "#D8FFDD"
                              : "#D8FFDD"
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
                  <span>Participated in</span>
                </div>
                <div className={styles.statValue}>
                  <span
                    style={{
                      fontSize: "28px",
                      fontWeight: 700,
                      color: "#1b7b4f",
                    }}
                  >
                    12
                  </span>
                  <span className={styles.statSublabel}>Activities</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  <Eye size={16} />
                  <span>Viewed</span>
                </div>
                <div className={styles.statValue}>
                  <span
                    style={{
                      fontSize: "28px",
                      fontWeight: 700,
                      color: "#1b7b4f",
                    }}
                  >
                    22
                  </span>
                  <span className={styles.statSublabel}>Forecasts</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>
                  <MessageSquare size={16} />
                  <span>Send</span>
                </div>
                <div className={styles.statValue}>
                  <span
                    style={{
                      fontSize: "28px",
                      fontWeight: 700,
                      color: "#1b7b4f",
                    }}
                  >
                    16
                  </span>
                  <span className={styles.statSublabel}>Feedback</span>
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
    </div>
  );
};

export default Settings;
