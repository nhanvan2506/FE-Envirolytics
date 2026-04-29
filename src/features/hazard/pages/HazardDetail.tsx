import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiAlertTriangle, FiActivity, FiCalendar, FiArrowLeft } from "react-icons/fi";
import styles from "./HazardDetail.module.css";
import { getHazards } from "../../../features/forecast/hazards";
import type {HazardAlertPayload} from "../../../features/forecast/hazards";
import { getSolutions } from "../../forecast/pages/solutions";
import type {
  SolutionMetric,
  SolutionsResponse,
} from "../../forecast/pages/solutions";

const metricByHazardType: Record<HazardAlertPayload["type"], SolutionMetric> = {
  Temperature: "temperature",
  "Air Quality": "air_quality",
};

const formatTimestamp = (value: string) =>
  new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const HazardDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [data, setData] = useState<HazardAlertPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [solutions, setSolutions] = useState<SolutionsResponse | null>(null);
  const [solutionsLoading, setSolutionsLoading] = useState(false);
  const [solutionsError, setSolutionsError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHazardDetail = async () => {
      try {
        const hazards = await getHazards();
        const found = hazards.find((h) => h.id === id) ?? null;
        setData(found);

        if (found) {
          setSolutionsLoading(true);
          setSolutionsError(null);

          try {
            const result = await getSolutions({
              province: found.province,
              forecast_time: found.timestamp,
              metric: metricByHazardType[found.type],
              alert_value: found.alert_value,
              severity: found.severity,
              description: found.description,
              type: found.type,
            });
            setSolutions(result);
          } catch (error) {
            console.error("Failed to fetch hazard solutions:", error);
            setSolutions(null);
            setSolutionsError("Unable to load recommended solutions for this warning right now.");
          } finally {
            setSolutionsLoading(false);
          }
        } else {
          setSolutions(null);
        }
      } catch (error) {
        console.error("Failed to fetch hazard detail:", error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchHazardDetail();
    }
  }, [id]);

  if (loading) {
    return <div className={styles.container}>Loading...</div>;
  }

  if (!data) {
    return <div className={styles.container}>No hazard detail found.</div>;
  }

  return (
    <div className={styles.container}>
      {/* Header Section */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => navigate("/forecast")}>
          <FiArrowLeft size={18} />
          <span>Back to Forecast</span>
        </button>

        <div className={styles.titleSection}>
          <h1 className={styles.title}>{data.type} Alert</h1>
          <div className={styles.badgeGroup}>
            <span className={styles.typeBadge}>{data.type}</span>
            <span
              className={`${styles.statusBadge} ${
                data.severity === "Critical" ? styles.statusCritical : styles.statusWarning
              }`}
            >
              {data.severity}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>
            <FiAlertTriangle size={24} />
          </div>
          <div className={styles.kpiContent}>
            <p className={styles.kpiLabel}>Alert Value</p>
            <p className={styles.kpiValue}>{data.alert_value}</p>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>
            <FiActivity size={24} />
          </div>
          <div className={styles.kpiContent}>
            <p className={styles.kpiLabel}>Province</p>
            <p className={styles.kpiValue}>{data.province}</p>
          </div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiIcon}>
            <FiCalendar size={24} />
          </div>
          <div className={styles.kpiContent}>
            <p className={styles.kpiLabel}>Date</p>
            <p className={styles.kpiValue}>{data.date}</p>
          </div>
        </div>
      </div>

      {/* Description Section */}
      <div className={styles.descriptionSection}>
        <h2 className={styles.sectionTitle}>Overview</h2>
        <p className={styles.description}>{data.description}</p>
      </div>

      {/* Timestamp */}
      <div className={styles.descriptionSection}>
        <h2 className={styles.sectionTitle}>Timestamp</h2>
        <p className={styles.description}>{formatTimestamp(data.timestamp)}</p>
      </div>

      <div className={styles.descriptionSection}>
        <h2 className={styles.sectionTitle}>Recommended Solutions</h2>

        {solutionsLoading ? (
          <p className={styles.description}>Loading solutions...</p>
        ) : null}

        {!solutionsLoading && solutionsError ? (
          <p className={styles.description}>{solutionsError}</p>
        ) : null}

        {!solutionsLoading && !solutionsError && solutions ? (
          <div className={styles.solutionsPanel}>
            <div className={styles.solutionSummary}>
              <p className={styles.solutionMeta}>
                Generated for {solutions.province} at {formatTimestamp(solutions.forecast_time)}
              </p>
              <p className={styles.solutionMeta}>
                Alert value: {solutions.value}
                {solutions.unit}
              </p>
            </div>

          <div className={styles.solutionList}>
            {solutions.solutions.map((solution, index) => (
              <article
                key={`${index}-${solution.action}`}
                className={styles.solutionCard}
              >
                <div className={styles.solutionIndex}>
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className={styles.solutionContent}>
                  <p className={styles.solutionText}>{solution.action}</p>
                  <p className={styles.solutionSummary}>
                    {solution.impact}
                  </p>
                  <button
                    type="button"
                    className={styles.solutionButton}
                    onClick={() =>
                      navigate(`/hazard-detail/${id}/solution/${index}`, {
                        state: {
                          solution,
                          alertData: data,
                          solutionsMeta: {
                            province: solutions.province,
                            forecast_time: solutions.forecast_time,
                            value: solutions.value,
                            unit: solutions.unit,
                            metric: solutions.metric,
                            weather: solutions.weather,
                          },
                        },
                      })
                    }
                  >
                    View details
                  </button>
                </div>
              </article>
            ))}
          </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default HazardDetail;
