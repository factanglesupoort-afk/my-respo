export interface User {
  id: string;
  username: string;
  email: string;
  channelName: string;
  channelDescription?: string;
  avatar?: string;
  subscriberCount: number;
  subscriptionCount: number;
  totalViews: number;
  isVerified: boolean;
  createdAt: string;
  isSubscribed?: boolean;
}

export interface Video {
  _id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  duration: number;
  fileSize: number;
  category: string;
  tags: string[];
  uploader: User;
  views: number;
  likes: Like[];
  dislikes: Dislike[];
  comments: Comment[];
  isPublic: boolean;
  isProcessing: boolean;
  quality: VideoQuality[];
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
}

export interface Like {
  user: string;
  likedAt: string;
}

export interface Dislike {
  user: string;
  dislikedAt: string;
}

export interface Comment {
  _id: string;
  content: string;
  author: User;
  video: string;
  parentComment?: string;
  replies: Comment[];
  likes: Like[];
  dislikes: Dislike[];
  isEdited: boolean;
  editedAt?: string;
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  dislikeCount: number;
  replyCount: number;
}

export interface VideoQuality {
  resolution: string;
  url: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  errors?: { msg: string }[];
}

export interface PaginationData {
  current: number;
  pages: number;
  total: number;
}

export interface VideosResponse {
  videos: Video[];
  pagination: PaginationData;
}

export interface CommentsResponse {
  comments: Comment[];
  pagination: PaginationData;
}

export interface UserInteraction {
  liked: boolean;
  disliked: boolean;
  subscribed: boolean;
}

export interface VideoWithInteraction {
  video: Video;
  userInteraction?: UserInteraction;
}

export interface UploadProgress {
  percentage: number;
  stage: 'uploading' | 'processing' | 'complete' | 'error';
  message?: string;
}

export interface SearchFilters {
  category?: string;
  sortBy?: 'recent' | 'popular' | 'oldest';
  page?: number;
  limit?: number;
}

export interface VideoFormData {
  title: string;
  description: string;
  category: string;
  tags: string[];
  isPublic: boolean;
  video: File | null;
}