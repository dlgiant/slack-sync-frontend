import React, { useEffect, useState } from 'react';
import {
  Container,
  AppBar,
  Toolbar,
  Typography,
  Box,
  Alert,
  Button,
  CircularProgress
} from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import UserList from './components/UserList';
import ConnectionStatus from './components/ConnectionStatus';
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

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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
      setIsConnected(status.connected);
    } catch (error) {
      console.error('Error checking connection:', error);
      setIsConnected(false);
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
            Workpace Users Sync
          </Typography>
          <ConnectionStatus connected={isConnected} />
        </Toolbar>
      </AppBar>
      
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        {!isConnected ? (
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
            <Box>
              {connectionStatus && (
                <Typography variant="h6" color="text.primary">
                  Workspace: {connectionStatus.team}
                </Typography>
              )}
            </Box>
            <UserList />
          </>
        )}
      </Container>
    </ThemeProvider>
  );
}

export default App;