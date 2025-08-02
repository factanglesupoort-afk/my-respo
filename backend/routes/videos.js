const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, validationResult } = require('express-validator');
const Video = require('../models/Video');
const User = require('../models/User');
const Comment = require('../models/Comment');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Configure multer for video uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `video-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /mp4|avi|mov|wmv|flv|webm|mkv/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'));
    }
  }
});

// Upload video
router.post('/upload', auth, upload.single('video'), [
  body('title')
    .isLength({ min: 1, max: 100 })
    .withMessage('Title is required and must be less than 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 5000 })
    .withMessage('Description must be less than 5000 characters'),
  body('category')
    .optional()
    .isIn(['Gaming', 'Music', 'Education', 'Entertainment', 'News', 'Sports', 'Technology', 'Travel', 'Cooking', 'Other'])
    .withMessage('Invalid category'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Video file is required' });
    }

    const { title, description, category, isPublic } = req.body;
    let tags = [];
    
    if (req.body.tags) {
      tags = Array.isArray(req.body.tags) ? req.body.tags : JSON.parse(req.body.tags);
    }

    const video = new Video({
      title,
      description: description || '',
      videoUrl: `/uploads/${req.file.filename}`,
      category: category || 'Other',
      tags: tags.filter(tag => tag && tag.trim().length > 0),
      uploader: req.user._id,
      fileSize: req.file.size,
      isPublic: isPublic !== 'false'
    });

    await video.save();

    // Populate uploader info
    await video.populate('uploader', 'username channelName avatar');

    res.status(201).json({
      message: 'Video uploaded successfully',
      video
    });
  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({ message: 'Server error during video upload' });
  }
});

// Get all videos (public feed)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const search = req.query.search;
    const category = req.query.category;
    const sortBy = req.query.sortBy || 'recent'; // recent, popular, oldest

    let query = { isPublic: true };
    let sort = {};

    // Search functionality
    if (search) {
      query.$text = { $search: search };
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Sorting
    switch (sortBy) {
      case 'popular':
        sort = { views: -1 };
        break;
      case 'oldest':
        sort = { createdAt: 1 };
        break;
      default:
        sort = { createdAt: -1 };
    }

    const videos = await Video.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('uploader', 'username channelName avatar subscriberCount')
      .select('-__v');

    const total = await Video.countDocuments(query);

    res.json({
      videos,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single video
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('uploader', 'username channelName avatar subscriberCount totalViews createdAt')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username avatar'
        },
        options: { sort: { createdAt: -1 } }
      });

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if video is public or user is the owner
    if (!video.isPublic && (!req.user || req.user._id.toString() !== video.uploader._id.toString())) {
      return res.status(403).json({ message: 'Video is private' });
    }

    // Increment view count
    video.views += 1;
    await video.save();

    // Check if user liked/disliked the video
    let userInteraction = null;
    if (req.user) {
      userInteraction = {
        liked: video.isLikedBy(req.user._id),
        disliked: video.isDislikedBy(req.user._id),
        subscribed: video.uploader.subscribers.includes(req.user._id)
      };
    }

    res.json({
      video,
      userInteraction
    });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Stream video file
router.get('/:id/stream', async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const videoPath = path.join(__dirname, '..', video.videoUrl);
    
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ message: 'Video file not found' });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error('Stream video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Like/Unlike video
router.post('/:id/like', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const userId = req.user._id;
    const likeIndex = video.likes.findIndex(like => like.user.toString() === userId.toString());
    const dislikeIndex = video.dislikes.findIndex(dislike => dislike.user.toString() === userId.toString());

    // Remove dislike if exists
    if (dislikeIndex > -1) {
      video.dislikes.splice(dislikeIndex, 1);
    }

    // Toggle like
    if (likeIndex > -1) {
      video.likes.splice(likeIndex, 1);
    } else {
      video.likes.push({ user: userId });
    }

    await video.save();

    res.json({
      message: likeIndex > -1 ? 'Like removed' : 'Video liked',
      likeCount: video.likeCount,
      dislikeCount: video.dislikeCount
    });
  } catch (error) {
    console.error('Like video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Dislike video
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const userId = req.user._id;
    const likeIndex = video.likes.findIndex(like => like.user.toString() === userId.toString());
    const dislikeIndex = video.dislikes.findIndex(dislike => dislike.user.toString() === userId.toString());

    // Remove like if exists
    if (likeIndex > -1) {
      video.likes.splice(likeIndex, 1);
    }

    // Toggle dislike
    if (dislikeIndex > -1) {
      video.dislikes.splice(dislikeIndex, 1);
    } else {
      video.dislikes.push({ user: userId });
    }

    await video.save();

    res.json({
      message: dislikeIndex > -1 ? 'Dislike removed' : 'Video disliked',
      likeCount: video.likeCount,
      dislikeCount: video.dislikeCount
    });
  } catch (error) {
    console.error('Dislike video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's videos
router.get('/user/:userId', optionalAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let query = { uploader: req.params.userId };
    
    // Only show public videos unless it's the owner
    if (!req.user || req.user._id.toString() !== req.params.userId) {
      query.isPublic = true;
    }

    const videos = await Video.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('uploader', 'username channelName avatar')
      .select('-__v');

    const total = await Video.countDocuments(query);

    res.json({
      videos,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get user videos error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update video
router.patch('/:id', auth, [
  body('title')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 5000 })
    .withMessage('Description must be less than 5000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user is the owner
    if (video.uploader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this video' });
    }

    const { title, description, category, isPublic } = req.body;
    let { tags } = req.body;

    if (title) video.title = title;
    if (description !== undefined) video.description = description;
    if (category) video.category = category;
    if (isPublic !== undefined) video.isPublic = isPublic;
    if (tags) {
      tags = Array.isArray(tags) ? tags : JSON.parse(tags);
      video.tags = tags.filter(tag => tag && tag.trim().length > 0);
    }

    await video.save();

    res.json({
      message: 'Video updated successfully',
      video
    });
  } catch (error) {
    console.error('Update video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete video
router.delete('/:id', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user is the owner
    if (video.uploader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this video' });
    }

    // Delete video file
    const videoPath = path.join(__dirname, '..', video.videoUrl);
    if (fs.existsSync(videoPath)) {
      fs.unlinkSync(videoPath);
    }

    // Delete associated comments
    await Comment.deleteMany({ video: video._id });

    // Delete video document
    await Video.findByIdAndDelete(req.params.id);

    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get trending videos
router.get('/trending/videos', async (req, res) => {
  try {
    const videos = await Video.find({ isPublic: true })
      .sort({ views: -1, createdAt: -1 })
      .limit(20)
      .populate('uploader', 'username channelName avatar')
      .select('-__v');

    res.json({ videos });
  } catch (error) {
    console.error('Get trending videos error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;