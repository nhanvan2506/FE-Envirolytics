import React, { useMemo } from 'react';
import GRAFANA_BASE_URL from '../config/grafana.config';
import { useTheme } from '../context/themeContext';

type GrafanaEmbedProps = {
    dashboardUid: string;
    panelId: number;
    dashboardSlug?: string;
    title?: string;
    height?: number;
    from?: string;
    to?: string;
    refresh?: string;
    className?: string;
};

const DEFAULT_HEIGHT = 320;
const DEFAULT_FROM = 'now-6h';
const DEFAULT_TO = 'now';
const DEFAULT_REFRESH = '30s';
const DEFAULT_DASHBOARD_SLUG = 'envirolytics-overview';

const containerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minWidth: 0,
};

const titleStyle: React.CSSProperties = {
    margin: 0,
    fontSize: '16px',
    fontWeight: 700,
    color: 'inherit',
};

const frameStyle: React.CSSProperties = {
    width: '100%',
    border: 'none',
    borderRadius: '16px',
    backgroundColor: '#ffffff',
};

function GrafanaEmbed({
    dashboardUid,
    panelId,
    dashboardSlug = DEFAULT_DASHBOARD_SLUG,
    title,
    height = DEFAULT_HEIGHT,
    from = DEFAULT_FROM,
    to = DEFAULT_TO,
    refresh = DEFAULT_REFRESH,
    className,
}: GrafanaEmbedProps) {
    const { theme } = useTheme();

    const src = useMemo(() => {
        const params = new URLSearchParams({
            orgId: '1',
            panelId: String(panelId),
            from,
            to,
            theme,
            refresh,
        });

        const baseUrl = GRAFANA_BASE_URL.replace(/\/$/, '');
        return `${baseUrl}/d-solo/${dashboardUid}/${dashboardSlug}?${params.toString()}`;
    }, [dashboardUid, dashboardSlug, panelId, from, to, theme, refresh]);

    const frameTitle = title ?? `Grafana panel ${panelId}`;

    return (
        <section className={className} style={containerStyle}>
            {title ? <h3 style={titleStyle}>{title}</h3> : null}
            <iframe
                title={frameTitle}
                src={src}
                style={{
                    ...frameStyle,
                    height: `${height}px`,
                }}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                onError={() => {
                    console.error('Grafana panel failed to load', {
                        dashboardUid,
                        panelId,
                    });
                }}
            />
        </section>
    );
}

export default GrafanaEmbed;
