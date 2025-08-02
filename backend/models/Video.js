const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    default: '',
    maxlength: 5000
  },
  videoUrl: {
    type: String,
    required: true
  },
  thumbnailUrl: {
    type: String,
    default: ''
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  fileSize: {
    type: Number, // in bytes
    default: 0
  },
  category: {
    type: String,
    enum: ['Gaming', 'Music', 'Education', 'Entertainment', 'News', 'Sports', 'Technology', 'Travel', 'Cooking', 'Other'],
    default: 'Other'
  },
  tags: [{
    type: String,
    trim: true
  }],
  uploader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  views: {
    type: Number,
    default: 0
  },
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    likedAt: {
      type: Date,
      default: Date.now
    }
  }],
  dislikes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    dislikedAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment'
  }],
  isPublic: {
    type: Boolean,
    default: true
  },
  isProcessing: {
    type: Boolean,
    default: false
  },
  quality: [{
    resolution: String, // '720p', '1080p', etc.
    url: String
  }]
}, {
  timestamps: true
});

// Index for search functionality
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });
videoSchema.index({ uploader: 1, createdAt: -1 });
videoSchema.index({ views: -1 });
videoSchema.index({ createdAt: -1 });

// Virtual for like count
videoSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

// Virtual for dislike count
videoSchema.virtual('dislikeCount').get(function() {
  return this.dislikes.length;
});

// Virtual for comment count
videoSchema.virtual('commentCount').get(function() {
  return this.comments.length;
});

// Method to check if user liked the video
videoSchema.methods.isLikedBy = function(userId) {
  return this.likes.some(like => like.user.toString() === userId.toString());
};

// Method to check if user disliked the video
videoSchema.methods.isDislikedBy = function(userId) {
  return this.dislikes.some(dislike => dislike.user.toString() === userId.toString());
};

videoSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Video', videoSchema);