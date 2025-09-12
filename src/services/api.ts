import axios from 'axios';
import { User } from '../types/User';

// Use environment variable for backend URL, fallback to localhost
const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true'
  },
  withCredentials: true,
});

export const getUsers = async (
  page = 1,
  limit = 50,
  search = '',
  includeDeleted = false,
  onlineOnly = true
): Promise<{
  users: User[];
  total: number;
  page: number;
  totalPages: number;
}> => {
  const response = await api.get('/users', {
    params: {
      page,
      limit,
      search,
      includeDeleted,
      onlineOnly,
    },
  });
  return response.data;
};

export const getUser = async (id: string): Promise<User> => {
  const response = await api.get(`/users/${id}`);
  return response.data;
};

export const syncUsers = async (): Promise<{
  message: string;
  created: number;
  updated: number;
  errors: number;
}> => {
  const response = await api.post('/users/sync');
  return response.data;
};

export const syncUser = async (id: string): Promise<{
  message: string;
  user: User;
}> => {
  const response = await api.post(`/users/sync/${id}`);
  return response.data;
};

export const getAuthStatus = async (): Promise<{
  connected: boolean;
  team?: string;
  teamId?: string;
  userId?: string;
  user?: string;
  error?: string;
}> => {
  const response = await api.get('/auth/slack/status');
  return response.data;
};

export interface DurationSummary {
  totalSeconds: number;
  totalHours: number;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  filters: {
    userId: string | null;
    state: string | null;
  };
  recordCount: number;
}

export interface UserDurationData {
  userId: string;
  userInfo: {
    name: string;
    realName: string | null;
    email: string | null;
    image192: string | null;
  };
  totalSeconds: number;
  totalHours: number;
  recordCount: number;
  buckets: {
    [key: string]: Array<{
      timestamp: number;
      date: string;
      totalSeconds: number;
      totalHours: number;
      records: number;
    }>;
  };
}

export const getUserDurationAggregate = async (
  startDate: string,
  endDate: string,
  userId?: string,
  state?: string
): Promise<{
  summary: DurationSummary;
  buckets: Record<string, unknown>;
}> => {
  const params: Record<string, unknown> = { startDate, endDate };
  if (userId) params.userId = userId;
  if (state) params.state = state;
  
  const response = await api.get('/users/durations/aggregate', { params });
  return response.data;
};

export const getUserDurationsByUser = async (
  startDate: string,
  endDate: string,
  state?: string
): Promise<{
  summary: {
    totalUsers: number;
    totalRecords: number;
    grandTotalSeconds: number;
    grandTotalHours: number;
    dateRange: {
      startDate: string;
      endDate: string;
    };
    filters: {
      state: string | null;
    };
  };
  users: UserDurationData[];
}> => {
  const params: Record<string, unknown> = { startDate, endDate };
  if (state) params.state = state;
  
  const response = await api.get('/users/durations/by-user', { params });
  return response.data;
};

// Analytics API functions
export interface AnalyticsOverview {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  overview: {
    totalUsers: number;
    activeUsers: number;
    currentlyOnline: number;
    totalActivityHours: number;
    avgSessionDurationMinutes: number;
    peakActivity: {
      hour: string | null;
      sessions: number;
    };
  };
}

export interface ActivityHeatmap {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  heatmap: Array<{
    hour: number;
    day: number;
    dayName: string;
    activityCount: number;
    totalDurationMinutes: number;
  }>;
}

export interface TopUser {
  userId: string;
  name: string;
  realName: string | null;
  email: string | null;
  avatar: string | null;
  totalHours: number;
  sessionCount: number;
  avgSessionMinutes: number;
}

export interface TopUsersData {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  topUsers: TopUser[];
}

export interface DailyActivity {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  dailyActivity: Array<{
    date: string;
    uniqueUsers: number;
    totalSessions: number;
    totalHours: number;
    avgSessionMinutes: number;
  }>;
}

export interface UserTrends {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  user: {
    userId: string;
    name: string;
    realName: string | null;
    email: string | null;
    avatar: string | null;
  };
  dailyTrends: Array<{
    date: string;
    sessions: number;
    totalHours: number;
    avgSessionMinutes: number;
  }>;
  hourlyPattern: Array<{
    hour: number;
    sessions: number;
    totalHours: number;
  }>;
}

export const getAnalyticsOverview = async (
  startDate?: string,
  endDate?: string
): Promise<AnalyticsOverview> => {
  const params: Record<string, unknown> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  
  const response = await api.get('/analytics/overview', { params });
  return response.data;
};

export const getActivityHeatmap = async (
  startDate?: string,
  endDate?: string
): Promise<ActivityHeatmap> => {
  const params: Record<string, unknown> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  
  const response = await api.get('/analytics/activity-heatmap', { params });
  return response.data;
};

export const getTopUsers = async (
  startDate?: string,
  endDate?: string,
  limit = 10
): Promise<TopUsersData> => {
  const params: Record<string, unknown> = { limit };
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  
  const response = await api.get('/analytics/top-users', { params });
  return response.data;
};

export const getDailyActivity = async (
  startDate?: string,
  endDate?: string
): Promise<DailyActivity> => {
  const params: Record<string, unknown> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  
  const response = await api.get('/analytics/daily-activity', { params });
  return response.data;
};

export const getUserTrends = async (
  userId: string,
  startDate?: string,
  endDate?: string
): Promise<UserTrends> => {
  const params: Record<string, unknown> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  
  const response = await api.get(`/analytics/user-trends/${userId}`, { params });
  return response.data;
};

export default api;