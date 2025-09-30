import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { authService, tokenStorage } from '../services/api';

// Initial state
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null
};

// Action types
const AUTH_ACTIONS = {
  AUTH_START: 'AUTH_START',
  AUTH_SUCCESS: 'AUTH_SUCCESS',
  AUTH_FAILURE: 'AUTH_FAILURE',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  AUTH_CLEAR_ERROR: 'AUTH_CLEAR_ERROR',
  AUTH_UPDATE_USER: 'AUTH_UPDATE_USER'
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.AUTH_START:
      return {
        ...state,
        isLoading: true,
        error: null
      };
    case AUTH_ACTIONS.AUTH_SUCCESS:
      return {
        ...state,
        isAuthenticated: true,
        user: action.payload.user,
        isLoading: false,
        error: null
      };
    case AUTH_ACTIONS.AUTH_FAILURE:
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        isLoading: false,
        error: action.payload.error
      };
    case AUTH_ACTIONS.AUTH_LOGOUT:
      return {
        ...state,
        isAuthenticated: false,
        user: null,
        isLoading: false,
        error: null
      };
    case AUTH_ACTIONS.AUTH_CLEAR_ERROR:
      return {
        ...state,
        error: null
      };
    case AUTH_ACTIONS.AUTH_UPDATE_USER:
      return {
        ...state,
        user: action.payload.user
      };
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check for existing authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = tokenStorage.getAccessToken();
      
      if (!token) {
        dispatch({ type: AUTH_ACTIONS.AUTH_FAILURE, payload: { error: null } });
        return;
      }

      try {
        dispatch({ type: AUTH_ACTIONS.AUTH_START });
        const user = await authService.getProfile();
        dispatch({ 
          type: AUTH_ACTIONS.AUTH_SUCCESS, 
          payload: { user } 
        });
      } catch (error) {
        console.error('Auth check failed:', error);
        tokenStorage.removeTokens();
        dispatch({ 
          type: AUTH_ACTIONS.AUTH_FAILURE, 
          payload: { error: 'Authentication expired' } 
        });
      }
    };

    checkAuth();
  }, []);

  // Login function
  const login = async (credentials) => {
    try {
      dispatch({ type: AUTH_ACTIONS.AUTH_START });
      const { user } = await authService.login(credentials);
      dispatch({ 
        type: AUTH_ACTIONS.AUTH_SUCCESS, 
        payload: { user } 
      });
      return { success: true, user };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      dispatch({ 
        type: AUTH_ACTIONS.AUTH_FAILURE, 
        payload: { error: errorMessage } 
      });
      return { success: false, error: errorMessage };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.AUTH_START });
      const result = await authService.register(userData);
      // After registration, user is not immediately authenticated (pending approval)
      dispatch({ 
        type: AUTH_ACTIONS.AUTH_FAILURE, 
        payload: { error: null } 
      });
      return { success: true, data: result };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Registration failed';
      dispatch({ 
        type: AUTH_ACTIONS.AUTH_FAILURE, 
        payload: { error: errorMessage } 
      });
      return { success: false, error: errorMessage };
    }
  };

  // Logout function
  const logout = () => {
    authService.logout();
    dispatch({ type: AUTH_ACTIONS.AUTH_LOGOUT });
  };

  // Update user data
  const updateUser = async () => {
    try {
      const user = await authService.getProfile();
      dispatch({ 
        type: AUTH_ACTIONS.AUTH_UPDATE_USER, 
        payload: { user } 
      });
      return user;
    } catch (error) {
      console.error('Failed to update user:', error);
      return null;
    }
  };

  // Get user status
  const getUserStatus = async () => {
    try {
      const status = await authService.getStatus();
      return status;
    } catch (error) {
      console.error('Failed to get user status:', error);
      throw error;
    }
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: AUTH_ACTIONS.AUTH_CLEAR_ERROR });
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return state.user?.role === role;
  };

  // Check if user is admin
  const isAdmin = () => {
    return hasRole('Admin');
  };

  // Check if user is approved
  const isApproved = () => {
    return state.user?.status === 'APPROVED';
  };

  const value = {
    // State
    ...state,
    
    // Actions
    login,
    register,
    logout,
    updateUser,
    getUserStatus,
    clearError,
    
    // Utilities
    hasRole,
    isAdmin,
    isApproved
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// HOC for protected routes
export const withAuth = (Component) => {
  return function AuthenticatedComponent(props) {
    const { isAuthenticated, isLoading } = useAuth();
    
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      );
    }
    
    if (!isAuthenticated) {
      window.location.href = '/login';
      return null;
    }
    
    return <Component {...props} />;
  };
};

// HOC for admin routes
export const withAdmin = (Component) => {
  return function AdminComponent(props) {
    const { isAuthenticated, isAdmin, isLoading } = useAuth();
    
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      );
    }
    
    if (!isAuthenticated || !isAdmin()) {
      window.location.href = '/login';
      return null;
    }
    
    return <Component {...props} />;
  };
};

export default AuthContext;