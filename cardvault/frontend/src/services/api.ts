import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // Crucial to send and receive httpOnly cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to handle token refresh on 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Avoid infinite loop on refresh route itself or if retry already attempted
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== '/auth/refresh' &&
      originalRequest.url !== '/auth/login'
    ) {
      originalRequest._retry = true;

      try {
        console.log('[API Client] Access token expired, attempting refresh...');
        await axios.post('/api/auth/refresh', {}, { withCredentials: true });
        console.log('[API Client] Token refresh successful. Retrying original request.');
        return api(originalRequest);
      } catch (refreshError) {
        console.warn('[API Client] Refresh token expired. Logging out user.');
        // Redirect to login or dispatch log out event if refresh fails
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('auth-logout'));
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
