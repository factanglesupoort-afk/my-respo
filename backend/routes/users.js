const express = require('express');
const User = require('../models/User');
const Video = require('../models/Video');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Get user profile/channel
router.get('/:userId', optionalAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .select('-password -email')
      .populate('subscribers', 'username channelName avatar')
      .populate('subscribedTo', 'username channelName avatar');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if current user is subscribed to this user
    let isSubscribed = false;
    if (req.user) {
      isSubscribed = user.subscribers.some(sub => sub._id.toString() === req.user._id.toString());
    }

    res.json({
      user: {
        id: user._id,
        username: user.username,
        channelName: user.channelName,
        channelDescription: user.channelDescription,
        avatar: user.avatar,
        subscriberCount: user.subscriberCount,
        totalViews: user.totalViews,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        isSubscribed
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Subscribe/Unsubscribe to user
router.post('/:userId/subscribe', auth, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id;

    if (targetUserId === currentUserId.toString()) {
      return res.status(400).json({ message: 'Cannot subscribe to yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isSubscribed = targetUser.subscribers.includes(currentUserId);

    if (isSubscribed) {
      // Unsubscribe
      targetUser.subscribers.pull(currentUserId);
      currentUser.subscribedTo.pull(targetUserId);
    } else {
      // Subscribe
      targetUser.subscribers.push(currentUserId);
      currentUser.subscribedTo.push(targetUserId);
    }

    await targetUser.save();
    await currentUser.save();

    res.json({
      message: isSubscribed ? 'Unsubscribed successfully' : 'Subscribed successfully',
      isSubscribed: !isSubscribed,
      subscriberCount: targetUser.subscriberCount
    });
  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's subscriptions
router.get('/:userId/subscriptions', optionalAuth, async (req, res) => {
  try {
    // Check if user can view subscriptions (privacy check)
    if (req.params.userId !== req.user?._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view subscriptions' });
    }

    const user = await User.findById(req.params.userId)
      .populate('subscribedTo', 'username channelName avatar subscriberCount totalViews')
      .select('subscribedTo');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      subscriptions: user.subscribedTo
    });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's subscribers
router.get('/:userId/subscribers', optionalAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.params.userId)
      .populate({
        path: 'subscribers',
        select: 'username channelName avatar subscriberCount',
        options: {
          skip,
          limit,
          sort: { createdAt: -1 }
        }
      })
      .select('subscribers');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const totalSubscribers = await User.findById(req.params.userId).select('subscribers');

    res.json({
      subscribers: user.subscribers,
      pagination: {
        current: page,
        pages: Math.ceil(totalSubscribers.subscribers.length / limit),
        total: totalSubscribers.subscribers.length
      }
    });
  } catch (error) {
    console.error('Get subscribers error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search users/channels
router.get('/search/channels', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { channelName: { $regex: query, $options: 'i' } },
        { channelDescription: { $regex: query, $options: 'i' } }
      ]
    })
      .select('-password -email')
      .sort({ subscriberCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { channelName: { $regex: query, $options: 'i' } },
        { channelDescription: { $regex: query, $options: 'i' } }
      ]
    });

    res.json({
      users: users.map(user => ({
        id: user._id,
        username: user.username,
        channelName: user.channelName,
        channelDescription: user.channelDescription,
        avatar: user.avatar,
        subscriberCount: user.subscriberCount,
        totalViews: user.totalViews,
        isVerified: user.isVerified
      })),
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get subscription feed (videos from subscribed channels)
router.get('/:userId/feed', auth, async (req, res) => {
  try {
    if (req.params.userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this feed' });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.params.userId).select('subscribedTo');
    
    if (!user || user.subscribedTo.length === 0) {
      return res.json({
        videos: [],
        pagination: { current: 1, pages: 0, total: 0 }
      });
    }

    const videos = await Video.find({
      uploader: { $in: user.subscribedTo },
      isPublic: true
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('uploader', 'username channelName avatar')
      .select('-__v');

    const total = await Video.countDocuments({
      uploader: { $in: user.subscribedTo },
      isPublic: true
    });

    res.json({
      videos,
      pagination: {
        current: page,
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get subscription feed error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;