import axios from 'axios';
import { toast } from 'sonner';
import { isSessionOver, refreshSession } from './refreshSession';

const axiosInstance = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

axiosInstance.interceptors.request.use((config) => {
  (config as any)._sentAt = Date.now();
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const loginRedirect = '/login';

    // If user is currently logging out, avoid refresh loops or redundant alerts
    if (typeof window !== 'undefined' && sessionStorage.getItem('is_logging_out') === 'true') {
      return Promise.reject(error);
    }

    if (error.response?.status === 403) {
      const errorDetail = error.response.data?.detail;
      if (errorDetail === "Your account has been blocked by the admin. You are logged out.") {
        if (typeof window !== 'undefined') {
          localStorage.clear(); 
          toast.error("Your account has been blocked by the admin.");

          setTimeout(() => {
            window.location.href = loginRedirect;
          }, 1500);
        }
        return Promise.reject(error);
      }
    }

    // 🔄 Skip URLs updated for Delivery Boy API
    const skipUrls = ['accounts/delivery-boy/login', 'accounts/token/refresh', 'accounts/logout'];
    const isSkippedUrl = skipUrls.some(url => originalRequest.url?.includes(url));

    if (error.response?.status === 401 && !originalRequest._retry && !isSkippedUrl) {
      if (isRefreshing) {
        return new Promise(function(resolve, reject) {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return axiosInstance(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await refreshSession(
          () => axiosInstance.post('/accounts/token/refresh', undefined, { timeout: 20000 }),
          originalRequest._sentAt,
        );

        isRefreshing = false;
        processQueue(null);

        return axiosInstance(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        processQueue(refreshError, null);

        // Server restarting or no network: fail this request but keep the user logged in.
        if (!isSessionOver(refreshError)) return Promise.reject(refreshError);
        
        if (typeof window !== 'undefined') {
          localStorage.clear();
          toast.error('Session expired. Please login again!');
          setTimeout(() => {
            window.location.href = loginRedirect;
          }, 1500);
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;