import React from 'react';
import type { IconType } from 'react-icons';
import {
    FiChevronDown,
    FiDatabase,
    FiSettings,
    FiUploadCloud,
} from 'react-icons/fi';
import type { AdminDashboardPipelineEntry } from '../../../types/adminDashboard';
import {
    formatDateTime,
    formatNumber,
    formatRelativeTime,
    getServiceLabel,
    getStatusLabel,
    toTitleCase,
} from '../pages/adminDashboardPageUtils';
import { hasMonitoredActivitySemantics } from '../pages/adminPipelineMonitoringUtils';
import sharedStyles from './AdminShared.module.css';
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

const formatDurationSeconds = (value: number | null): string => {
    if (typeof value !== 'number' || Number.isNaN(value) || value < 0) {
        return 'Unavailable';
    }

    if (value < 60) {
        return `${formatNumber(value)} sec`;
    }

    if (value < 3600) {
        return `${formatNumber(Math.round(value / 60))} min`;
    }

    if (value < 86400) {
        return `${formatNumber(Math.round(value / 3600))} hr`;
    }

    return `${formatNumber(Math.round(value / 86400))} day`;
};

const formatWindowHours = (value: number | null): string => {
    if (typeof value !== 'number' || Number.isNaN(value) || value <= 0) {
        return 'Unavailable';
    }

    return `${formatNumber(value)} hr`;
};

const getStageIcon = (stageType: string): IconType => {
    if (stageType === 'source') {
        return FiDatabase;
    }

    if (stageType === 'sink') {
        return FiUploadCloud;
    }

    return FiSettings;
};

const DEFAULT_PIPELINE_STAGES: Array<{
    stage_key: string;
    stage_label: string;
    stage_type: 'source' | 'processor' | 'sink';
}> = [
    {
        stage_key: 'source-unavailable',
        stage_label: 'Source unavailable',
        stage_type: 'source',
    },
    {
        stage_key: 'processor-unavailable',
        stage_label: 'Processor unavailable',
        stage_type: 'processor',
    },
    {
        stage_key: 'sink-unavailable',
        stage_label: 'Sink unavailable',
        stage_type: 'sink',
    },
];

const PipelineFlowCard: React.FC<PipelineFlowCardProps> = ({ pipeline }) => {
    const issueMessages = [
        ...pipeline.issues.errors.map((issue) => issue.message),
        ...pipeline.issues.warnings.map((issue) => issue.message),
    ];
    const availableMetricCount = pipeline.observed_metrics.filter(
        (metric) => metric.availability === 'available'
    ).length;
    const stageNodes =
        pipeline.pipeline_stages.length > 0
            ? pipeline.pipeline_stages
            : DEFAULT_PIPELINE_STAGES;
    const hasStageData = pipeline.pipeline_stages.length > 0;
    const hasMonitoredActivity = hasMonitoredActivitySemantics(pipeline);
    const surfaceMetrics = [
        {
            label: hasMonitoredActivity
                ? 'Source activity'
                : 'Activity tracking',
            value: hasMonitoredActivity
                ? getStatusLabel(pipeline.data_freshness.status)
                : 'Not applicable',
        },
        {
            label: 'Recent ingestion',
            value: formatNumber(
                pipeline.ingestion_summary.recent_ingestion_count
            ),
        },
        {
            label: 'Flagged records',
            value: formatNumber(pipeline.quality_summary.total_flagged_records),
        },
    ];

    return (
        <article className={sharedStyles.pipelineFlowCard}>
            <div className={sharedStyles.pipelineCardSurface}>
                <div className={sharedStyles.pipelineFlowHeader}>
                    <div className={sharedStyles.pipelineTitleBlock}>
                        <h3>{pipeline.pipeline_name}</h3>
                    </div>
                    <StatusBadge status={pipeline.status} />
                </div>

                <div className={sharedStyles.pipelineFlowStageGroup}>
                    <ol className={sharedStyles.pipelineFlowSequence}>
                        {stageNodes.map((stage, index) => {
                            const StageIcon = getStageIcon(stage.stage_type);

                            return (
                                <li
                                    key={`${pipeline.pipeline_key}-${stage.stage_key}`}
                                    className={sharedStyles.pipelineFlowStep}
                                >
                                    <span
                                        className={
                                            sharedStyles.pipelineFlowStepIcon
                                        }
                                    >
                                        <StageIcon />
                                    </span>
                                    <span
                                        className={
                                            sharedStyles.pipelineFlowStepLabel
                                        }
                                    >
                                        {stage.stage_label}
                                    </span>
                                    {index < stageNodes.length - 1 ? (
                                        <span
                                            className={
                                                sharedStyles.pipelineFlowArrow
                                            }
                                            aria-hidden="true"
                                        >
                                            →
                                        </span>
                                    ) : null}
                                </li>
                            );
                        })}
                    </ol>
                    {!hasStageData ? (
                        <p className={sharedStyles.pipelineFlowFallbackNote}>
                            Stage data unavailable for this pipeline.
                        </p>
                    ) : null}
                </div>

                <div className={sharedStyles.pipelineKpiGrid}>
                    {surfaceMetrics.map((metric) => (
                        <div
                            key={`${pipeline.pipeline_key}-${metric.label}`}
                            className={sharedStyles.pipelineKpiCard}
                        >
                            <span className={sharedStyles.pipelineKpiLabel}>
                                {metric.label}
                            </span>
                            <strong className={sharedStyles.pipelineKpiValue}>
                                {metric.value}
                            </strong>
                        </div>
                    ))}
                </div>
            </div>

            <details className={sharedStyles.disclosure}>
                <summary>
                    <span>Technical details</span>
                    <FiChevronDown />
                </summary>
                <div className={sharedStyles.disclosureBody}>
                    <div className={sharedStyles.detailStack}>
                        {pipeline.description ? (
                            <p className={sharedStyles.pipelineDescription}>
                                {pipeline.description}
                            </p>
                        ) : null}

                        <div className={sharedStyles.detailGrid}>
                            <div className={sharedStyles.detailItem}>
                                <strong
                                    className={sharedStyles.detailItemTitle}
                                >
                                    Service
                                </strong>
                                <span className={sharedStyles.detailItemMeta}>
                                    {getServiceLabel(pipeline.service_name)}
                                </span>
                            </div>
                            {hasMonitoredActivity ? (
                                <>
                                    <div className={sharedStyles.detailItem}>
                                        <strong
                                            className={
                                                sharedStyles.detailItemTitle
                                            }
                                        >
                                            Last source activity
                                        </strong>
                                        <span
                                            className={
                                                sharedStyles.detailItemMeta
                                            }
                                        >
                                            {formatDateTime(
                                                pipeline.data_freshness
                                                    .last_sync_at
                                            )}
                                        </span>
                                    </div>
                                    <div className={sharedStyles.detailItem}>
                                        <strong
                                            className={
                                                sharedStyles.detailItemTitle
                                            }
                                        >
                                            Activity age
                                        </strong>
                                        <span
                                            className={
                                                sharedStyles.detailItemMeta
                                            }
                                        >
                                            {formatDurationSeconds(
                                                pipeline.data_freshness
                                                    .age_seconds
                                            )}
                                        </span>
                                    </div>
                                    <div className={sharedStyles.detailItem}>
                                        <strong
                                            className={
                                                sharedStyles.detailItemTitle
                                            }
                                        >
                                            Stale threshold
                                        </strong>
                                        <span
                                            className={
                                                sharedStyles.detailItemMeta
                                            }
                                        >
                                            {formatDurationSeconds(
                                                pipeline.data_freshness
                                                    .stale_threshold_seconds
                                            )}
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <div className={sharedStyles.detailItem}>
                                    <strong
                                        className={sharedStyles.detailItemTitle}
                                    >
                                        Activity tracking
                                    </strong>
                                    <span
                                        className={sharedStyles.detailItemMeta}
                                    >
                                        Not applicable for read-only domain
                                        aggregate
                                    </span>
                                </div>
                            )}
                            <div className={sharedStyles.detailItem}>
                                <strong
                                    className={sharedStyles.detailItemTitle}
                                >
                                    Activity window
                                </strong>
                                <span className={sharedStyles.detailItemMeta}>
                                    {formatWindowHours(
                                        pipeline.ingestion_summary
                                            .activity_window_hours
                                    )}
                                </span>
                            </div>
                            <div className={sharedStyles.detailItem}>
                                <strong
                                    className={sharedStyles.detailItemTitle}
                                >
                                    Latest job
                                </strong>
                                <span className={sharedStyles.detailItemMeta}>
                                    {formatRelativeTime(
                                        pipeline.ingestion_summary.latest_job_at
                                    )}
                                </span>
                            </div>
                            <div className={sharedStyles.detailItem}>
                                <strong
                                    className={sharedStyles.detailItemTitle}
                                >
                                    Telemetry
                                </strong>
                                <span className={sharedStyles.detailItemMeta}>
                                    {availableMetricCount}/
                                    {pipeline.observed_metrics.length} metrics
                                    available
                                </span>
                            </div>
                            <div className={sharedStyles.detailItem}>
                                <strong
                                    className={sharedStyles.detailItemTitle}
                                >
                                    Control plane
                                </strong>
                                <span className={sharedStyles.detailItemMeta}>
                                    {getStatusLabel(
                                        pipeline.control_plane.status
                                    )}
                                </span>
                            </div>
                        </div>

                        {pipeline.observed_metrics.length > 0 ? (
                            <div className={sharedStyles.pipelineSectionBlock}>
                                <div
                                    className={sharedStyles.pipelinePanelHeader}
                                >
                                    <div>
                                        <span
                                            className={
                                                sharedStyles.panelEyebrow
                                            }
                                        >
                                            Observed metrics
                                        </span>
                                        <strong>
                                            {availableMetricCount}/
                                            {pipeline.observed_metrics.length}{' '}
                                            available
                                        </strong>
                                    </div>
                                    <StatusBadge
                                        status={pipeline.telemetry.status}
                                    />
                                </div>
                                <div
                                    className={sharedStyles.pipelineMetricGrid}
                                >
                                    {pipeline.observed_metrics.map((metric) => (
                                        <div
                                            key={`${pipeline.pipeline_key}-${metric.key}`}
                                            className={
                                                sharedStyles.pipelineMetricCard
                                            }
                                        >
                                            <span>{metric.label}</span>
                                            <strong>
                                                {formatMetricValue(
                                                    metric.value
                                                )}
                                            </strong>
                                            <small>
                                                {getStatusLabel(
                                                    metric.availability
                                                )}
                                            </small>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}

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

                        <div className={sharedStyles.pipelineFlowFooter}>
                            <span>
                                Window:{' '}
                                {formatDateTime(
                                    pipeline.ingestion_summary.window_started_at
                                )}{' '}
                                →{' '}
                                {formatDateTime(
                                    pipeline.ingestion_summary.window_ended_at
                                )}
                            </span>
                            <span>
                                Upstream generated:{' '}
                                {formatDateTime(
                                    pipeline.upstream.reported_generated_at
                                )}
                            </span>
                            <span>
                                Source: {toTitleCase(pipeline.upstream.source)}
                            </span>
                        </div>
                    </div>
                </div>
            </details>
        </article>
    );
};

export default PipelineFlowCard;
