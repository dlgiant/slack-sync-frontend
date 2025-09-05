import axios from 'axios';
import { User } from '../types/User';

// Determine the correct backend URL based on environment
const getApiUrl = () => {
  // Use environment variable if set
  if (process.env.REACT_APP_BACKEND_URL) {
    return process.env.REACT_APP_BACKEND_URL;
  }
  
  // If we're on Vercel deployment, use the Railway URL
  if (window.location.hostname === 'mandrel-slack.vercel.app' || 
      window.location.hostname.includes('vercel.app')) {
    return 'https://mandrel-slack-backend-production.up.railway.app';
  }
  
  // If we're on localhost:3000, use ngrok for local development
  if (window.location.hostname === 'localhost' && window.location.port === '3000') {
    return 'https://mature-badly-beagle.ngrok-free.app';
  }
  
  // Default to localhost backend
  return 'http://localhost:3001';
};

const API_URL = getApiUrl();

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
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