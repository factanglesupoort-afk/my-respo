# YouTube Clone

A full-stack YouTube-like video sharing platform built with React, Node.js, Express, MongoDB, and Material-UI.

## Features

### 🎥 Core Features
- **Video Upload & Streaming**: Upload videos with metadata and stream them with adaptive quality
- **User Authentication**: Secure registration and login system with JWT tokens
- **Channel Management**: Create and customize your channel profile
- **Video Management**: Upload, edit, delete, and manage your videos
- **Like/Dislike System**: Interact with videos through likes and dislikes
- **Comments & Replies**: Comment on videos and reply to other comments
- **Subscriptions**: Subscribe to channels and get personalized feed
- **Search & Discovery**: Search videos by title, description, and tags
- **Categories & Filtering**: Browse videos by categories with sorting options

### 🎨 UI/UX Features
- **Dark Theme**: YouTube-like dark theme design
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Modern UI**: Material-UI components with smooth animations
- **Real-time Updates**: Dynamic content updates without page refresh

### 🔒 Security Features
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Server-side validation for all user inputs
- **Rate Limiting**: Protection against API abuse
- **CORS Protection**: Configured cross-origin resource sharing
- **Helmet Security**: Security headers for production

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Material-UI (MUI)** for UI components
- **React Router** for navigation
- **TanStack Query** for data fetching and caching
- **Axios** for HTTP requests
- **React Player** for video playback

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Multer** for file uploads
- **Bcrypt** for password hashing
- **Express Validator** for input validation

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd youtube-clone
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up environment variables**
   
   Backend (`backend/.env`):
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/youtube-clone
   JWT_SECRET=your_super_secure_jwt_secret_here
   JWT_EXPIRE=7d
   NODE_ENV=development
   ```

   Frontend (`frontend/.env`):
   ```env
   REACT_APP_API_URL=http://localhost:5000/api
   ```

4. **Start MongoDB**
   - If using local MongoDB: `mongod`
   - If using MongoDB Atlas: Update the connection string in backend/.env

5. **Run the application**
   ```bash
   # Development mode (runs both frontend and backend)
   npm run dev
   
   # Or run separately:
   npm run server  # Backend only
   npm run client  # Frontend only
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/api

## Project Structure

```
youtube-clone/
├── backend/                 # Node.js/Express backend
│   ├── models/             # MongoDB models
│   ├── routes/             # API routes
│   ├── middleware/         # Custom middleware
│   ├── uploads/            # Uploaded video files
│   ├── utils/              # Utility functions
│   ├── .env                # Environment variables
│   └── server.js           # Entry point
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── contexts/       # React contexts
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   └── package.json
└── package.json            # Root package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PATCH /api/auth/profile` - Update user profile

### Videos
- `GET /api/videos` - Get all videos (with filtering)
- `GET /api/videos/:id` - Get single video
- `POST /api/videos/upload` - Upload new video
- `PATCH /api/videos/:id` - Update video
- `DELETE /api/videos/:id` - Delete video
- `POST /api/videos/:id/like` - Like/unlike video
- `POST /api/videos/:id/dislike` - Dislike video
- `GET /api/videos/:id/stream` - Stream video file

### Comments
- `GET /api/comments/video/:videoId` - Get video comments
- `POST /api/comments` - Add comment
- `PATCH /api/comments/:id` - Update comment
- `DELETE /api/comments/:id` - Delete comment
- `POST /api/comments/:id/like` - Like comment

### Users
- `GET /api/users/:userId` - Get user profile
- `POST /api/users/:userId/subscribe` - Subscribe/unsubscribe
- `GET /api/users/:userId/subscriptions` - Get user subscriptions
- `GET /api/users/search/channels` - Search channels

## Development

### Adding New Features
1. Create new models in `backend/models/`
2. Add API routes in `backend/routes/`
3. Create frontend components in `frontend/src/components/`
4. Add new pages in `frontend/src/pages/`
5. Update types in `frontend/src/types/`

### Database Schema
- **Users**: User accounts and channel information
- **Videos**: Video metadata and file information
- **Comments**: Video comments with reply support
- **Likes/Dislikes**: User interactions with videos and comments

## Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables for Production
- Set `NODE_ENV=production`
- Use production MongoDB URI
- Generate secure JWT secret
- Configure CORS origins
- Set up file storage (local or cloud)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Inspired by YouTube's user interface and functionality
- Built with modern web development best practices
- Uses Material-UI for consistent and accessible design