import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";

import styles from "./ActivityDetail.module.css";
import apiClient from "../../../services/apiClient";
import { getProvinceName } from "../../../config/vietnam-province";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DownloadIcon from "@mui/icons-material/Download";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import GroupIcon from "@mui/icons-material/Group";
import EventIcon from "@mui/icons-material/Event";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PersonIcon from "@mui/icons-material/Person";
import DeleteIcon from "@mui/icons-material/Delete";

// =====================
// Backend types (align Activity.tsx)
// =====================
type ActivityCategory =
  | "community_support"
  | "charity"
  | "environment"
  | "education"
  | "healthcare";

type ActivityStatus =
  | "planned"
  | "open"
  | "in_progress"
  | "completed"
  | "cancelled";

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
  participants_count?: number;
  current_participants?: number;
  created_at: string;
  updated_at: string;
}

interface BackendCampaign {
  id: string;
  title: string;
  region_id: number;
  categories: "community" | "charity" | "environment";
}

type ParticipantStatus =
  | "active"
  | "inactive"
  | "completed"
  | "pending"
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

// =====================
// Helpers (same concept as Activity.tsx)
// =====================
const formatDateToDisplay = (dateStr?: string) => {
  if (!dateStr) return "N/A";
  return dayjs(dateStr).format("DD/MM/YYYY");
};

const getActivityCategoryDisplay = (cat: ActivityCategory) => {
  const m: Record<ActivityCategory, string> = {
    community_support: "Community Support",
    charity: "Charity",
    environment: "Environment",
    education: "Education",
    healthcare: "Healthcare",
  };
  return m[cat];
};

const getActivityCategoryClassName = (cat: ActivityCategory) => {
  switch (cat) {
    case "community_support":
      return "orange";
    case "charity":
      return "pink";
    case "environment":
      return "green";
    case "education":
      return "lightBlue";
    case "healthcare":
      return "purple";
    default:
      return "lightBlue";
  }
};

const ActivityDetail: React.FC = () => {
  const navigate = useNavigate();
  const { campaignId, id } = useParams<{ campaignId: string; id: string }>();
  const activityId = id;

  const [activeTab, setActiveTab] = useState<
    "overview" | "participants" | "attachments"
  >("overview");

  const [campaign, setCampaign] = useState<BackendCampaign | null>(null);
  const [activity, setActivity] = useState<BackendActivity | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [participants, setParticipants] = useState<BackendParticipant[]>([]);
  const [participantsLoading, setParticipantsLoading] = useState(false);
  const [participantsError, setParticipantsError] = useState<string | null>(
    null,
  );

  // Join functionality
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);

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
          `/campaign/${campaignId}/activity/${activityId}/`,
        ),
        apiClient.get<BackendCampaign>(`/campaign/${campaignId}/`),
      ]);

      setActivity(aRes.data);
      setCampaign(cRes.data);
    } catch (e) {
      console.error(e);
      setError("Failed to load activity details.");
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
        `/campaign/${campaignId}/activity/${activityId}/participants/`,
      );
      setParticipants(res.data);
    } catch (e) {
      console.error(e);
      setParticipantsError("Failed to load participants.");
    } finally {
      setParticipantsLoading(false);
    }
  }, [campaignId, activityId]);

  const checkIfUserJoined = useCallback(async () => {
    if (!campaignId || !activityId) return;

    try {
      const res = await apiClient.get<{ is_joined: boolean }>(
        `/campaign/${campaignId}/activity/${activityId}/check-joined/`,
      );
      setJoined(res.data.is_joined);
    } catch (e) {
      console.error("Failed to check join status:", e);
      setJoined(false);
    }
  }, [campaignId, activityId]);

  useEffect(() => {
    fetchDetail();
    checkIfUserJoined();
  }, [campaignId, activityId, fetchDetail, checkIfUserJoined]);

  // ==============
  // Fetch participants when tab changes
  // ==============
  useEffect(() => {
    if (activeTab !== "participants") return;
    fetchParticipants();
  }, [activeTab, campaignId, activityId, fetchParticipants]);

  const ui = useMemo(() => {
    if (!activity || !campaign) return null;

    const locationName = getProvinceName(String(campaign.region_id));

    const creatorName = activity.creator_name || "Unknown";
    const creatorAvatar = creatorName.charAt(0).toUpperCase();

    const currentParticipants =
      activity.current_participants ?? activity.participants_count ?? 0;

    const mappedParticipants = participants.map((p) => {
      const name = p.user_name || `User ${String(p.user_id).slice(0, 6)}`;
      const email = p.user_email || "—";
      return {
        id: p.id,
        name,
        email,
        joinDate: formatDateToDisplay(p.joined_at),
        status: p.status,
        avatar: name.charAt(0).toUpperCase(),
      };
    });

    return {
      // keep JSX mostly unchanged, but now data is real
      campaignTitle: campaign.title,
      activityTitle: activity.title || "Untitled Activity",
      activityIdLabel: `Activity ID: ${activity.id}`,
      description: activity.description || "",
      location: locationName,
      categoryDisplay: getActivityCategoryDisplay(activity.category),
      categoryClass: getActivityCategoryClassName(activity.category),
      startDate: formatDateToDisplay(activity.start_at),
      endDate: formatDateToDisplay(activity.end_at),
      maxParticipants: activity.max_participants ?? 0,
      currentParticipants,
      createdBy: { name: creatorName, avatar: creatorAvatar },
      createdDate: formatDateToDisplay(activity.created_at),
      status: activity.status,
      tags: [
        {
          name: getActivityCategoryDisplay(activity.category),
          className: getActivityCategoryClassName(activity.category),
        },
        { name: locationName, className: "lightBlue" },
      ],
      participants: mappedParticipants,
      attachments: [] as { id: string; name: string; url: string }[], // BE chưa support => để rỗng
    };
  }, [activity, campaign, participants]);

  const getStatusBadgeClass = (status: string) => {
    // Participant statuses
    if (
      status === "active" ||
      status === "inactive" ||
      status === "completed"
    ) {
      return `${styles.statusBadge} ${styles[status] ?? ""}`;
    }

    // Activity statuses
    if (
      status === "planned" ||
      status === "open" ||
      status === "in_progress" ||
      status === "cancelled" ||
      status === "completed"
    ) {
      return `${styles.statusBadge} ${styles[status] ?? ""}`;
    }

    return styles.statusBadge;
  };

  const getStatusLabel = (status: string) => {
    // participant
    if (status === "active") return "Active";
    if (status === "inactive") return "Inactive";
    if (status === "completed") return "Completed";

    // activity
    if (status === "planned") return "Planned";
    if (status === "open") return "Open";
    if (status === "in_progress") return "In Progress";
    if (status === "cancelled") return "Cancelled";

    return status;
  };

  const handleJoin = async () => {
    if (!campaignId || !activityId) return;

    try {
      setJoinLoading(true);
      setJoinError(null);

      await apiClient.post(
        `/campaign/${campaignId}/activity/${activityId}/participants/create/`,
        { description: "" },
      );

      // Refresh join status from API
      await checkIfUserJoined();
      // Refresh activity detail to update participant count
      await fetchDetail();
      setActiveTab("participants");
    } catch (e: unknown) {
      const error = e as {
        response?: {
          status: number;
          data?: { error?: string; detail?: string };
        };
      };
      const httpStatus = error?.response?.status;
      const serverMsg =
        error?.response?.data?.error || error?.response?.data?.detail || "";

      if (httpStatus === 401) {
        setJoinError("Please login to join this activity.");
        return;
      }
      if (
        httpStatus === 400 &&
        String(serverMsg).toLowerCase().includes("already")
      ) {
        // User already joined, refresh status and details
        await checkIfUserJoined();
        await fetchDetail();
        setActiveTab("participants");
        return;
      }

      setJoinError(String(serverMsg) || "Failed to join activity.");
    } finally {
      setJoinLoading(false);
    }
  };

  const handleBack = () => {
    navigate(`/campaign/${campaignId}`);
  };

  if (loading) {
    return (
      <div style={{ padding: "32px", textAlign: "center", color: "#909090" }}>
        <p>Loading activity details...</p>
      </div>
    );
  }

  if (error || !ui) {
    return (
      <div style={{ padding: "32px", textAlign: "center", color: "#909090" }}>
        <p>{error ?? "Activity not found."}</p>
        <button
          onClick={handleBack}
          style={{ marginTop: 16, padding: "8px 16px", cursor: "pointer" }}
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
            <h2 className={styles.campaignTitleDetail}>{ui.campaignTitle}</h2>
            <div className={styles.campaignMeta}>
              <span className={getStatusBadgeClass(ui.status)}>
                {getStatusLabel(ui.status)}
              </span>

              {/* Join Button or Tag */}
              {joined ? (
                <div className={`${styles.joinedTag} ${styles.status_open}`}>
                  ✓ Joined
                </div>
              ) : ui.currentParticipants >= ui.maxParticipants ? (
                <div className={`${styles.fullTag}`}>Full</div>
              ) : (
                <button
                  type="button"
                  className={styles.joinBtn}
                  onClick={handleJoin}
                  disabled={joinLoading}
                  title="Click to join this activity"
                >
                  {joinLoading ? "Joining..." : "Join"}
                </button>
              )}
            </div>
          </div>

          {joinError && <div className={styles.joinError}>{joinError}</div>}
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
                <div className={styles.creatorAvatarDetail}>
                  {ui.createdBy.avatar}
                </div>
                <span>Created by: {ui.createdBy.name}</span>
                <span className={styles.divider}>•</span>
                <span>{ui.createdDate}</span>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className={styles.tagsSection}>
            {ui.tags.map(
              (tag: { name: string; className: string }, idx: number) => (
                <div
                  key={idx}
                  className={`${styles.filterTag} ${styles[tag.className]}`}
                >
                  {tag.name}
                </div>
              ),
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
              <span className={styles.statLabel}>Total Participants</span>
              <span className={styles.statValue}>{ui.currentParticipants}</span>
            </div>
            <span className={styles.statMax}>/{ui.maxParticipants}</span>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>
              <LocationOnIcon />
            </div>
            <div className={styles.statContent}>
              <span className={styles.statLabel}>Location</span>
              <span className={styles.statValue}>{ui.location}</span>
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
              <span className={styles.statValue}>{ui.categoryDisplay}</span>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className={styles.tabsNavigation}>
          <button
            className={`${styles.tabBtn} ${activeTab === "overview" ? styles.active : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            Overview
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === "participants" ? styles.active : ""}`}
            onClick={() => setActiveTab("participants")}
          >
            Participants ({ui.currentParticipants})
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === "attachments" ? styles.active : ""}`}
            onClick={() => setActiveTab("attachments")}
          >
            Attachments ({ui.attachments.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className={styles.tabContent}>
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className={styles.overviewContent}>
              <div className={styles.descriptionSection}>
                <h3 className={styles.sectionTitle}>Description</h3>
                <p className={styles.descriptionText}>{ui.description}</p>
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
          {activeTab === "participants" && (
            <div className={styles.participantsContent}>
              <div className={styles.participantsHeader}>
                <h3 className={styles.sectionTitle}>
                  Participants ({ui.currentParticipants}/{ui.maxParticipants})
                </h3>
              </div>

              {participantsLoading && (
                <div style={{ color: "#909090" }}>Loading participants...</div>
              )}
              {participantsError && (
                <div style={{ color: "#e74c3c" }}>{participantsError}</div>
              )}

              <div className={styles.participantsList}>
                {ui.participants.map(
                  (participant: {
                    id: string;
                    name: string;
                    email: string;
                    joinDate: string;
                    status: string;
                    avatar: string;
                  }) => (
                    <div
                      key={participant.id}
                      className={styles.participantCard}
                    >
                      <div className={styles.participantAvatar}>
                        {participant.avatar}
                      </div>
                      <div className={styles.participantInfo}>
                        <div className={styles.participantName}>
                          {participant.name}
                        </div>
                        <div className={styles.participantEmail}>
                          {participant.email}
                        </div>
                        <div className={styles.participantMeta}>
                          <span>Joined: {participant.joinDate}</span>
                        </div>
                      </div>
                      <div className={styles.participantStatus}>
                        <span
                          className={getStatusBadgeClass(participant.status)}
                        >
                          {getStatusLabel(participant.status)}
                        </span>
                      </div>

                      {/* TODO: chỉ enable khi có quyền + BE support delete */}
                      <button
                        className={styles.participantActionBtn}
                        disabled
                        title="Coming soon"
                      >
                        <DeleteIcon sx={{ fontSize: 18 }} />
                      </button>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Attachments Tab */}
          {activeTab === "attachments" && (
            <div className={styles.attachmentsContent}>
              <div className={styles.attachmentsHeader}>
                <h3 className={styles.sectionTitle}>Attachments (0)</h3>
              </div>

              <div style={{ color: "#909090" }}>Coming soon.</div>

              <div className={styles.attachmentsList}>
                <div className={styles.attachmentCard} style={{ opacity: 0.6 }}>
                  <div className={styles.attachmentIcon}>
                    <AttachFileIcon />
                  </div>
                  <div className={styles.attachmentInfo}>
                    <div className={styles.attachmentName}>No attachments</div>
                    <div className={styles.attachmentMeta}>—</div>
                  </div>
                  <button className={styles.downloadBtn} disabled>
                    <DownloadIcon sx={{ fontSize: 20 }} />
                    Download
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivityDetail;
