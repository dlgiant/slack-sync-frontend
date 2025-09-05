import React from 'react';
import { Box, Typography } from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';

interface ConnectionStatusProps {
  connected: boolean;
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ connected }) => {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {connected ? (
        <>
          <CheckCircle color="success" />
          <Typography variant="body2" sx={{ color: 'white' }}>
            Connected
          </Typography>
        </>
      ) : (
        <>
          <Cancel color="error" />
          <Typography variant="body2" sx={{ color: 'white' }}>
            Not Connected
          </Typography>
        </>
      )}
    </Box>
  );
};

export default ConnectionStatus;