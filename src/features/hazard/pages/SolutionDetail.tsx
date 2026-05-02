import React from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import styles from "./SolutionDetail.module.css";
import type { HazardAlertPayload } from "../../forecast/hazards";
import type { SolutionItem, SolutionsResponse } from "../../forecast/pages/solutions";

interface SolutionDetailState {
  solution: SolutionItem;
  alertData: HazardAlertPayload;
  solutionsMeta: {
    province: string;
    forecast_time: string;
    value: number;
    unit: string;
    metric: SolutionsResponse["metric"];
    weather: SolutionsResponse["weather"];
  };
}

const formatTimestamp = (value: string) =>
  new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const isValidReferenceUrl = (value?: string) =>
  Boolean(value && /^https?:\/\//i.test(value));

const SolutionDetail: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const state = location.state as SolutionDetailState | null;

  if (!state?.solution || !state?.alertData || !state?.solutionsMeta) {
    return (
      <div className={styles.container}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate(id ? `/hazard-detail/${id}` : "/forecast")}
        >
          <FiArrowLeft size={18} />
          <span>Back to hazard</span>
        </button>
        <div className={styles.emptyState}>
          <h1 className={styles.title}>Solution details unavailable</h1>
          <p className={styles.description}>
            Open this page from the recommended solutions list to view the full recommendation.
          </p>
        </div>
      </div>
    );
  }

  const { solution, alertData, solutionsMeta } = state;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.backBtn}
          onClick={() => navigate(`/hazard-detail/${alertData.id}`)}
        >
          <FiArrowLeft size={18} />
          <span>Back to hazard</span>
        </button>

        <div className={styles.titleSection}>
          <h1 className={styles.title}>{solution.action}</h1>
          <div className={styles.badges}>
            <span className={styles.typeBadge}>{alertData.type}</span>
            <span
              className={`${styles.statusBadge} ${
                alertData.severity === "Critical" ? styles.statusCritical : styles.statusWarning
              }`}
            >
              {alertData.severity}
            </span>
            <span className={styles.confidenceBadge}>{solution.confidence}</span>
          </div>
        </div>
      </div>

      <div className={styles.metaGrid}>
        <div className={styles.metaCard}>
          <p className={styles.metaLabel}>Province</p>
          <p className={styles.metaValue}>{solutionsMeta.province}</p>
        </div>
        <div className={styles.metaCard}>
          <p className={styles.metaLabel}>Forecast time</p>
          <p className={styles.metaValue}>{formatTimestamp(solutionsMeta.forecast_time)}</p>
        </div>
        <div className={styles.metaCard}>
          <p className={styles.metaLabel}>Alert value</p>
          <p className={styles.metaValue}>
            {solutionsMeta.value}
            {solutionsMeta.unit}
          </p>
        </div>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Why this recommendation helps</h2>
        <p className={styles.sectionBody}>{solution.impact}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Expected improvement</h2>
        <p className={styles.sectionBody}>{solution.improvement}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Evidence confidence</h2>
        <p className={styles.sectionBody}>{solution.confidence}</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Reference source</h2>
        <p className={styles.sectionBody}>
          {solution.reference}
          {isValidReferenceUrl(solution.reference_url) ? (
            <>
              {" "}
              <a
                href={solution.reference_url}
                target="_blank"
                rel="noreferrer"
              >
                Open source
              </a>
            </>
          ) : null}
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Hazard context</h2>
        <p className={styles.sectionBody}>{alertData.description}</p>
      </section>
    </div>
  );
};

export default SolutionDetail;
