import React, { useEffect, useState } from 'react';
import {
  Container,
  AppBar,
  Toolbar,
  Typography,
  Box,
  Alert,
  Button,
  CircularProgress,
  Tab,
  Tabs
} from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import UserList from './components/UserList';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import ConnectionStatus from './components/ConnectionStatus';
import { WebSocketProvider, useWebSocket } from './contexts/WebSocketContext';
import { getAuthStatus } from './services/api';
import './App.css';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#4a154b',
    },
    secondary: {
      main: '#36c5f0',
    },
  },
});

function AppContent() {
  const [isSlackConnected, setIsSlackConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{ team?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);
  const { isConnected: isWebSocketConnected } = useWebSocket();

  useEffect(() => {
    checkConnection();
    
    const urlParams = new URLSearchParams(window.location.search);
    const installStatus = urlParams.get('install');
    
    if (installStatus === 'success') {
      window.history.replaceState({}, '', '/');
      checkConnection();
    } else if (installStatus === 'failed') {
      window.history.replaceState({}, '', '/');
      alert('Slack installation failed. Please try again.');
    }
  }, []);

  const checkConnection = async () => {
    try {
      const status = await getAuthStatus();
      setConnectionStatus(status);
      setIsSlackConnected(status.connected);
    } catch (error) {
      console.error('Error checking connection:', error);
      setIsSlackConnected(false);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = () => {
    window.location.href = `${process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001'}/api/auth/slack/install`;
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
          }}
        >
          <CircularProgress />
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" color="primary">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Workspace Users Sync
          </Typography>
          <ConnectionStatus connected={isSlackConnected && isWebSocketConnected} />
        </Toolbar>
      </AppBar>
      
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        {!isSlackConnected ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Alert severity="info" sx={{ mb: 4 }}>
              Connect your Slack workspace to sync and view users
            </Alert>
            <Button
              variant="contained"
              size="large"
              onClick={handleConnect}
              sx={{
                backgroundColor: '#4a154b',
                '&:hover': {
                  backgroundColor: '#611f69',
                },
              }}
            >
              Connect to Slack
            </Button>
          </Box>
        ) : (
          <>
            {!isWebSocketConnected && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                WebSocket disconnected. Real-time updates are unavailable.
              </Alert>
            )}
            <Box>
              {connectionStatus && (
                <Typography variant="h6" color="text.primary">
                  Workspace: {connectionStatus.team}
                </Typography>
              )}
            </Box>
            
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
              <Tabs 
                value={currentTab} 
                onChange={(_, newValue) => setCurrentTab(newValue)}
                aria-label="navigation tabs"
              >
                <Tab label="Users" />
                <Tab label="Analytics" />
              </Tabs>
            </Box>
            
            {currentTab === 0 && <UserList />}
            {currentTab === 1 && <AnalyticsDashboard />}
          </>
        )}
      </Container>
    </ThemeProvider>
  );
}

function App() {
  return (
    <WebSocketProvider>
      <AppContent />
    </WebSocketProvider>
  );
}

export default App;