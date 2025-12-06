import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./ActivityDetail.module.css";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DownloadIcon from "@mui/icons-material/Download";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import GroupIcon from "@mui/icons-material/Group";
import EventIcon from "@mui/icons-material/Event";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PersonIcon from "@mui/icons-material/Person";
import DeleteIcon from "@mui/icons-material/Delete";

interface Participant {
  id: number;
  name: string;
  email: string;
  joinDate: string;
  status: "active" | "inactive" | "completed";
  avatar: string;
}

interface Attachment {
  id: number;
  name: string;
  size: string;
  uploadDate: string;
  uploadedBy: string;
  type: string;
}

interface ActivityDetailData {
  id: number;
  name: string;
  activityId: string;
  campaignTitle: string;
  description: string;
  location: string;
  category: string;
  startDate: string;
  endDate: string;
  maxParticipants: number;
  currentParticipants: number;
  createdBy: {
    name: string;
    avatar: string;
  };
  createdDate: string;
  status: "ongoing" | "completed" | "upcoming";
  participants: Participant[];
  attachments: Attachment[];
  tags: {
    name: string;
    className: string;
  }[];
}

const ActivityDetail: React.FC = () => {
  const navigate = useNavigate();
  const { campaignId, activityId } = useParams<{
    campaignId: string;
    activityId: string;
  }>();
  void campaignId;
  void activityId;

  const [activeTab, setActiveTab] = useState<
    "overview" | "participants" | "attachments"
  >("overview");

  // Mock data - in production, fetch from API using campaignId and activityId
  const activityData: ActivityDetailData = {
    id: 1,
    name: "Activity for cooking the rice",
    activityId: "Activity ID:1",
    campaignTitle:
      "Campaign for serving free rice meals to the needy in HCM City",
    description:
      "An activity focused on preparing and cooking rice meals to provide nutritious food for vulnerable individuals in the community. This involves coordinating volunteers, sourcing ingredients, and organizing the cooking process to ensure efficiency and quality. Participants will learn about food safety, meal preparation techniques, and community service values.",
    location: "Ho Chi Minh City",
    category: "Community Support",
    startDate: "12/02/2024",
    endDate: "28/02/2024",
    maxParticipants: 50,
    currentParticipants: 35,
    createdBy: {
      name: "Admin 123",
      avatar: "A",
    },
    createdDate: "01/02/2024",
    status: "ongoing",
    tags: [
      { name: "Community Support", className: "orange" },
      { name: "Ho Chi Minh City", className: "lightBlue" },
    ],
    participants: [
      {
        id: 1,
        name: "Nguyen Van A",
        email: "nguyenvana@example.com",
        joinDate: "05/02/2024",
        status: "active",
        avatar: "N",
      },
      {
        id: 2,
        name: "Tran Thi B",
        email: "tranthib@example.com",
        joinDate: "06/02/2024",
        status: "active",
        avatar: "T",
      },
      {
        id: 3,
        name: "Le Van C",
        email: "levanc@example.com",
        joinDate: "07/02/2024",
        status: "active",
        avatar: "L",
      },
      {
        id: 4,
        name: "Pham Thi D",
        email: "phamthid@example.com",
        joinDate: "08/02/2024",
        status: "completed",
        avatar: "P",
      },
      {
        id: 5,
        name: "Hoang Van E",
        email: "hoangvane@example.com",
        joinDate: "09/02/2024",
        status: "inactive",
        avatar: "H",
      },
    ],
    attachments: [
      {
        id: 1,
        name: "Activity_Plan.pdf",
        size: "2.5 MB",
        uploadDate: "01/02/2024",
        uploadedBy: "Admin 123",
        type: "PDF",
      },
      {
        id: 2,
        name: "Volunteer_Guidelines.docx",
        size: "0.8 MB",
        uploadDate: "05/02/2024",
        uploadedBy: "Admin 123",
        type: "WORD",
      },
      {
        id: 3,
        name: "Recipe_Collection.xlsx",
        size: "1.2 MB",
        uploadDate: "10/02/2024",
        uploadedBy: "Coordinator",
        type: "EXCEL",
      },
      {
        id: 4,
        name: "Event_Photos.zip",
        size: "18.5 MB",
        uploadDate: "15/02/2024",
        uploadedBy: "Admin 123",
        type: "ZIP",
      },
    ],
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "active":
        return `${styles["statusBadge"]} ${styles["active"]}`;
      case "completed":
        return `${styles["statusBadge"]} ${styles["completed"]}`;
      case "inactive":
        return `${styles["statusBadge"]} ${styles["inactive"]}`;
      case "ongoing":
        return `${styles["statusBadge"]} ${styles["ongoing"]}`;
      case "upcoming":
        return `${styles["statusBadge"]} ${styles["upcoming"]}`;
      default:
        return styles["statusBadge"];
    }
  };

  const getStatusLabel = (status: string) => {
    const statusLabels: { [key: string]: string } = {
      active: "Active",
      completed: "Completed",
      inactive: "Inactive",
      ongoing: "Ongoing",
      upcoming: "Upcoming",
    };
    return statusLabels[status] || status;
  };

  const handleBack = () => {
    navigate(`/campaign/${campaignId}`);
  };

  return (
    <div className={styles["activityDetailContainer"]}>
      <div className={styles["detailMain"]}>
        {/* Header */}
        <div className={styles["headerTop"]}>
          <button className={styles["backBtn"]} onClick={handleBack}>
            <ArrowBackIcon sx={{ fontSize: 20 }} />
            <span>Back</span>
          </button>
          <h1 className={styles["headerTitle"]}>Activity Details</h1>
        </div>

        {/* Campaign Title Section */}
        <div className={styles["campaignSection"]}>
          <div className={styles["campaignHeaderDetail"]}>
            <h2 className={styles["campaignTitleDetail"]}>
              {activityData.campaignTitle}
            </h2>
            <div className={styles["campaignMeta"]}>
              <span className={getStatusBadgeClass(activityData.status)}>
                {getStatusLabel(activityData.status)}
              </span>
            </div>
          </div>
        </div>

        {/* Activity Title and Basic Info */}
        <div className={styles["activityTitleSection"]}>
          <div className={styles["titleWrapper"]}>
            <h1 className={styles["activityTitleDetail"]}>
              {activityData.name} ({activityData.activityId})
            </h1>
            <div className={styles["activityMetaDetail"]}>
              <div className={styles["metaItem"]}>
                <div className={styles["creatorAvatarDetail"]}>
                  {activityData.createdBy.avatar}
                </div>
                <span>Created by: {activityData.createdBy.name}</span>
                <span className={styles["divider"]}>•</span>
                <span>{activityData.createdDate}</span>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className={styles["tagsSection"]}>
            {activityData.tags.map((tag, idx) => (
              <div
                key={idx}
                className={`${styles["filterTag"]} ${styles[tag.className]}`}
              >
                {tag.name}
              </div>
            ))}
          </div>
        </div>

        {/* Stats Cards */}
        <div className={styles["statsGrid"]}>
          <div className={styles["statCard"]}>
            <div className={styles["statIcon"]}>
              <GroupIcon />
            </div>
            <div className={styles["statContent"]}>
              <span className={styles["statLabel"]}>Total Participants</span>
              <span className={styles["statValue"]}>
                {activityData.currentParticipants}
              </span>
            </div>
            <span className={styles["statMax"]}>
              /{activityData.maxParticipants}
            </span>
          </div>

          <div className={styles["statCard"]}>
            <div className={styles["statIcon"]}>
              <LocationOnIcon />
            </div>
            <div className={styles["statContent"]}>
              <span className={styles["statLabel"]}>Location</span>
              <span className={styles["statValue"]}>
                {activityData.location}
              </span>
            </div>
          </div>

          <div className={styles["statCard"]}>
            <div className={styles["statIcon"]}>
              <EventIcon />
            </div>
            <div className={styles["statContent"]}>
              <span className={styles["statLabel"]}>Duration</span>
              <span className={styles["statValue"]}>
                {activityData.startDate} - {activityData.endDate}
              </span>
            </div>
          </div>

          <div className={styles["statCard"]}>
            <div className={styles["statIcon"]}>
              <PersonIcon />
            </div>
            <div className={styles["statContent"]}>
              <span className={styles["statLabel"]}>Category</span>
              <span className={styles["statValue"]}>
                {activityData.category}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className={styles["tabsNavigation"]}>
          <button
            className={`${styles["tabBtn"]} ${
              activeTab === "overview" ? styles["active"] : ""
            }`}
            onClick={() => setActiveTab("overview")}
          >
            Overview
          </button>
          <button
            className={`${styles["tabBtn"]} ${
              activeTab === "participants" ? styles["active"] : ""
            }`}
            onClick={() => setActiveTab("participants")}
          >
            Participants ({activityData.currentParticipants})
          </button>
          <button
            className={`${styles["tabBtn"]} ${
              activeTab === "attachments" ? styles["active"] : ""
            }`}
            onClick={() => setActiveTab("attachments")}
          >
            Attachments ({activityData.attachments.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className={styles["tabContent"]}>
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className={styles["overviewContent"]}>
              <div className={styles["descriptionSection"]}>
                <h3 className={styles["sectionTitle"]}>Description</h3>
                <p className={styles["descriptionText"]}>
                  {activityData.description}
                </p>
              </div>

              <div className={styles["detailsSection"]}>
                <h3 className={styles["sectionTitle"]}>Activity Details</h3>
                <div className={styles["detailsGrid"]}>
                  <div className={styles["detailItemBox"]}>
                    <span className={styles["detailLabel"]}>Start Date</span>
                    <span className={styles["detailValue"]}>
                      {activityData.startDate}
                    </span>
                  </div>
                  <div className={styles["detailItemBox"]}>
                    <span className={styles["detailLabel"]}>End Date</span>
                    <span className={styles["detailValue"]}>
                      {activityData.endDate}
                    </span>
                  </div>
                  <div className={styles["detailItemBox"]}>
                    <span className={styles["detailLabel"]}>Location</span>
                    <span className={styles["detailValue"]}>
                      {activityData.location}
                    </span>
                  </div>
                  <div className={styles["detailItemBox"]}>
                    <span className={styles["detailLabel"]}>Category</span>
                    <span className={styles["detailValue"]}>
                      {activityData.category}
                    </span>
                  </div>
                  <div className={styles["detailItemBox"]}>
                    <span className={styles["detailLabel"]}>
                      Max Participants
                    </span>
                    <span className={styles["detailValue"]}>
                      {activityData.maxParticipants}
                    </span>
                  </div>
                  <div className={styles["detailItemBox"]}>
                    <span className={styles["detailLabel"]}>
                      Current Participants
                    </span>
                    <span className={styles["detailValue"]}>
                      {activityData.currentParticipants}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Participants Tab */}
          {activeTab === "participants" && (
            <div className={styles["participantsContent"]}>
              <div className={styles["participantsHeader"]}>
                <h3 className={styles["sectionTitle"]}>
                  Participants ({activityData.currentParticipants}/
                  {activityData.maxParticipants})
                </h3>
              </div>

              <div className={styles["participantsList"]}>
                {activityData.participants.map((participant) => (
                  <div
                    key={participant.id}
                    className={styles["participantCard"]}
                  >
                    <div className={styles["participantAvatar"]}>
                      {participant.avatar}
                    </div>
                    <div className={styles["participantInfo"]}>
                      <div className={styles["participantName"]}>
                        {participant.name}
                      </div>
                      <div className={styles["participantEmail"]}>
                        {participant.email}
                      </div>
                      <div className={styles["participantMeta"]}>
                        <span>Joined: {participant.joinDate}</span>
                      </div>
                    </div>
                    <div className={styles["participantStatus"]}>
                      <span className={getStatusBadgeClass(participant.status)}>
                        {getStatusLabel(participant.status)}
                      </span>
                    </div>
                    <button className={styles["participantActionBtn"]}>
                      <DeleteIcon sx={{ fontSize: 18 }} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Attachments Tab */}
          {activeTab === "attachments" && (
            <div className={styles["attachmentsContent"]}>
              <div className={styles["attachmentsHeader"]}>
                <h3 className={styles["sectionTitle"]}>
                  Attachments ({activityData.attachments.length})
                </h3>
              </div>

              <div className={styles["attachmentsList"]}>
                {activityData.attachments.map((attachment) => (
                  <div key={attachment.id} className={styles["attachmentCard"]}>
                    <div className={styles["attachmentIcon"]}>
                      <AttachFileIcon />
                    </div>
                    <div className={styles["attachmentInfo"]}>
                      <div className={styles["attachmentName"]}>
                        {attachment.name}
                      </div>
                      <div className={styles["attachmentMeta"]}>
                        <span>{attachment.type}</span>
                        <span className={styles["divider"]}>•</span>
                        <span>{attachment.size}</span>
                        <span className={styles["divider"]}>•</span>
                        <span>{attachment.uploadDate}</span>
                        <span className={styles["divider"]}>•</span>
                        <span>by {attachment.uploadedBy}</span>
                      </div>
                    </div>
                    <button className={styles["downloadBtn"]}>
                      <DownloadIcon sx={{ fontSize: 20 }} />
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivityDetail;
