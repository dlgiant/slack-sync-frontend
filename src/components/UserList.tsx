import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Avatar,
  Typography,
  TextField,
  InputAdornment,
  Pagination,
  Chip,
  Button,
  CircularProgress,
  Alert,
  FormControlLabel,
  Checkbox,
  Collapse,
  Popper,
  Paper,
  Fade,
  Divider
} from '@mui/material';
import { TransitionGroup } from 'react-transition-group';
import { Search, Sync, Person, FilterList, ExpandMore, ExpandLess, Lock } from '@mui/icons-material';
import { getUsers, syncUsers } from '../services/api';
import { setupSocket } from '../services/socket';
import { User } from '../types/User';
import { Socket } from 'socket.io-client';

const UserList: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [onlineOnly, setOnlineOnly] = useState(true); // Default to showing online users
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false); // Hide filters by default
  const [hoveredUserId, setHoveredUserId] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [lockedUserId, setLockedUserId] = useState<string | null>(null);
  const [hoverTimeout, setHoverTimeout] = useState<NodeJS.Timeout | null>(null);

  // Store socket in a ref to persist across renders
  const socketRef = React.useRef<Socket | null>(null);
  
  // Handle click outside to unlock tooltip
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (lockedUserId) {
        setLockedUserId(null);
        setTooltipOpen(false);
        setHoveredUserId(null);
        setAnchorEl(null);
      }
    };
    
    if (lockedUserId) {
      // Add delay to prevent immediate closing when clicking the card
      setTimeout(() => {
        document.addEventListener('click', handleClickOutside);
      }, 100);
    }
    
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [lockedUserId]);
  
  // Set up WebSocket connection once
  useEffect(() => {
    if (!socketRef.current) {
      socketRef.current = setupSocket();
      
      socketRef.current.on('userCreated', (user: User) => {
        setUsers(prev => [user, ...prev]);
        setTotal(prev => prev + 1);
      });
      
      socketRef.current.on('userUpdated', (updatedUser: User) => {
        setUsers(prev => prev.map(user => 
          user.id === updatedUser.id ? updatedUser : user
        ));
        // Unlock tooltip if this user was locked
        if (lockedUserId === updatedUser.id) {
          setLockedUserId(null);
          setTooltipOpen(false);
          setHoveredUserId(null);
          setAnchorEl(null);
        }
      });
      
      socketRef.current.on('userDeleted', (userId: string) => {
        setUsers(prev => prev.filter(user => user.id !== userId));
        setTotal(prev => prev - 1);
      });
    }
    
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []); // Only set up socket once
  
  // Set up presence change listener with access to current filter state
  useEffect(() => {
    if (!socketRef.current) return;
    
    const handlePresenceChange = (data: { userId: string; presence: string; isOnline: boolean; name: string }) => {
      console.log(`🔄 Presence changed for ${data.name}: ${data.presence} (online: ${data.isOnline})`);
      console.log('Event data:', data);
      console.log('Current onlineOnly filter:', onlineOnly);
      
      setUsers(prev => {
        console.log('Current users in state:', prev.map(u => ({ id: u.id, name: u.name, isOnline: u.isOnline })));
        const userIndex = prev.findIndex(u => u.id === data.userId);
        console.log(`User ${data.userId} found at index: ${userIndex}`);
        
        if (userIndex !== -1) {
          const updated = [...prev];
          console.log(`✅ Updating user ${prev[userIndex].name}: ${prev[userIndex].isOnline} -> ${data.isOnline}`);
          updated[userIndex] = { ...prev[userIndex], presence: data.presence, isOnline: data.isOnline };
          return updated;
        }
        return prev;
      });
      
      // Unlock tooltip if this user's presence changed while locked
      if (lockedUserId === data.userId) {
        setLockedUserId(null);
        setTooltipOpen(false);
        setHoveredUserId(null);
        setAnchorEl(null);
      }
      
      // If filters are active, refetch to show/hide users based on new status
      if (onlineOnly) {
        // Small delay to let state update first
        setTimeout(() => {
          fetchUsers();
        }, 100);
      }
    };
    
    socketRef.current.on('userPresenceChanged', handlePresenceChange);
    
    return () => {
      if (socketRef.current) {
        socketRef.current.off('userPresenceChanged', handlePresenceChange);
      }
    };
  }, [onlineOnly, lockedUserId]); // Re-setup when filter or lockedUserId changes
  
  // Fetch users when filters change
  useEffect(() => {
    fetchUsers();
  }, [page, searchTerm, onlineOnly]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getUsers(page, 50, searchTerm, false, onlineOnly);
      setUsers(data.users);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (err) {
      setError('Failed to fetch users. Please try again.');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setError(null);
      const result = await syncUsers();
      console.log('Sync result:', result);
      await fetchUsers();
    } catch (err) {
      setError('Failed to sync users. Please try again.');
      console.error('Error syncing users:', err);
    } finally {
      setSyncing(false);
    }
  };

  const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setPage(1);
  };

  const handleOnlineOnlyChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setOnlineOnly(event.target.checked);
    setPage(1);
  };

  const getUserStatusColor = (user: User) => {
    if (user.deleted) return 'error';
    if (user.isBot) return 'info';
    if (user.isAdmin || user.isOwner) return 'success';
    return 'default';
  };

  const getUserStatusLabel = (user: User) => {
    if (user.deleted) return 'Deleted';
    if (user.isBot) return 'Bot';
    if (user.isPrimaryOwner) return 'Primary Owner';
    if (user.isOwner) return 'Owner';
    if (user.isAdmin) return 'Admin';
    if (user.isRestricted) return 'Guest';
    return 'Member';
  };

  if (loading && users.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      
      <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
          <FormControlLabel
            control={
              <Checkbox
                checked={showFilters}
                onChange={(e) => setShowFilters(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <FilterList fontSize="small" />
                <span>Show filters</span>
                {showFilters ? <ExpandLess /> : <ExpandMore />}
              </Box>
            }
          />
          
          <Button
            variant="contained"
            startIcon={syncing ? <CircularProgress size={20} color="inherit" /> : <Sync />}
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? 'Syncing...' : 'Sync Users'}
          </Button>
          
          <Typography variant="body2" color="text.secondary">
            Total: {total} users
          </Typography>
        </Box>
        
        <Collapse in={showFilters} timeout="auto" unmountOnExit>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', pb: 2 }}>
            <TextField
              placeholder="Search users..."
              variant="outlined"
              size="small"
              value={searchTerm}
              onChange={handleSearchChange}
              sx={{ flexGrow: 1, maxWidth: 400 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
            />
            
            <FormControlLabel
              control={
                <Checkbox
                  checked={onlineOnly}
                  onChange={handleOnlineOnlyChange}
                  color="primary"
                />
              }
              label="Online only"
            />
          </Box>
        </Collapse>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
        <TransitionGroup component={null}>
          {users.map((user) => (
            <Collapse key={user.id} in={true} timeout={{ enter: 600, exit: 400 }}>
              <Box 
                sx={{ 
                  height: '150px', // Fixed height for all cards
                  transition: 'all 0.3s ease-in-out',
                  position: 'relative',
                  cursor: 'pointer'
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (lockedUserId === user.id) {
                    // Unlock if clicking the same card
                    setLockedUserId(null);
                    setTooltipOpen(false);
                    setHoveredUserId(null);
                    setAnchorEl(null);
                  } else {
                    // Lock the new card's tooltip
                    setLockedUserId(user.id);
                    setHoveredUserId(user.id);
                    setAnchorEl(e.currentTarget);
                    setTooltipOpen(true);
                  }
                }}
                onMouseEnter={(e) => {
                  // Don't show on hover if a tooltip is locked
                  if (!lockedUserId) {
                    const target = e.currentTarget;
                    // Small delay to prevent flickering
                    const timeout = setTimeout(() => {
                      setHoveredUserId(user.id);
                      setAnchorEl(target);
                      setTooltipOpen(true);
                    }, 200);
                    setHoverTimeout(timeout);
                  }
                }}
                onMouseLeave={() => {
                  // Clear any pending timeout
                  if (hoverTimeout) {
                    clearTimeout(hoverTimeout);
                    setHoverTimeout(null);
                  }
                  // Don't hide if this tooltip is locked
                  if (!lockedUserId && hoveredUserId === user.id) {
                    setTimeout(() => {
                      setHoveredUserId(null);
                      setAnchorEl(null);
                      setTooltipOpen(false);
                    }, 100);
                  }
                }}
              >
                <Card 
                    sx={{ 
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      opacity: user.deleted ? 0.6 : 1,
                      transition: 'all 0.3s ease-in-out',
                      transform: 'scale(1)',
                      '&:hover': {
                        transform: 'translateY(-2px) scale(1.02)',
                        boxShadow: 3,
                      }
                    }}
                  >
              <CardContent sx={{ 
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Box sx={{ position: 'relative' }}>
                    <Avatar
                      src={user.image72 || user.image48}
                      alt={user.realName || user.name}
                      sx={{ width: 56, height: 56, mr: 2 }}
                    >
                      {!user.image72 && !user.image48 && <Person />}
                    </Avatar>
                    {user.isOnline && (
                      <Box
                        sx={{
                          position: 'absolute',
                          bottom: 4,
                          right: 12,
                          width: 12,
                          height: 12,
                          bgcolor: 'success.main',
                          border: '2px solid white',
                          borderRadius: '50%',
                        }}
                      />
                    )}
                  </Box>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="h6" noWrap>
                      {user.realName || user.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      @{user.name}
                    </Typography>
                  </Box>
                </Box>
                
                <Box sx={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: 1,
                  flex: 1,
                  overflow: 'hidden'
                }}>
                  {user.title && (
                    <Typography variant="body2" noWrap sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.title}
                    </Typography>
                  )}
                  
                  {user.email && (
                    <Typography variant="body2" color="text.secondary" noWrap sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.email}
                    </Typography>
                  )}
                  
                  {user.statusText && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, overflow: 'hidden' }}>
                      {user.statusEmoji && (
                        <Typography variant="body2">{user.statusEmoji}</Typography>
                      )}
                      <Typography variant="body2" noWrap sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {user.statusText}
                      </Typography>
                    </Box>
                  )}
                </Box>
                
                <Box sx={{ mt: 'auto', pt: 1 }}>
                  <Chip
                    label={getUserStatusLabel(user)}
                    color={getUserStatusColor(user)}
                    size="small"
                  />
                </Box>
              </CardContent>
                </Card>
              </Box>
              
              {/* Tooltip with all user information */}
              <Popper
                open={hoveredUserId === user.id && tooltipOpen && Boolean(anchorEl)}
                anchorEl={anchorEl}
                placement="right"
                transition
                modifiers={[
                  {
                    name: 'flip',
                    enabled: true,
                    options: {
                      fallbackPlacements: ['left', 'bottom', 'top'],
                    },
                  },
                  {
                    name: 'preventOverflow',
                    enabled: true,
                    options: {
                      boundary: 'viewport',
                      padding: 8,
                    },
                  },
                  {
                    name: 'offset',
                    options: {
                      offset: [0, 12],
                    },
                  },
                ]}
                style={{ 
                  zIndex: 1500, 
                  pointerEvents: lockedUserId === user.id ? 'auto' : 'none' 
                }}
              >
                {({ TransitionProps }) => (
                  <Fade {...TransitionProps} timeout={200}>
                    <Paper
                      elevation={12}
                      sx={{ 
                        p: 2, 
                        maxWidth: 380,
                        minWidth: 320,
                        backgroundColor: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        maxHeight: '70vh',
                        overflowY: 'auto',
                        pointerEvents: lockedUserId === user.id ? 'auto' : 'none',
                        position: 'relative'
                      }}
                      onClick={(e) => {
                        // Prevent propagation when clicking inside locked tooltip
                        if (lockedUserId === user.id) {
                          e.stopPropagation();
                        }
                      }}
                    > 
                      {/* Lock icon indicator */}
                      {lockedUserId === user.id && (
                        <Lock 
                          sx={{ 
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            fontSize: 18,
                            color: 'primary.main',
                            zIndex: 1
                          }} 
                        />
                      )}
                      
                      {/* User Header */}
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Avatar
                          src={user.image192 || user.image72 || user.image48}
                          alt={user.realName || user.name}
                          sx={{ width: 64, height: 64, mr: 2 }}
                        >
                          {!user.image192 && !user.image72 && !user.image48 && <Person />}
                        </Avatar>
                        <Box>
                          <Typography variant="h6">
                            {user.realName || user.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            @{user.name}
                          </Typography>
                          <Typography variant="caption" color="text.primary">
                            Account Type: 
                          </Typography>
                          <Chip
                            label={getUserStatusLabel(user)}
                            color={getUserStatusColor(user)}
                            size="small"
                            sx={{ mt: 0.5, ml: 1 }}
                          />
                        </Box>
                      </Box>
                      
                      <Divider sx={{ my: 1.5 }} />
                      
                      {/* User Details */}
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {user.title && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Title</Typography>
                            <Typography variant="body2">{user.title}</Typography>
                          </Box>
                        )}
                        
                        {user.email && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Email</Typography>
                            <Typography variant="body2">{user.email}</Typography>
                          </Box>
                        )}
                        
                        {user.phone && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Phone</Typography>
                            <Typography variant="body2">{user.phone}</Typography>
                          </Box>
                        )}
                        
                        {user.skype && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Skype</Typography>
                            <Typography variant="body2">{user.skype}</Typography>
                          </Box>
                        )}
                        
                        {(user.statusText || user.statusEmoji) && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Status</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              {user.statusEmoji && (
                                <Typography variant="body2">{user.statusEmoji}</Typography>
                              )}
                              <Typography variant="body2">
                                {user.statusText || 'No status'}
                              </Typography>
                            </Box>
                          </Box>
                        )}
                        
                        {user.presence && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Presence</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Box
                                sx={{
                                  width: 10,
                                  height: 10,
                                  bgcolor: user.isOnline ? 'success.main' : 'text.disabled',
                                  borderRadius: '50%',
                                }}
                              />
                              <Typography variant="body2">
                                {user.isOnline ? 'Active' : 'Away'}
                              </Typography>
                            </Box>
                          </Box>
                        )}
                        
                        {(user.tz || user.tzLabel) && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Timezone</Typography>
                            <Typography variant="body2">
                              {user.tzLabel || user.tz}
                              {user.tzOffset && ` (UTC${user.tzOffset >= 0 ? '+' : ''}${user.tzOffset / 3600})`}
                            </Typography>
                          </Box>
                        )}
                        {user.id && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">User ID</Typography>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                              {user.id}
                            </Typography>
                          </Box>
                        )}
                        
                        {user.teamId && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Team ID</Typography>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                              {user.teamId}
                            </Typography>
                          </Box>
                        )}
                        
                        {user.updated && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Last Updated</Typography>
                            <Typography variant="body2">
                              {new Date(user.updated * 1000).toLocaleString()}
                            </Typography>
                          </Box>
                        )}
                        
                        {user.lastSyncedAt && (
                          <Box>
                            <Typography variant="caption" color="text.secondary">Last Synced</Typography>
                            <Typography variant="body2">
                              {new Date(user.lastSyncedAt).toLocaleString()}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </Paper>
                  </Fade>
                )}
              </Popper>
            </Collapse>
          ))}
        </TransitionGroup>
      </Box>

      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
            color="primary"
          />
        </Box>
      )}
    </Box>
  );
};

export default UserList;