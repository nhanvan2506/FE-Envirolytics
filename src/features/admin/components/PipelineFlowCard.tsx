import React from 'react';
import type { AdminDashboardPipelineEntry } from '../../../types/adminDashboard';
import {
    formatDateTime,
    formatNumber,
    getServiceLabel,
    getStatusLabel,
    toTitleCase,
} from '../pages/adminDashboardPageUtils';
import sharedStyles from './AdminShared.module.css';
import FreshnessIndicator from './FreshnessIndicator';
import IngestionMetrics from './IngestionMetrics';
import StatusBadge from './StatusBadge';

interface PipelineFlowCardProps {
    pipeline: AdminDashboardPipelineEntry;
}

const formatMetricValue = (value: string | number | boolean | null): string => {
    if (typeof value === 'number') {
        return formatNumber(value);
    }

    if (typeof value === 'boolean') {
        return value ? 'Yes' : 'No';
    }

    return value ?? 'Unavailable';
};

const PipelineFlowCard: React.FC<PipelineFlowCardProps> = ({ pipeline }) => {
    const issueMessages = [
        ...pipeline.issues.errors.map((issue) => issue.message),
        ...pipeline.issues.warnings.map((issue) => issue.message),
    ];
    const availableMetricCount = pipeline.observed_metrics.filter(
        (metric) => metric.availability === 'available'
    ).length;

    return (
        <article className={sharedStyles.pipelineFlowCard}>
            <div className={sharedStyles.pipelineFlowHeader}>
                <div>
                    <span className={sharedStyles.panelEyebrow}>
                        {getServiceLabel(pipeline.service_name)} data flow
                    </span>
                    <h3>{pipeline.pipeline_name}</h3>
                    <p>{pipeline.description}</p>
                </div>
                <StatusBadge status={pipeline.data_freshness.status} />
            </div>

            <ol className={sharedStyles.pipelineStageList}>
                {pipeline.pipeline_stages.map((stage, index) => (
                    <li
                        key={`${pipeline.pipeline_key}-${stage.stage_key}`}
                        className={sharedStyles.pipelineStageItem}
                    >
                        <div className={sharedStyles.pipelineStageNode}>
                            <StatusBadge
                                status={stage.status}
                                label={toTitleCase(stage.stage_type)}
                            />
                            <strong>{stage.stage_label}</strong>
                            <span>{getStatusLabel(stage.status)}</span>
                        </div>
                        {index < pipeline.pipeline_stages.length - 1 ? (
                            <span
                                className={sharedStyles.pipelineStageConnector}
                                aria-hidden="true"
                            >
                                →
                            </span>
                        ) : null}
                    </li>
                ))}
            </ol>

            <div className={sharedStyles.pipelineFlowBody}>
                <FreshnessIndicator freshness={pipeline.data_freshness} />
                <IngestionMetrics
                    ingestion={pipeline.ingestion_summary}
                    quality={pipeline.quality_summary}
                />
            </div>

            <div className={sharedStyles.pipelineSectionBlock}>
                <div className={sharedStyles.pipelinePanelHeader}>
                    <div>
                        <span className={sharedStyles.panelEyebrow}>
                            Observed data metrics
                        </span>
                        <strong>
                            {availableMetricCount}/
                            {pipeline.observed_metrics.length} available
                        </strong>
                    </div>
                    <StatusBadge status={pipeline.telemetry.status} />
                </div>
                <div className={sharedStyles.pipelineMetricGrid}>
                    {pipeline.observed_metrics.map((metric) => (
                        <div
                            key={`${pipeline.pipeline_key}-${metric.key}`}
                            className={sharedStyles.pipelineMetricCard}
                        >
                            <span>{metric.label}</span>
                            <strong>{formatMetricValue(metric.value)}</strong>
                            <small>{getStatusLabel(metric.availability)}</small>
                        </div>
                    ))}
                </div>
            </div>

            <div className={sharedStyles.pipelineFlowFooter}>
                <span>Source: {getServiceLabel(pipeline.service_name)}</span>
                <span>
                    Last sync:{' '}
                    {formatDateTime(pipeline.data_freshness.last_sync_at)}
                </span>
                <span>
                    Control plane:{' '}
                    {getStatusLabel(pipeline.control_plane.status)}
                </span>
            </div>

            {pipeline.control_plane.reason ? (
                <p className={sharedStyles.pipelineNote}>
                    {pipeline.control_plane.reason}
                </p>
            ) : null}

            {issueMessages.length > 0 ? (
                <p className={sharedStyles.pipelineNote}>
                    {issueMessages.join(' • ')}
                </p>
            ) : null}
        </article>
    );
};

export default PipelineFlowCard;
