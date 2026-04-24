// Grafana base URL configuration
// Uses environment variable VITE_GRAFANA_URL if available
// Falls back to local Grafana proxy for local development

const GRAFANA_BASE_URL = import.meta.env.VITE_GRAFANA_URL || '/grafana';

export default GRAFANA_BASE_URL;
