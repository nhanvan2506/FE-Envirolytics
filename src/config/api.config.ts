// Simple API base URL configuration
// Change this when you're ready to deploy
// const API_BASE_URL = 'http://127.0.0.1:8000/api';

// export default API_BASE_URL;

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost/api";

export default API_BASE_URL;