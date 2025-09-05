import { useState, useEffect } from 'react';
import { getUserDurationAggregate } from '../services/api';

export interface UserDuration {
  userId: string;
  todayHours: number;
  weekHours: number;
  loading: boolean;
  error: string | null;
}

export const useUserDurations = (userIds: string[]) => {
  const [durations, setDurations] = useState<Map<string, UserDuration>>(new Map());
  const [loading, setLoading] = useState(true);

  const formatDuration = (hours: number): string => {
    if (hours < 1) {
      const minutes = Math.round(hours * 60);
      return `${minutes}m`;
    } else if (hours < 10) {
      return `${hours.toFixed(1)}h`;
    } else {
      return `${Math.round(hours)}h`;
    }
  };

  const fetchDurationsForUser = async (userId: string) => {
    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const startOfWeek = new Date(startOfToday);
      startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay()); // Sunday

      // Fetch today's duration
      const todayResponse = await getUserDurationAggregate(
        startOfToday.toISOString(),
        now.toISOString(),
        userId,
        'active' // Only active time
      );

      // Fetch this week's duration
      const weekResponse = await getUserDurationAggregate(
        startOfWeek.toISOString(),
        now.toISOString(),
        userId,
        'active' // Only active time
      );

      setDurations(prev => new Map(prev.set(userId, {
        userId,
        todayHours: todayResponse.summary.totalHours,
        weekHours: weekResponse.summary.totalHours,
        loading: false,
        error: null
      })));
    } catch (error) {
      setDurations(prev => new Map(prev.set(userId, {
        userId,
        todayHours: 0,
        weekHours: 0,
        loading: false,
        error: 'Failed to load duration'
      })));
    }
  };

  useEffect(() => {
    if (userIds.length === 0) {
      setLoading(false);
      return;
    }

    setLoading(true);
    
    // Initialize all users with loading state
    const initialMap = new Map();
    userIds.forEach(userId => {
      initialMap.set(userId, {
        userId,
        todayHours: 0,
        weekHours: 0,
        loading: true,
        error: null
      });
    });
    setDurations(initialMap);

    // Fetch durations for each user
    Promise.all(userIds.map(fetchDurationsForUser)).finally(() => {
      setLoading(false);
    });
  }, [userIds.join(',')]); // Re-run when user list changes

  const getUserDuration = (userId: string): UserDuration | null => {
    return durations.get(userId) || null;
  };

  const formatUserDuration = (userId: string): string => {
    const duration = getUserDuration(userId);
    if (!duration || duration.loading) return '...';
    if (duration.error) return '-';
    
    const today = formatDuration(duration.todayHours);
    return `${today} today`;
  };

  return {
    durations,
    loading,
    getUserDuration,
    formatUserDuration,
    formatDuration,
    refreshDuration: (userId: string) => fetchDurationsForUser(userId)
  };
};