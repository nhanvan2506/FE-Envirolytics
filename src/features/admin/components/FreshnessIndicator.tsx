import React from 'react';
import type { PipelineDataFreshness } from '../../../types/adminDashboard';
import {
    formatDateTime,
    formatNumber,
    formatOptionalRelativeTime,
    getStatusLabel,
    getStatusTone,
} from '../pages/adminDashboardPageUtils';
import sharedStyles from './AdminShared.module.css';
import StatusBadge from './StatusBadge';

interface FreshnessIndicatorProps {
    freshness: PipelineDataFreshness;
}

const FreshnessIndicator: React.FC<FreshnessIndicatorProps> = ({
    freshness,
}) => {
    const thresholdSeconds = freshness.stale_threshold_seconds;
    const ageSeconds = freshness.age_seconds;
    const stalenessRatio =
        typeof ageSeconds === 'number' &&
        typeof thresholdSeconds === 'number' &&
        thresholdSeconds > 0
            ? Math.min(Math.max(ageSeconds / thresholdSeconds, 0), 1)
            : null;
    const progressPercent = stalenessRatio === null ? 0 : stalenessRatio * 100;
    const tone = getStatusTone(freshness.status);

    return (
        <div className={sharedStyles.freshnessPanel}>
            <div className={sharedStyles.freshnessHeader}>
                <div>
                    <span className={sharedStyles.panelEyebrow}>
                        Data Freshness
                    </span>
                    <strong>{getStatusLabel(freshness.status)}</strong>
                </div>
                <StatusBadge status={freshness.status} />
            </div>

            <div className={sharedStyles.freshnessProgressTrack}>
                <span
                    className={`${sharedStyles.freshnessProgressBar} ${sharedStyles[`freshness-${tone}`]}`}
                    style={{ width: `${progressPercent}%` }}
                />
            </div>

            <dl className={sharedStyles.compactMetricList}>
                <div>
                    <dt>Last sync</dt>
                    <dd>{formatDateTime(freshness.last_sync_at)}</dd>
                </div>
                <div>
                    <dt>Relative</dt>
                    <dd>
                        {formatOptionalRelativeTime(
                            freshness.last_sync_at,
                            'Unavailable'
                        )}
                    </dd>
                </div>
                <div>
                    <dt>Age</dt>
                    <dd>
                        {typeof ageSeconds === 'number'
                            ? `${formatNumber(Math.round(ageSeconds / 60))} min`
                            : 'Unavailable'}
                    </dd>
                </div>
                <div>
                    <dt>Stale after</dt>
                    <dd>
                        {typeof thresholdSeconds === 'number'
                            ? `${formatNumber(Math.round(thresholdSeconds / 60))} min`
                            : 'Unavailable'}
                    </dd>
                </div>
            </dl>
        </div>
    );
};

export default FreshnessIndicator;
