const express = require('express');
const { body, validationResult } = require('express-validator');
const Comment = require('../models/Comment');
const Video = require('../models/Video');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Add comment to video
router.post('/', auth, [
  body('content')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment content is required and must be less than 1000 characters'),
  body('videoId')
    .isMongoId()
    .withMessage('Valid video ID is required'),
  body('parentCommentId')
    .optional()
    .isMongoId()
    .withMessage('Valid parent comment ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { content, videoId, parentCommentId } = req.body;

    // Check if video exists
    const video = await Video.findById(videoId);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if parent comment exists (for replies)
    if (parentCommentId) {
      const parentComment = await Comment.findById(parentCommentId);
      if (!parentComment) {
        return res.status(404).json({ message: 'Parent comment not found' });
      }
      if (parentComment.video.toString() !== videoId) {
        return res.status(400).json({ message: 'Parent comment does not belong to this video' });
      }
    }

    const comment = new Comment({
      content,
      author: req.user._id,
      video: videoId,
      parentComment: parentCommentId || null
    });

    await comment.save();
    await comment.populate('author', 'username avatar');

    // Add comment to video's comments array
    video.comments.push(comment._id);
    await video.save();

    // Add reply to parent comment if it's a reply
    if (parentCommentId) {
      await Comment.findByIdAndUpdate(parentCommentId, {
        $push: { replies: comment._id }
      });
    }

    res.status(201).json({
      message: 'Comment added successfully',
      comment
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get comments for a video
router.get('/video/:videoId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Get top-level comments (not replies)
    const comments = await Comment.find({
      video: req.params.videoId,
      parentComment: null
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'username avatar')
      .populate({
        path: 'replies',
        populate: {
          path: 'author',
          select: 'username avatar'
        },
        options: { sort: { createdAt: 1 } }
      });

    const total = await Comment.countDocuments({
      video: req.params.videoId,
      parentComment: null
    });

    res.json({
      comments,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Like/Unlike comment
router.post('/:id/like', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const userId = req.user._id;
    const likeIndex = comment.likes.findIndex(like => like.user.toString() === userId.toString());
    const dislikeIndex = comment.dislikes.findIndex(dislike => dislike.user.toString() === userId.toString());

    // Remove dislike if exists
    if (dislikeIndex > -1) {
      comment.dislikes.splice(dislikeIndex, 1);
    }

    // Toggle like
    if (likeIndex > -1) {
      comment.likes.splice(likeIndex, 1);
    } else {
      comment.likes.push({ user: userId });
    }

    await comment.save();

    res.json({
      message: likeIndex > -1 ? 'Like removed' : 'Comment liked',
      likeCount: comment.likeCount,
      dislikeCount: comment.dislikeCount
    });
  } catch (error) {
    console.error('Like comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Dislike comment
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const userId = req.user._id;
    const likeIndex = comment.likes.findIndex(like => like.user.toString() === userId.toString());
    const dislikeIndex = comment.dislikes.findIndex(dislike => dislike.user.toString() === userId.toString());

    // Remove like if exists
    if (likeIndex > -1) {
      comment.likes.splice(likeIndex, 1);
    }

    // Toggle dislike
    if (dislikeIndex > -1) {
      comment.dislikes.splice(dislikeIndex, 1);
    } else {
      comment.dislikes.push({ user: userId });
    }

    await comment.save();

    res.json({
      message: dislikeIndex > -1 ? 'Dislike removed' : 'Comment disliked',
      likeCount: comment.likeCount,
      dislikeCount: comment.dislikeCount
    });
  } catch (error) {
    console.error('Dislike comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update comment
router.patch('/:id', auth, [
  body('content')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment content is required and must be less than 1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this comment' });
    }

    comment.content = req.body.content;
    comment.isEdited = true;
    comment.editedAt = new Date();

    await comment.save();
    await comment.populate('author', 'username avatar');

    res.json({
      message: 'Comment updated successfully',
      comment
    });
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete comment
router.delete('/:id', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    // Delete all replies to this comment
    await Comment.deleteMany({ parentComment: comment._id });

    // Remove comment from video's comments array
    await Video.findByIdAndUpdate(comment.video, {
      $pull: { comments: comment._id }
    });

    // Remove comment from parent comment's replies array if it's a reply
    if (comment.parentComment) {
      await Comment.findByIdAndUpdate(comment.parentComment, {
        $pull: { replies: comment._id }
      });
    }

    await Comment.findByIdAndDelete(req.params.id);

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;