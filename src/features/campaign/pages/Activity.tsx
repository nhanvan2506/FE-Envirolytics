import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./Activity.module.css";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import DownloadIcon from "@mui/icons-material/Download";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import type { Dayjs } from "dayjs";

dayjs.extend(customParseFormat);

interface ActivityItem {
  id: number;
  name: string;
  activityId: string;
  createdBy: {
    name: string;
    avatar: string;
  };
  location: string;
  category: string;
  maxParticipants: number;
  currentParticipants: number;
  timeRange: string;
  description: string;
  tags: {
    name: string;
    className: string;
  }[];
}

interface Attachment {
  id: number;
  name: string;
  size: string;
  uploadDate: string;
  uploadedBy: string;
  type: string;
}

interface CampaignDetail {
  id: number;
  title: string;
  createdBy: {
    name: string;
    avatar: string;
  };
  location: string;
  category: string;
  timeRange: string;
  description: string;
  tags: {
    name: string;
    className: string;
  }[];
  attachments: Attachment[];
  activities: ActivityItem[];
}

const parseActivityRange = (range: string) => {
  const [startStr, endStr] = range.split(" - ");
  const [sd, sm, sy] = startStr.split("/").map(Number);
  const [ed, em, ey] = endStr.split("/").map(Number);

  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);

  return { start, end };
};

const Activity: React.FC = () => {
  const navigate = useNavigate();
  const { campaignId } = useParams<{ campaignId: string }>();
  const [sortBy, setSortBy] = useState<"newest" | "hottest" | "your">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("City");
  const [fromFilter, setFromFilter] = useState<Dayjs | undefined>(undefined);
  const [toFilter, setToFilter] = useState<Dayjs | undefined>(undefined);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Mock campaign data - in production, fetch from API using campaignId
  const campaignData: CampaignDetail = {
    id: 1,
    title:
      "Campaign for serving free rice meals to the needy in HCM City (Campaign ID:1)",
    createdBy: {
      name: "Admin 123",
      avatar: "A",
    },
    location: "Ho Chi Minh City",
    category: "Community Support",
    timeRange: "12/02/2024 - 28/02/2024",
    description:
      "A community-driven effort to provide free, nutritious rice meals to vulnerable individuals, promoting care and solidarity across the city.",
    tags: [
      { name: "Community Support", className: "orange" },
      { name: "Ho Chi Minh City", className: "lightBlue" },
    ],
    attachments: [
      {
        id: 1,
        name: "Campaign_Plan.pdf",
        size: "2.5 MB",
        uploadDate: "01/02/2024",
        uploadedBy: "Admin 123",
        type: "PDF",
      },
      {
        id: 2,
        name: "Budget_Report.xlsx",
        size: "1.2 MB",
        uploadDate: "05/02/2024",
        uploadedBy: "Admin 123",
        type: "EXCEL",
      },
    ],
    activities: [
      {
        id: 1,
        name: "Activity for cooking the rice",
        activityId: "Activity ID:1",
        createdBy: {
          name: "Admin 123",
          avatar: "A",
        },
        location: "Ho Chi Minh City",
        category: "Community Support",
        maxParticipants: 50,
        currentParticipants: 35,
        timeRange: "12/02/2024 - 28/02/2024",
        description:
          "An activity focused on preparing and cooking rice meals to provide nutritious food for vulnerable individuals in the community.",
        tags: [
          { name: "Community Support", className: "orange" },
          { name: "Ho Chi Minh City", className: "lightBlue" },
        ],
      },
      {
        id: 2,
        name: "Activity for distributing meals",
        activityId: "Activity ID:2",
        createdBy: {
          name: "Admin 123",
          avatar: "A",
        },
        location: "Ho Chi Minh City",
        category: "Community Support",
        maxParticipants: 30,
        currentParticipants: 25,
        timeRange: "15/02/2024 - 25/02/2024",
        description:
          "Distribution of prepared meals to community members in need across various locations in Ho Chi Minh City.",
        tags: [
          { name: "Community Support", className: "orange" },
          { name: "Ho Chi Minh City", className: "lightBlue" },
        ],
      },
      {
        id: 3,
        name: "Activity for feedback collection",
        activityId: "Activity ID:3",
        createdBy: {
          name: "Admin 123",
          avatar: "A",
        },
        location: "Ho Chi Minh City",
        category: "Community Support",
        maxParticipants: 20,
        currentParticipants: 18,
        timeRange: "28/02/2024 - 28/02/2024",
        description:
          "Gathering feedback from participants and beneficiaries to improve future campaigns and community initiatives.",
        tags: [
          { name: "Community Support", className: "orange" },
          { name: "Ho Chi Minh City", className: "lightBlue" },
        ],
      },
    ],
  };

  const filteredActivities = useMemo(() => {
    const fromDate = fromFilter ? fromFilter.toDate() : null;
    const toDate = toFilter ? toFilter.toDate() : null;
    const query = searchQuery.trim().toLowerCase();

    const result = campaignData.activities
      .filter((activity) => {
        // Search filter
        if (query) {
          const inName = activity.name.toLowerCase().includes(query);
          const inDesc = activity.description.toLowerCase().includes(query);
          if (!inName && !inDesc) return false;
        }

        // Location filter
        if (locationFilter !== "City" && activity.location !== locationFilter) {
          return false;
        }

        // Category filter
        if (
          selectedCategories.length > 0 &&
          !selectedCategories.includes(activity.category)
        ) {
          return false;
        }

        // Time range filter (check overlap)
        if (fromDate || toDate) {
          const { start, end } = parseActivityRange(activity.timeRange);

          if (fromDate && end < fromDate) return false;
          if (toDate && start > toDate) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          const aDate = parseActivityRange(a.timeRange).start;
          const bDate = parseActivityRange(b.timeRange).start;
          return bDate.getTime() - aDate.getTime();
        }

        if (sortBy === "hottest") {
          return b.currentParticipants - a.currentParticipants;
        }

        if (sortBy === "your") {
          const yourName = "Admin 123";
          const aIsYours = a.createdBy.name === yourName;
          const bIsYours = b.createdBy.name === yourName;

          if (aIsYours !== bIsYours) {
            return aIsYours ? -1 : 1;
          }
        }

        return 0;
      });

    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sortBy,
    searchQuery,
    locationFilter,
    fromFilter,
    toFilter,
    selectedCategories,
  ]);

  const totalParticipants = campaignData.activities.reduce(
    (sum, activity) => sum + activity.currentParticipants,
    0,
  );

  const handleBack = () => {
    navigate("/campaign");
  };

  const handleViewActivity = (activityId: number) => {
    navigate(`/campaign/${campaignId}/activity/${activityId}`);
  };

  const handleCreateActivity = () => {
    navigate(`/campaign/${campaignId}/activity/create`);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className={styles["activityContainer"]}>
        <div className={styles["activityMain"]}>
          {/* Header */}
          <div className={styles["headerTop"]}>
            <button className={styles["backBtn"]} onClick={handleBack}>
              <ArrowBackIcon sx={{ fontSize: 20 }} />
              <span>Back</span>
            </button>
            <h1 className={styles["headerTitle"]}>Campaign Details</h1>
          </div>

          {/* Campaign Info Section */}
          <div className={styles["campaignInfoSection"]}>
            <div className={styles["campaignInfoHeader"]}>
              <div className={styles["campaignInfoTitleSection"]}>
                <h2 className={styles["campaignInfoTitle"]}>
                  {campaignData.title}
                </h2>
                <div className={styles["campaignInfoMeta"]}>
                  <div className={styles["creatorAvatar"]}>
                    {campaignData.createdBy.avatar}
                  </div>
                  <span>Created by: {campaignData.createdBy.name}</span>
                  <span>•</span>
                  <span>{campaignData.timeRange}</span>
                </div>
              </div>
              <div className={styles["campaignInfoTags"]}>
                {campaignData.tags.map((tag, idx) => (
                  <div
                    key={idx}
                    className={`${styles["filterTag"]} ${styles[tag.className]}`}
                  >
                    {tag.name}
                  </div>
                ))}
              </div>
            </div>

            <div className={styles["campaignDescriptionSection"]}>
              <h3 className={styles["sectionTitle"]}>Description</h3>
              <p className={styles["campaignDescriptionText"]}>
                {campaignData.description}
              </p>
            </div>

            <div className={styles["campaignStats"]}>
              <div className={styles["statItem"]}>
                <span className={styles["statLabel"]}>Total Activities</span>
                <span className={styles["statValue"]}>
                  {campaignData.activities.length}
                </span>
              </div>
              <div className={styles["statItem"]}>
                <span className={styles["statLabel"]}>Total Participants</span>
                <span className={styles["statValue"]}>{totalParticipants}</span>
              </div>
              <div className={styles["statItem"]}>
                <span className={styles["statLabel"]}>Location</span>
                <span className={styles["statValue"]}>
                  {campaignData.location}
                </span>
              </div>
              <div className={styles["statItem"]}>
                <span className={styles["statLabel"]}>Category</span>
                <span className={styles["statValue"]}>
                  {campaignData.category}
                </span>
              </div>
            </div>

            {campaignData.attachments.length > 0 && (
              <div className={styles["campaignAttachmentsSection"]}>
                <h3 className={styles["sectionTitle"]}>Attachments</h3>
                {campaignData.attachments.map((attachment) => (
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
            )}
          </div>

          {/* Activities Section Header */}
          <div className={styles["activitiesSectionHeader"]}>
            <h2 className={styles["headerTitle"]}>Activities List</h2>
            <button
              className={styles["viewActivityBtn"]}
              onClick={handleCreateActivity}
            >
              + Create Activity
            </button>
          </div>

          {/* Search and Filters Container */}
          <div className={styles["searchFiltersContainer"]}>
            <div className={styles["searchBar"]}>
              <SearchOutlinedIcon className={styles["searchIcon"]} />
              <input
                type="text"
                placeholder="Search activities by keyword"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button className={styles["searchBtn"]}>
                <SearchOutlinedIcon sx={{ fontSize: 16 }} />
                Search
              </button>
            </div>

            <div className={styles["filtersRow"]}>
              <div className={styles["filterGroup"]}>
                <LocationOnOutlinedIcon className={styles["filterIconMui"]} />
                <span className={styles["filterLabel"]}>Location:</span>
                <select
                  className={styles["filterDropdown"]}
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                >
                  <option>City</option>
                  <option>Ho Chi Minh City</option>
                  <option>Da Nang</option>
                  <option>Ha Noi</option>
                </select>
              </div>

              <span
                className={styles["filterLabel"]}
                style={{ marginLeft: "16px", marginBottom: "0" }}
              >
                Time Range
              </span>

              <div
                className={styles["filterGroup"]}
                style={{ marginLeft: "0" }}
              >
                <span
                  className={styles["filterLabel"]}
                  style={{ marginLeft: "0", marginRight: "8px" }}
                >
                  From
                </span>
                <DatePicker
                  value={fromFilter}
                  onChange={(date) => setFromFilter(date ?? undefined)}
                  slotProps={{
                    textField: {
                      size: "small",
                      placeholder: "DD/MM/YYYY",
                      className: styles["datePickerInput"],
                    },
                  }}
                />
              </div>

              <span
                className={styles["filterLabel"]}
                style={{
                  marginLeft: "8px",
                  marginRight: "8px",
                  marginBottom: "0",
                }}
              >
                To
              </span>

              <div
                className={styles["filterGroup"]}
                style={{ marginLeft: "0" }}
              >
                <DatePicker
                  value={toFilter}
                  onChange={(date) => setToFilter(date ?? undefined)}
                  slotProps={{
                    textField: {
                      size: "small",
                      placeholder: "DD/MM/YYYY",
                      className: styles["datePickerInput"],
                    },
                  }}
                />
              </div>

              <div
                className={styles["filterGroup"]}
                style={{ marginLeft: "auto" }}
              >
                <CategoryOutlinedIcon className={styles["filterIconMui"]} />
                <span className={styles["filterLabel"]}>Category</span>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {["Community Support", "Charity", "Environment"].map(
                    (category) => (
                      <button
                        key={category}
                        className={`${styles["filterTag"]} ${
                          selectedCategories.includes(category)
                            ? styles["active"]
                            : ""
                        }`}
                        onClick={() => {
                          setSelectedCategories((prev) =>
                            prev.includes(category)
                              ? prev.filter((c) => c !== category)
                              : [...prev, category],
                          );
                        }}
                      >
                        {category}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Sort By Section */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              alignItems: "center",
              marginBottom: "8px",
            }}
          >
            <span
              style={{
                fontSize: "13px",
                fontWeight: "600",
                color: "#505050",
                fontFamily: '"Inter", sans-serif',
              }}
            >
              Sort by
            </span>
            <button
              className={
                sortBy === "newest"
                  ? `${styles["filterTag"]} ${styles["active"]}`
                  : styles["filterTag"]
              }
              onClick={() => setSortBy("newest")}
            >
              Newest
            </button>
            <button
              className={
                sortBy === "hottest"
                  ? `${styles["filterTag"]} ${styles["active"]}`
                  : styles["filterTag"]
              }
              onClick={() => setSortBy("hottest")}
            >
              Most Active
            </button>
            <button
              className={
                sortBy === "your"
                  ? `${styles["filterTag"]} ${styles["active"]}`
                  : styles["filterTag"]
              }
              onClick={() => setSortBy("your")}
            >
              Your Activities
            </button>
          </div>

          {/* Activities List */}
          <div className={styles["activitiesList"]}>
            {filteredActivities.length > 0 ? (
              filteredActivities.map((activity) => (
                <div key={activity.id} className={styles["activityCard"]}>
                  <div className={styles["campaignTitleRow"]}>
                    <h3 className={styles["campaignTitle"]}>
                      {campaignData.title}
                    </h3>
                  </div>

                  <div className={styles["activityCardHeader"]}>
                    <div className={styles["activityTitleSection"]}>
                      <h3 className={styles["activityTitle"]}>
                        {activity.name} ({activity.activityId})
                      </h3>
                      <div className={styles["activityMeta"]}>
                        <div className={styles["creatorAvatar"]}>
                          {activity.createdBy.avatar}
                        </div>
                        <span>Created by: {activity.createdBy.name}</span>
                        <span>•</span>
                        <div className={styles["detailItem"]}>
                          <span
                            className={`${styles["detailValue"]} ${styles["dateValue"]}`}
                          >
                            {activity.timeRange}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles["activityTags"]}>
                      {activity.tags.map((tag, idx) => (
                        <div
                          key={idx}
                          className={`${styles["filterTag"]} ${styles[tag.className]}`}
                        >
                          {tag.name}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={styles["activityDetails"]}>
                    <div className={styles["detailItem"]}>
                      <span className={styles["detailLabel"]}>
                        {activity.currentParticipants}/
                        {activity.maxParticipants} Participants
                      </span>
                    </div>
                  </div>

                  <p className={styles["activityDescription"]}>
                    {activity.description}
                  </p>

                  <div className={styles["activityActions"]}>
                    <button
                      className={styles["viewActivityBtn"]}
                      onClick={() => handleViewActivity(activity.id)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  textAlign: "center",
                  padding: "32px",
                  color: "#909090",
                }}
              >
                <p>No activities found matching your criteria.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
};

export default Activity;
