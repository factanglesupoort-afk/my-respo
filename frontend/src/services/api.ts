import axios from 'axios';
import {
  AuthResponse,
  Video,
  VideosResponse,
  VideoWithInteraction,
  Comment,
  CommentsResponse,
  User,
  VideoFormData,
  SearchFilters
} from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (userData: {
    username: string;
    email: string;
    password: string;
    channelName: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  login: async (credentials: {
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  getCurrentUser: async (): Promise<{ user: User }> => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  updateProfile: async (profileData: {
    channelName?: string;
    channelDescription?: string;
  }): Promise<{ user: User }> => {
    const response = await api.patch('/auth/profile', profileData);
    return response.data;
  },
};

// Video API
export const videoAPI = {
  getVideos: async (filters: SearchFilters = {}): Promise<VideosResponse> => {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());

    const response = await api.get(`/videos?${params.toString()}`);
    return response.data;
  },

  getVideo: async (videoId: string): Promise<VideoWithInteraction> => {
    const response = await api.get(`/videos/${videoId}`);
    return response.data;
  },

  uploadVideo: async (
    formData: FormData,
    onProgress?: (progress: number) => void
  ): Promise<{ video: Video }> => {
    const response = await api.post('/videos/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    });
    return response.data;
  },

  updateVideo: async (
    videoId: string,
    updateData: Partial<VideoFormData>
  ): Promise<{ video: Video }> => {
    const response = await api.patch(`/videos/${videoId}`, updateData);
    return response.data;
  },

  deleteVideo: async (videoId: string): Promise<{ message: string }> => {
    const response = await api.delete(`/videos/${videoId}`);
    return response.data;
  },

  likeVideo: async (videoId: string): Promise<{ likeCount: number; dislikeCount: number }> => {
    const response = await api.post(`/videos/${videoId}/like`);
    return response.data;
  },

  dislikeVideo: async (videoId: string): Promise<{ likeCount: number; dislikeCount: number }> => {
    const response = await api.post(`/videos/${videoId}/dislike`);
    return response.data;
  },

  searchVideos: async (query: string, filters: SearchFilters = {}): Promise<VideosResponse> => {
    const params = new URLSearchParams();
    params.append('search', query);
    if (filters.category) params.append('category', filters.category);
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());

    const response = await api.get(`/videos?${params.toString()}`);
    return response.data;
  },

  getTrendingVideos: async (): Promise<{ videos: Video[] }> => {
    const response = await api.get('/videos/trending/videos');
    return response.data;
  },

  getUserVideos: async (userId: string, page = 1): Promise<VideosResponse> => {
    const response = await api.get(`/videos/user/${userId}?page=${page}`);
    return response.data;
  },

  getStreamUrl: (videoId: string): string => {
    return `${API_BASE_URL}/videos/${videoId}/stream`;
  },
};

// Comment API
export const commentAPI = {
  getComments: async (videoId: string, page = 1): Promise<CommentsResponse> => {
    const response = await api.get(`/comments/video/${videoId}?page=${page}`);
    return response.data;
  },

  addComment: async (commentData: {
    content: string;
    videoId: string;
    parentCommentId?: string;
  }): Promise<{ comment: Comment }> => {
    const response = await api.post('/comments', commentData);
    return response.data;
  },

  updateComment: async (commentId: string, content: string): Promise<{ comment: Comment }> => {
    const response = await api.patch(`/comments/${commentId}`, { content });
    return response.data;
  },

  deleteComment: async (commentId: string): Promise<{ message: string }> => {
    const response = await api.delete(`/comments/${commentId}`);
    return response.data;
  },

  likeComment: async (commentId: string): Promise<{ likeCount: number; dislikeCount: number }> => {
    const response = await api.post(`/comments/${commentId}/like`);
    return response.data;
  },

  dislikeComment: async (commentId: string): Promise<{ likeCount: number; dislikeCount: number }> => {
    const response = await api.post(`/comments/${commentId}/dislike`);
    return response.data;
  },
};

// User API
export const userAPI = {
  getUser: async (userId: string): Promise<{ user: User }> => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  subscribeToUser: async (userId: string): Promise<{ isSubscribed: boolean; subscriberCount: number }> => {
    const response = await api.post(`/users/${userId}/subscribe`);
    return response.data;
  },

  getUserSubscriptions: async (userId: string): Promise<{ subscriptions: User[] }> => {
    const response = await api.get(`/users/${userId}/subscriptions`);
    return response.data;
  },

  getUserSubscribers: async (userId: string, page = 1): Promise<{ subscribers: User[] }> => {
    const response = await api.get(`/users/${userId}/subscribers?page=${page}`);
    return response.data;
  },

  searchUsers: async (query: string, page = 1): Promise<{ users: User[] }> => {
    const response = await api.get(`/users/search/channels?q=${query}&page=${page}`);
    return response.data;
  },

  getSubscriptionFeed: async (userId: string, page = 1): Promise<VideosResponse> => {
    const response = await api.get(`/users/${userId}/feed?page=${page}`);
    return response.data;
  },
};

export default api;