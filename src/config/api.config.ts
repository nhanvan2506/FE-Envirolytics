// API base URL configuration
// Uses environment variable VITE_API_URL if available
// Falls back to localhost for local development

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost/api";

export default API_BASE_URL;
