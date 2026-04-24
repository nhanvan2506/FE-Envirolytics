import React from 'react';
import type {
    PipelineIngestionSummary,
    PipelineQualitySummary,
} from '../../../types/adminDashboard';
import {
    formatDateTime,
    formatNumber,
    getStatusLabel,
} from '../pages/adminDashboardPageUtils';
import sharedStyles from './AdminShared.module.css';
import StatusBadge from './StatusBadge';

interface IngestionMetricsProps {
    ingestion: PipelineIngestionSummary;
    quality: PipelineQualitySummary;
}

const formatQualityScore = (
    totalRecords: number | null,
    flaggedRecords: number | null
): string => {
    if (
        typeof totalRecords !== 'number' ||
        totalRecords <= 0 ||
        typeof flaggedRecords !== 'number'
    ) {
        return 'Unavailable';
    }

    const score = Math.max(0, 1 - flaggedRecords / totalRecords);
    return `${(score * 100).toFixed(1)}%`;
};

const IngestionMetrics: React.FC<IngestionMetricsProps> = ({
    ingestion,
    quality,
}) => {
    return (
        <div className={sharedStyles.ingestionPanel}>
            <div className={sharedStyles.pipelinePanelHeader}>
                <div>
                    <span className={sharedStyles.panelEyebrow}>
                        Ingestion & Quality
                    </span>
                    <strong>{getStatusLabel(ingestion.status)}</strong>
                </div>
                <StatusBadge status={quality.status} label="Quality" />
            </div>

            <div className={sharedStyles.pipelineMetricGrid}>
                <div className={sharedStyles.pipelineMetricCard}>
                    <span>Total ingested</span>
                    <strong>
                        {formatNumber(ingestion.total_records_ingested)}
                    </strong>
                </div>
                <div className={sharedStyles.pipelineMetricCard}>
                    <span>Recent success</span>
                    <strong>
                        {formatNumber(ingestion.recent_ingestion_count)}
                    </strong>
                </div>
                <div className={sharedStyles.pipelineMetricCard}>
                    <span>Failed records</span>
                    <strong>
                        {formatNumber(ingestion.recent_failed_record_count)}
                    </strong>
                </div>
                <div className={sharedStyles.pipelineMetricCard}>
                    <span>Quality score</span>
                    <strong>
                        {formatQualityScore(
                            ingestion.total_records_ingested,
                            quality.total_flagged_records
                        )}
                    </strong>
                </div>
            </div>

            <dl className={sharedStyles.compactMetricList}>
                <div>
                    <dt>Window</dt>
                    <dd>
                        {typeof ingestion.activity_window_hours === 'number'
                            ? `${formatNumber(ingestion.activity_window_hours)}h`
                            : 'Unavailable'}
                    </dd>
                </div>
                <div>
                    <dt>Latest job</dt>
                    <dd>{formatDateTime(ingestion.latest_job_at)}</dd>
                </div>
                <div>
                    <dt>Flagged records</dt>
                    <dd>{formatNumber(quality.total_flagged_records)}</dd>
                </div>
                <div>
                    <dt>Missing quality flag</dt>
                    <dd>
                        {formatNumber(quality.records_missing_quality_flag)}
                    </dd>
                </div>
            </dl>
        </div>
    );
};

export default IngestionMetrics;
