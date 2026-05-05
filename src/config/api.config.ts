// API base URL configuration
// Uses environment variable VITE_API_URL if available
// Falls back to localhost for local development

// In local Vite development, keep API calls relative so `/api`
// goes through the dev-server proxy and avoids browser CORS issues.
const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export default API_BASE_URL;
