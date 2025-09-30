import axios from 'axios';

// API configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const API_TIMEOUT = parseInt(import.meta.env.VITE_API_TIMEOUT) || 10000;
const JWT_STORAGE_KEY = import.meta.env.VITE_JWT_STORAGE_KEY || 'uo_auth_token';
const REFRESH_TOKEN_KEY = import.meta.env.VITE_REFRESH_TOKEN_KEY || 'uo_refresh_token';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management utilities
export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(JWT_STORAGE_KEY),
  setAccessToken: (token) => localStorage.setItem(JWT_STORAGE_KEY, token),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (token) => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  removeTokens: () => {
    localStorage.removeItem(JWT_STORAGE_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
  setTokens: (accessToken, refreshToken) => {
    localStorage.setItem(JWT_STORAGE_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }
};

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      const refreshToken = tokenStorage.getRefreshToken();
      if (refreshToken) {
        try {
          const response = await axios.post(`${API_BASE_URL}/api/auth/refresh-token`, {
            refreshToken
          });
          
          const { accessToken, refreshToken: newRefreshToken } = response.data.tokens;
          tokenStorage.setTokens(accessToken, newRefreshToken);
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return apiClient(originalRequest);
        } catch (refreshError) {
          // Refresh failed, redirect to login
          tokenStorage.removeTokens();
          window.location.href = '/login';
        }
      } else {
        // No refresh token, redirect to login
        tokenStorage.removeTokens();
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

// API service functions
export const authService = {
  // User registration
  register: async (userData) => {
    const response = await apiClient.post('/api/auth/register', userData);
    return response.data;
  },

  // User login
  login: async (credentials) => {
    const response = await apiClient.post('/api/auth/login', credentials);
    const { tokens, user } = response.data;
    
    // Store tokens
    tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken);
    
    return { user, tokens };
  },

  // Logout
  logout: () => {
    tokenStorage.removeTokens();
  },

  // Get current user profile
  getProfile: async () => {
    const response = await apiClient.get('/api/auth/profile');
    return response.data.user;
  },

  // Get user onboarding status
  getStatus: async () => {
    const response = await apiClient.get('/api/auth/status');
    return response.data.user;
  },

  // Refresh tokens
  refreshToken: async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) throw new Error('No refresh token available');
    
    const response = await apiClient.post('/api/auth/refresh-token', { refreshToken });
    const { tokens } = response.data;
    
    tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken);
    return tokens;
  }
};

export const adminService = {
  // Get pending users
  getPendingUsers: async (page = 1, limit = 10) => {
    const response = await apiClient.get(`/api/admin/pending-users?page=${page}&limit=${limit}`);
    return response.data;
  },

  // Get all users with filters
  getAllUsers: async (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    const response = await apiClient.get(`/api/admin/all-users?${params}`);
    return response.data;
  },

  // Approve user
  approveUser: async (userId, reason = '') => {
    const response = await apiClient.post(`/api/admin/approve/${userId}`, { reason });
    return response.data;
  },

  // Reject user
  rejectUser: async (userId, reason) => {
    const response = await apiClient.post(`/api/admin/reject/${userId}`, { reason });
    return response.data;
  },

  // Get admin statistics
  getStats: async () => {
    const response = await apiClient.get('/api/admin/stats');
    return response.data;
  }
};

export const apiService = {
  // Health check
  healthCheck: async () => {
    const response = await apiClient.get('/health');
    return response.data;
  },

  // Get API info
  getApiInfo: async () => {
    const response = await apiClient.get('/api');
    return response.data;
  },

  // Test authentication
  testAuth: async () => {
    const response = await apiClient.get('/api/test-auth');
    return response.data;
  },

  // Test admin access
  testAdmin: async () => {
    const response = await apiClient.get('/api/test-admin');
    return response.data;
  }
};

// Error handling utility
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    return {
      message: data.message || 'An error occurred',
      error: data.error || 'UNKNOWN_ERROR',
      status,
      details: data.errors || data.details
    };
  } else if (error.request) {
    // Request made but no response received
    return {
      message: 'Network error - please check your connection',
      error: 'NETWORK_ERROR',
      status: 0
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      error: 'CLIENT_ERROR',
      status: 0
    };
  }
};

export default apiClient;