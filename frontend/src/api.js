import axios from 'axios';

const rawApiUrl = process.env.REACT_APP_API_URL;
const API_BASE_URL = typeof rawApiUrl === 'string' ? rawApiUrl.trim().replace(/\/+$/, '') : '';
const IS_PROD = process.env.NODE_ENV === 'production';

export const API_CONFIG_ERROR = 'Server URL not configured';
export const isApiConfigured = Boolean(API_BASE_URL);

if (!isApiConfigured && IS_PROD) {
  console.error(
    `[NutriGenie API] ${API_CONFIG_ERROR}: REACT_APP_API_URL is undefined in production. Set REACT_APP_API_URL in Vercel and redeploy.`
  );
}

const RETRY_DELAY_MS = 3000;
const RETRYABLE_STATUS_CODES = new Set([502, 503, 504]);

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 60000, // Allow time for Render free tier cold start
});

// Request interceptor: guard missing prod URL & attach auth token
api.interceptors.request.use(
  (config) => {
    if (!isApiConfigured && IS_PROD) {
      const configErr = new Error(API_CONFIG_ERROR);
      configErr.isConfigError = true;
      configErr.response = { data: { message: API_CONFIG_ERROR } };
      return Promise.reject(configErr);
    }

    const token = localStorage.getItem('token');
    if (token && !config.headers?.Authorization) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: retry ONCE after 3s on network error, timeout, or 502/503/504
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;

    if (!config || config.__isRetry || error?.isConfigError) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const isNetworkOrTimeout =
      !error.response ||
      error.code === 'ECONNABORTED' ||
      error.code === 'ERR_NETWORK' ||
      error.code === 'ETIMEDOUT';
    const isRetryableStatus = RETRYABLE_STATUS_CODES.has(status);

    if (isNetworkOrTimeout || isRetryableStatus) {
      config.__isRetry = true;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return api.request(config);
    }

    return Promise.reject(error);
  }
);

/**
 * Helper to derive a clear user-facing error message from an API error.
 */
export const getApiErrorMessage = (err, fallbackMessage) => {
  if (err?.isConfigError) {
    return API_CONFIG_ERROR;
  }
  if (err?.response?.status === 503) {
    return 'Server is starting up, please try again in 30 seconds';
  }
  if (!err?.response || err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK' || err.code === 'ETIMEDOUT') {
    return 'Server is waking up, please try again in a few seconds';
  }
  return err.response?.data?.message || fallbackMessage;
};

export default api;
