import React from 'react';
import { Box, Typography, Tooltip } from '@mui/material';
import { CheckCircle, Cancel, Warning } from '@mui/icons-material';

interface ConnectionStatusProps {
  connected: boolean;
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ connected }) => {
  return (
    <Tooltip title={connected ? 'WebSocket connected - Real-time updates active' : 'WebSocket disconnected - Real-time updates unavailable'}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}>
        {connected ? (
          <>
            <CheckCircle sx={{ color: '#4caf50' }} />
            <Typography variant="body2" sx={{ color: 'white' }}>
              Connected
            </Typography>
          </>
        ) : (
          <>
            <Warning sx={{ color: '#ff9800' }} />
            <Typography variant="body2" sx={{ color: 'white' }}>
              Disconnected
            </Typography>
          </>
        )}
      </Box>
    </Tooltip>
  );
};

export default ConnectionStatus;