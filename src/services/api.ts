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
  page: number = 1,
  limit: number = 50,
  search: string = '',
  includeDeleted: boolean = false,
  onlineOnly: boolean = true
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
  buckets: any;
}> => {
  const params: any = { startDate, endDate };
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
  const params: any = { startDate, endDate };
  if (state) params.state = state;
  
  const response = await api.get('/users/durations/by-user', { params });
  return response.data;
};

export default api;