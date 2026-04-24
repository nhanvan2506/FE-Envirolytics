import React from 'react';
import {
    getStatusLabel,
    getStatusTone,
    type AdminStatusTone,
} from '../pages/adminDashboardPageUtils';
import sharedStyles from './AdminShared.module.css';

interface StatusBadgeProps {
    status: string;
    label?: string;
    tone?: AdminStatusTone;
    className?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({
    status,
    label,
    tone,
    className,
}) => {
    const resolvedTone = tone ?? getStatusTone(status);
    const badgeClassName = [
        sharedStyles.statusBadge,
        sharedStyles[`status-${resolvedTone}`],
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <span className={badgeClassName}>
            <span className={sharedStyles.badgeDot} aria-hidden="true" />
            <span>{label ?? getStatusLabel(status)}</span>
        </span>
    );
};

export default StatusBadge;
