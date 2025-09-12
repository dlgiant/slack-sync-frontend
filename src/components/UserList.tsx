import React, { useEffect, useState, useCallback, useMemo } from 'react';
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
import { Search, Sync, Person, FilterList, ExpandMore, ExpandLess, Lock, AccessTime } from '@mui/icons-material';
import { getUsers, getUser, syncUsers } from '../services/api';
import { useWebSocket } from '../contexts/WebSocketContext';
import { User } from '../types/User';
import { useUserDurations } from '../hooks/useUserDurations';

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

  // Get socket from context
  const { socket } = useWebSocket();
  // Store filter refs to access current values in socket handlers
  const filtersRef = React.useRef({ searchTerm, onlineOnly });
  
  // Get user durations - memoize user IDs to prevent unnecessary hook re-runs
  const userIds = useMemo(() => users.map(user => user.id), [users]);
  const { formatUserDuration } = useUserDurations(userIds);
  
  // Update filter refs when they change
  React.useEffect(() => {
    filtersRef.current = { searchTerm, onlineOnly };
  }, [searchTerm, onlineOnly]);
  
  // Handle click outside to unlock tooltip
  useEffect(() => {
    const handleClickOutside = () => {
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
  
  // Set up WebSocket listeners
  useEffect(() => {
    if (!socket) {
      console.log('⏳ Waiting for WebSocket connection...');
      return;
    }
    
    console.log('🔌 Setting up WebSocket listeners in UserList');
    
    socket.on('userCreated', (user: User) => {
      console.log('📥 userCreated event received:', user);
      setUsers(prev => {
        const filters = filtersRef.current;
        // Only add if matches current filters
        if (filters.onlineOnly && !user.isOnline) return prev;
        if (filters.searchTerm && !user.name.toLowerCase().includes(filters.searchTerm.toLowerCase()) && 
            !user.realName?.toLowerCase().includes(filters.searchTerm.toLowerCase())) return prev;
        return [user, ...prev];
      });
      setTotal(prev => prev + 1);
    });
    
    socket.on('userUpdated', (updatedUser: User) => {
      console.log('📥 userUpdated event received:', updatedUser);
      setUsers(prev => {
        const filters = filtersRef.current;
        // Check if user should be filtered out
        if (filters.onlineOnly && !updatedUser.isOnline) {
          return prev.filter(user => user.id !== updatedUser.id);
        }
        if (filters.searchTerm && !updatedUser.name.toLowerCase().includes(filters.searchTerm.toLowerCase()) && 
            !updatedUser.realName?.toLowerCase().includes(filters.searchTerm.toLowerCase())) {
          return prev.filter(user => user.id !== updatedUser.id);
        }
        
        // Update the user if it's in the list
        const exists = prev.some(user => user.id === updatedUser.id);
        if (exists) {
          return prev.map(user => user.id === updatedUser.id ? updatedUser : user);
        } else {
          // Add user if it now matches filters
          return [updatedUser, ...prev];
        }
      });
      // Unlock tooltip if this user was locked
      if (lockedUserId === updatedUser.id) {
        setLockedUserId(null);
        setTooltipOpen(false);
        setHoveredUserId(null);
        setAnchorEl(null);
      }
    });
    
    socket.on('userDeleted', (userId: string) => {
      console.log('📥 userDeleted event received:', userId);
      setUsers(prev => prev.filter(user => user.id !== userId));
      setTotal(prev => prev - 1);
    });
    
    socket.on('userPresenceChanged', async (data: { userId: string; presence: string; isOnline: boolean; name: string }) => {
      console.log(`📥 userPresenceChanged event received for ${data.name}: ${data.presence} (online: ${data.isOnline})`);
      console.log('Event data:', data);
      
      setUsers(prev => {
        console.log('Current users before update:', prev.map(u => ({ id: u.id, name: u.name, isOnline: u.isOnline })));
        const filters = filtersRef.current;
        const userIndex = prev.findIndex(u => u.id === data.userId);
        console.log(`User ${data.userId} found at index: ${userIndex}`);
        
        if (userIndex !== -1) {
          // User exists in list - update their status
          const updated = [...prev];
          const oldUser = prev[userIndex];
          console.log(`Updating user ${oldUser.name}: isOnline ${oldUser.isOnline} -> ${data.isOnline}, presence ${oldUser.presence} -> ${data.presence}`);
          updated[userIndex] = { ...prev[userIndex], presence: data.presence, isOnline: data.isOnline };
          
          // Filter out offline users if onlineOnly is enabled
          if (filters.onlineOnly && !data.isOnline) {
            console.log(`Filtering out offline user ${data.name} due to onlineOnly filter`);
            return updated.filter(u => u.id !== data.userId);
          }
          console.log('Updated users:', updated.map(u => ({ id: u.id, name: u.name, isOnline: u.isOnline })));
          return updated;
        } else {
          // User not in list - if they're online and filters allow, fetch and add them
          console.log(`User ${data.userId} not found in current list`);
          if (data.isOnline && (!filters.onlineOnly || data.isOnline)) {
            console.log(`User ${data.name} came online and should be added to list - fetching full user data`);
            // Fetch the full user data and add to list
            fetchSingleUser(data.userId);
          }
        }
        return prev;
      });
    });
    
    // Cleanup listeners when socket changes or component unmounts
    return () => {
      if (socket) {
        console.log('🔌 Cleaning up UserList WebSocket listeners');
        socket.off('userCreated');
        socket.off('userUpdated');
        socket.off('userDeleted');
        socket.off('userPresenceChanged');
      }
    };
  }, [socket, lockedUserId]); // Re-setup when socket changes or tooltip is locked
  
  // Handle locked tooltip cleanup when user changes
  useEffect(() => {
    // This effect only handles cleanup of locked tooltips
    return () => {
      if (lockedUserId) {
        setLockedUserId(null);
        setTooltipOpen(false);
        setHoveredUserId(null);
        setAnchorEl(null);
      }
    };
  }, [lockedUserId]);
  
  const fetchUsers = useCallback(async () => {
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
  }, [page, searchTerm, onlineOnly]);
  
  // Single effect to handle both initial fetch and filter changes
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]); // This will trigger when fetchUsers dependencies change

  const fetchSingleUser = async (userId: string) => {
    try {
      console.log(`Fetching user data for ${userId}`);
      const user = await getUser(userId);
      console.log(`Fetched user:`, user);
      
      setUsers(prev => {
        // Check if user already exists
        const exists = prev.some(u => u.id === userId);
        if (!exists) {
          console.log(`Adding user ${user.name} to list`);
          return [user, ...prev];
        }
        return prev;
      });
    } catch (err) {
      console.error(`Failed to fetch user ${userId}:`, err);
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setError(null);
      const result = await syncUsers();
      console.log('Sync result:', result);
      // No need to refetch - WebSocket events will update the list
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
                      position: 'relative',
                      '&:hover': {
                        transform: 'translateY(-2px) scale(1.02)',
                        boxShadow: 3,
                      }
                    }}
                  >
                  {/* Duration Display - Top Right Corner */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      backgroundColor: user.isOnline ? 'success.main' : 'text.disabled',
                      color: 'white',
                      padding: '2px 6px',
                      borderRadius: '8px',
                      fontSize: '0.65rem',
                      fontWeight: 500,
                      zIndex: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      minWidth: '40px',
                      justifyContent: 'center',
                      opacity: 0.9,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }}
                  >
                    <AccessTime sx={{ fontSize: '0.75rem' }} />
                    <span>{formatUserDuration(user.id)}</span>
                  </Box>
                  {/* Lock Tooltip Hint - Only show on hover */}
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 8,
                      right: 8,
                      backgroundColor: 'rgba(0, 0, 0, 0.7)',
                      color: 'white',
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      zIndex: 10,
                      opacity: hoveredUserId === user.id && !lockedUserId ? 1 : 0,
                      transition: 'opacity 0.3s ease-in-out',
                      pointerEvents: 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Click to Lock (🔒) Tooltip
                  </Box>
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
                        
                        <Box>
                          <Typography variant="caption" color="text.secondary">Activity Duration</Typography>
                          <Typography variant="body2">
                            Today: {formatUserDuration(user.id)}
                          </Typography>
                        </Box>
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