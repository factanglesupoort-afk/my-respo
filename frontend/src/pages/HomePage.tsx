import React, { useState } from 'react';
import {
  Container,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Typography,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { videoAPI } from '../services/api';
import { Video } from '../types';
import { formatDistanceToNow } from 'date-fns';

const categories = [
  'All',
  'Gaming',
  'Music',
  'Education',
  'Entertainment',
  'News',
  'Sports',
  'Technology',
  'Travel',
  'Cooking',
];

const VideoCard: React.FC<{ video: Video }> = ({ video }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/watch/${video._id}`);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatViews = (views: number) => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M views`;
    } else if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K views`;
    }
    return `${views} views`;
  };

  return (
    <Card
      sx={{
        cursor: 'pointer',
        transition: 'transform 0.2s',
        '&:hover': {
          transform: 'scale(1.02)',
        },
      }}
      onClick={handleClick}
    >
      <Box sx={{ position: 'relative' }}>
        <CardMedia
          component="img"
          height="200"
          image={video.thumbnailUrl || '/api/placeholder-thumbnail.jpg'}
          alt={video.title}
          sx={{ objectFit: 'cover' }}
        />
        {video.duration > 0 && (
          <Chip
            label={formatDuration(video.duration)}
            size="small"
            sx={{
              position: 'absolute',
              bottom: 8,
              right: 8,
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              fontSize: '0.75rem',
            }}
          />
        )}
      </Box>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Avatar
            src={video.uploader.avatar}
            alt={video.uploader.channelName}
            sx={{ width: 36, height: 36, mt: 0.5 }}
          >
            {video.uploader.channelName.charAt(0).toUpperCase()}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 500,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                lineHeight: 1.3,
                mb: 0.5,
              }}
            >
              {video.title}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 0.5 }}
            >
              {video.uploader.channelName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {formatViews(video.views)} • {formatDistanceToNow(new Date(video.createdAt), { addSuffix: true })}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

const HomePage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'oldest'>('recent');

  const { data, isLoading, error } = useQuery({
    queryKey: ['videos', selectedCategory, sortBy],
    queryFn: () => videoAPI.getVideos({
      category: selectedCategory === 'All' ? undefined : selectedCategory,
      sortBy,
      limit: 20,
    }),
  });

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
  };

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <Alert severity="error">
          Failed to load videos. Please try again later.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 2 }}>
      {/* Category Filter */}
      <Box sx={{ mb: 3, overflowX: 'auto' }}>
        <Box sx={{ display: 'flex', gap: 1, minWidth: 'max-content', pb: 1 }}>
          {categories.map((category) => (
            <Chip
              key={category}
              label={category}
              variant={selectedCategory === category ? 'filled' : 'outlined'}
              onClick={() => handleCategoryChange(category)}
              sx={{
                backgroundColor: selectedCategory === category ? 'primary.main' : 'transparent',
                color: selectedCategory === category ? 'white' : 'text.primary',
                '&:hover': {
                  backgroundColor: selectedCategory === category ? 'primary.dark' : 'rgba(255, 255, 255, 0.08)',
                },
              }}
            />
          ))}
        </Box>
      </Box>

      {/* Loading State */}
      {isLoading && (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress />
        </Box>
      )}

      {/* Video Grid */}
      {data && (
        <Grid container spacing={2}>
          {data.videos.map((video) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={video._id}>
              <VideoCard video={video} />
            </Grid>
          ))}
        </Grid>
      )}

      {/* Empty State */}
      {data && data.videos.length === 0 && (
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          py={8}
        >
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No videos found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try selecting a different category or check back later.
          </Typography>
        </Box>
      )}
    </Container>
  );
};

export default HomePage;