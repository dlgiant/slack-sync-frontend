import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent
} from '@mui/material';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts';
import {
  getAnalyticsOverview,
  getActivityHeatmap,
  getTopUsers,
  getDailyActivity,
  AnalyticsOverview,
  ActivityHeatmap,
  TopUsersData,
  DailyActivity
} from '../services/api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

const AnalyticsDashboard: React.FC = () => {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [heatmap, setHeatmap] = useState<ActivityHeatmap | null>(null);
  const [topUsers, setTopUsers] = useState<TopUsersData | null>(null);
  const [dailyActivity, setDailyActivity] = useState<DailyActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState('7d');

  const getDateRange = (range: string) => {
    const endDate = new Date();
    const startDate = new Date();
    
    switch (range) {
      case '1d':
        startDate.setDate(endDate.getDate() - 1);
        break;
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      default:
        startDate.setDate(endDate.getDate() - 7);
    }
    
    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString()
    };
  };

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { startDate, endDate } = getDateRange(timeRange);
      
      const [overviewData, heatmapData, topUsersData, dailyActivityData] = await Promise.all([
        getAnalyticsOverview(startDate, endDate),
        getActivityHeatmap(startDate, endDate),
        getTopUsers(startDate, endDate, 10),
        getDailyActivity(startDate, endDate)
      ]);

      setOverview(overviewData);
      setHeatmap(heatmapData);
      setTopUsers(topUsersData);
      setDailyActivity(dailyActivityData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const formatHeatmapData = () => {
    if (!heatmap) return [];
    
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const hours = Array.from({ length: 24 }, (_, i) => i);
    
    return hours.map(hour => {
      const hourData: Record<string, string | number> = { hour: hour.toString().padStart(2, '0') };
      days.forEach((day, dayIndex) => {
        const dataPoint = heatmap.heatmap.find(h => h.hour === hour && h.day === dayIndex);
        hourData[day] = dataPoint?.activityCount || 0;
      });
      return hourData;
    });
  };

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ color: string; dataKey: string; value: number }>; label?: string }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-300 rounded shadow">
          <p className="font-semibold">{`${label}:00`}</p>
          {payload.map((entry, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {`${entry.dataKey}: ${entry.value} sessions`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Analytics Dashboard
        </Typography>
        <FormControl sx={{ minWidth: 120 }}>
          <InputLabel>Time Range</InputLabel>
          <Select
            value={timeRange}
            label="Time Range"
            onChange={(e) => setTimeRange(e.target.value)}
          >
            <MenuItem value="1d">Last 24 Hours</MenuItem>
            <MenuItem value="7d">Last 7 Days</MenuItem>
            <MenuItem value="30d">Last 30 Days</MenuItem>
            <MenuItem value="90d">Last 90 Days</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Overview Cards */}
      {overview && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 3, mb: 3 }}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Users
              </Typography>
              <Typography variant="h4">
                {overview.overview.totalUsers}
              </Typography>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Active Users
              </Typography>
              <Typography variant="h4">
                {overview.overview.activeUsers}
              </Typography>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Currently Online
              </Typography>
              <Typography variant="h4">
                {overview.overview.currentlyOnline}
              </Typography>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Activity Hours
              </Typography>
              <Typography variant="h4">
                {overview.overview.totalActivityHours}
              </Typography>
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Charts Grid */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 3 }}>
        {/* Daily Activity Chart */}
        {dailyActivity && (
          <Paper sx={{ p: 3, gridColumn: { xs: '1', lg: '1 / 3' } }}>
            <Typography variant="h6" mb={2}>
              Daily Activity Trends
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={dailyActivity.dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <Area 
                  type="monotone" 
                  dataKey="uniqueUsers" 
                  stackId="1"
                  stroke="#8884d8" 
                  fill="#8884d8" 
                  name="Unique Users"
                />
                <Area 
                  type="monotone" 
                  dataKey="totalSessions" 
                  stackId="2"
                  stroke="#82ca9d" 
                  fill="#82ca9d" 
                  name="Total Sessions"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Paper>
        )}

        {/* Top Users */}
        {topUsers && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" mb={2}>
              Most Active Users
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={topUsers.topUsers.slice(0, 5)} 
                layout="horizontal"
                margin={{ left: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis 
                  type="category" 
                  dataKey="realName" 
                  width={60}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  formatter={(value: number) => [`${value.toFixed(1)}h`, 'Total Hours']}
                />
                <Bar dataKey="totalHours" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        )}

        {/* Activity Heatmap */}
        {heatmap && (
          <Paper sx={{ p: 3, gridColumn: '1 / -1' }}>
            <Typography variant="h6" mb={2}>
              Weekly Activity Heatmap
            </Typography>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={formatHeatmapData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                  <Line
                    key={day}
                    type="monotone"
                    dataKey={day}
                    stroke={COLORS[index % COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        )}

        {/* Session Distribution */}
        {topUsers && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" mb={2}>
              User Activity Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={topUsers.topUsers.slice(0, 6)}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="totalHours"
                  nameKey="realName"
                  label={({ name, value }) => `${name}: ${value ? value.toFixed(1) : '0'}h`}
                >
                  {topUsers.topUsers.slice(0, 6).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => [`${value.toFixed(1)}h`, 'Hours']} />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        )}

        {/* Average Session Duration */}
        {dailyActivity && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" mb={2}>
              Average Session Duration (Minutes)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyActivity.dailyActivity}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString()}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value: number) => [`${value} min`, 'Avg Session']}
                />
                <Bar dataKey="avgSessionMinutes" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        )}
      </Box>
    </Box>
  );
};

export default AnalyticsDashboard;