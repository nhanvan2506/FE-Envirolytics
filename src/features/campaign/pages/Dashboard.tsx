import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Dashboard.module.css";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import type { Dayjs } from "dayjs";

dayjs.extend(customParseFormat);

interface Campaign {
  id: number;
  title: string;
  createdBy: {
    name: string;
    avatar: string;
  };
  location: string;
  category: string;
  activities: number;
  timeRange: string;
  description: string;
  tags: {
    name: string;
    className: string;
  }[];
}

const parseCampaignRange = (range: string) => {
  const [startStr, endStr] = range.split(" - ");
  const [sd, sm, sy] = startStr.split("/").map(Number);
  const [ed, em, ey] = endStr.split("/").map(Number);

  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);

  return { start, end };
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState<"newest" | "hottest" | "your">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [locationFilter, setLocationFilter] = useState("City");
  const [fromFilter, setFromFilter] = useState<Dayjs | undefined>(undefined);
  const [toFilter, setToFilter] = useState<Dayjs | undefined>(undefined);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const filteredCampaigns = useMemo(() => {
    const campaignsList: Campaign[] = [
      {
        id: 1,
        title:
          "Campaign for serving free rice meals to the needy in HCM City (Campaign ID:1)",
        createdBy: {
          name: "Admin 123",
          avatar: "A",
        },
        location: "Ho Chi Minh City",
        category: "Community Support",
        activities: 5,
        timeRange: "12/02/2024 - 28/02/2024",
        description:
          "A community-driven effort to provide free, nutritious rice meals to vulnerable individuals, promoting care and solidarity across the city.",
        tags: [
          { name: "Community Support", className: "orange" },
          { name: "Ho Chi Minh City", className: "lightBlue" },
        ],
      },
      {
        id: 2,
        title:
          "Campaign for building roads after the storm in Da Nang (Campaign ID:2)",
        createdBy: {
          name: "Admin 123",
          avatar: "A",
        },
        location: "Da Nang",
        category: "Charity",
        activities: 5,
        timeRange: "15/11/2024 - 28/02/2025",
        description:
          "Rebuild and improve roads in Da Nang after the recent storm, ensuring safe transportation, faster recovery, and stronger infrastructure for local residents",
        tags: [
          { name: "Charity", className: "pink" },
          { name: "Da Nang", className: "lightBlue" },
        ],
      },
      {
        id: 3,
        title:
          "Campaign for donating to overcome the consequence of the storm (Campaign ID:3)",
        createdBy: {
          name: "Admin 123",
          avatar: "A",
        },
        location: "Ha Noi",
        category: "Environment",
        activities: 5,
        timeRange: "19/10/2025 - 28/10/2025",
        description:
          "A donation campaign to support communities in recovering from the storm's aftermath, helping rebuild lives, restore infrastructure, and provide essential aid to those most affected.",
        tags: [
          { name: "Environment", className: "green" },
          { name: "Ha Noi", className: "lightBlue" },
        ],
      },
    ];

    const fromDate = fromFilter ? fromFilter.toDate() : null;
    const toDate = toFilter ? toFilter.toDate() : null;
    const query = searchQuery.trim().toLowerCase();

    const result = campaignsList
      .filter((campaign) => {
        // Search filter
        if (query) {
          const inTitle = campaign.title.toLowerCase().includes(query);
          const inDesc = campaign.description.toLowerCase().includes(query);
          if (!inTitle && !inDesc) return false;
        }

        // Location filter
        if (locationFilter !== "City" && campaign.location !== locationFilter) {
          return false;
        }

        // Category filter
        if (
          selectedCategories.length > 0 &&
          !selectedCategories.includes(campaign.category)
        ) {
          return false;
        }

        // Time range filter (check overlap)
        if (fromDate || toDate) {
          const { start, end } = parseCampaignRange(campaign.timeRange);

          if (fromDate && end < fromDate) return false;
          if (toDate && start > toDate) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          const aDate = parseCampaignRange(a.timeRange).start;
          const bDate = parseCampaignRange(b.timeRange).start;
          return bDate.getTime() - aDate.getTime();
        }

        if (sortBy === "hottest") {
          return b.activities - a.activities;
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
  }, [
    sortBy,
    searchQuery,
    locationFilter,
    fromFilter,
    toFilter,
    selectedCategories,
  ]);

  const handleViewCampaign = (campaignId: number) => {
    navigate(`/campaign/${campaignId}`);
  };

  const handleCreateCampaign = () => {
    navigate("/campaign/create");
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className={styles["dashboardContainer"]}>
        <div className={styles["dashboardMain"]}>
          {/* Header */}
          <div className={styles["dashboardHeader"]}>
            <h1 className={styles["headerTitle"]}>Campaigns</h1>
            <button
              className={styles["createBtn"]}
              onClick={handleCreateCampaign}
            >
              + Create Campaign
            </button>
          </div>

          {/* Search and Filters Container */}
          <div className={styles["searchFiltersContainer"]}>
            <div className={styles["searchBar"]}>
              <SearchOutlinedIcon className={styles["searchIcon"]} />
              <input
                type="text"
                placeholder="Search campaigns by name or description..."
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
              Your Campaigns
            </button>
          </div>

          {/* Campaigns List */}
          <div className={styles["campaignsList"]}>
            {filteredCampaigns.length > 0 ? (
              filteredCampaigns.map((campaign) => (
                <div key={campaign.id} className={styles["campaignCard"]}>
                  <div className={styles["campaignCardHeader"]}>
                    <div className={styles["campaignTitleSection"]}>
                      <h3 className={styles["campaignTitle"]}>
                        {campaign.title}
                      </h3>
                      <div className={styles["campaignMeta"]}>
                        <div className={styles["creatorAvatar"]}>
                          {campaign.createdBy.avatar}
                        </div>
                        <span>Created by: {campaign.createdBy.name}</span>
                        <span>•</span>
                        <div className={styles["detailItem"]}>
                          <span
                            className={`${styles["detailValue"]} ${styles["dateValue"]}`}
                          >
                            {campaign.timeRange}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles["campaignTags"]}>
                      {campaign.tags.map((tag, idx) => (
                        <div
                          key={idx}
                          className={`${styles["filterTag"]} ${styles[tag.className]}`}
                        >
                          {tag.name}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={styles["campaignDetails"]}>
                    <div className={styles["detailItem"]}>
                      <span className={styles["detailLabel"]}>
                        {campaign.activities} Activities
                      </span>
                    </div>
                  </div>

                  <p className={styles["campaignDescription"]}>
                    {campaign.description}
                  </p>

                  <div className={styles["campaignActions"]}>
                    <button
                      className={styles["viewCampaignBtn"]}
                      onClick={() => handleViewCampaign(campaign.id)}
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
                <p>No campaigns found matching your criteria.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
};

export default Dashboard;
