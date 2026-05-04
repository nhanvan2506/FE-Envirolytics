// Simple API base URL configuration
// Change this when you're ready to deploy
// const API_BASE_URL = 'http://127.0.0.1:8000/api';

// export default API_BASE_URL;

// In local Vite development, keep API calls relative so `/api`
// goes through the dev-server proxy and avoids browser CORS issues.
const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export default API_BASE_URL;