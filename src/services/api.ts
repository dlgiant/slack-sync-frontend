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

export default api;