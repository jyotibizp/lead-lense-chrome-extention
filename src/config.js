// API configuration
export const API_CONFIG = {
  BASE_URL: 'http://localhost:8000/api',  // Make sure this matches your Django server port
  ENDPOINTS: {
    LINKEDIN_IMPORT: '/linkedin/import/'
  }
};

export const API_ENDPOINT = API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.LINKEDIN_IMPORT;
