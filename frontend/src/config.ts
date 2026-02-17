/**
 * Application configuration
 * Reads environment variables prefixed with REACT_APP_
 */
export const config = {
  serviceEndpoint: process.env.REACT_APP_SERVICE_ENDPOINT || '',
};

/**
 * Get the full API URL for a given path
 * @param path - API path (e.g., '/query', '/documents')
 * @returns Full URL to the API endpoint
 */
export const getApiUrl = (path: string): string => {
  const endpoint = config.serviceEndpoint.replace(/\/$/, ''); // Remove trailing slash
  const apiPath = path.startsWith('/') ? path : `/${path}`;
  return `${endpoint}${apiPath}`;
};
