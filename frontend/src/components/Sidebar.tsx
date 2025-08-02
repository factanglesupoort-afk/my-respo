import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Typography,
  Avatar,
  Toolbar,
} from '@mui/material';
import {
  Home,
  Whatshot,
  Subscriptions,
  VideoLibrary,
  History,
  WatchLater,
  ThumbUp,
  ExpandLess,
  ExpandMore,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const drawerWidth = 240;

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const isSelected = (path: string) => {
    return location.pathname === path;
  };

  const mainMenuItems = [
    { text: 'Home', icon: <Home />, path: '/' },
    { text: 'Trending', icon: <Whatshot />, path: '/trending' },
  ];

  const authMenuItems = [
    { text: 'Subscriptions', icon: <Subscriptions />, path: '/subscriptions' },
    { text: 'Library', icon: <VideoLibrary />, path: '/library' },
    { text: 'History', icon: <History />, path: '/history' },
    { text: 'Watch Later', icon: <WatchLater />, path: '/watch-later' },
    { text: 'Liked Videos', icon: <ThumbUp />, path: '/liked' },
  ];

  // Mock subscriptions - in real app this would come from API
  const subscriptions = [
    { id: '1', name: 'Tech Channel', avatar: '' },
    { id: '2', name: 'Music World', avatar: '' },
    { id: '3', name: 'Gaming Hub', avatar: '' },
  ];

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          borderRight: '1px solid #333',
        },
      }}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto' }}>
        {/* Main Navigation */}
        <List>
          {mainMenuItems.map((item) => (
            <ListItem key={item.text} disablePadding>
              <ListItemButton
                selected={isSelected(item.path)}
                onClick={() => handleNavigation(item.path)}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  },
                }}
              >
                <ListItemIcon sx={{ color: 'inherit' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        <Divider />

        {/* Authenticated User Menu */}
        {isAuthenticated && (
          <>
            <List>
              {authMenuItems.map((item) => (
                <ListItem key={item.text} disablePadding>
                  <ListItemButton
                    selected={isSelected(item.path)}
                    onClick={() => handleNavigation(item.path)}
                    sx={{
                      '&.Mui-selected': {
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      },
                    }}
                  >
                    <ListItemIcon sx={{ color: 'inherit' }}>
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText primary={item.text} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>

            <Divider />

            {/* Subscriptions */}
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2" color="text.secondary">
                SUBSCRIPTIONS
              </Typography>
            </Box>
            <List>
              {subscriptions.map((subscription) => (
                <ListItem key={subscription.id} disablePadding>
                  <ListItemButton
                    onClick={() => handleNavigation(`/channel/${subscription.id}`)}
                  >
                    <ListItemIcon>
                      <Avatar
                        src={subscription.avatar}
                        alt={subscription.name}
                        sx={{ width: 24, height: 24 }}
                      >
                        {subscription.name.charAt(0)}
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText 
                      primary={subscription.name}
                      sx={{
                        '& .MuiListItemText-primary': {
                          fontSize: '0.875rem',
                        },
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </>
        )}

        {/* Sign in prompt for non-authenticated users */}
        {!isAuthenticated && (
          <Box sx={{ px: 2, py: 2 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Sign in to like videos, comment, and subscribe.
            </Typography>
            <ListItemButton
              onClick={() => handleNavigation('/login')}
              sx={{
                border: '1px solid #333',
                borderRadius: 1,
                mt: 1,
              }}
            >
              <ListItemIcon>
                <Home />
              </ListItemIcon>
              <ListItemText primary="Sign In" />
            </ListItemButton>
          </Box>
        )}
      </Box>
    </Drawer>
  );
};

export default Sidebar;