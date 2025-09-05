# Slack Sync Frontend

A React-based web application for real-time Slack workspace user synchronization and management. This frontend provides a modern, responsive interface to view and manage Slack workspace users with real-time updates via WebSocket.

## Features

- 🔄 **Real-time Updates**: WebSocket-based live updates for user presence and status changes
- 👥 **User Management**: View all workspace users with detailed information
- 🟢 **Presence Tracking**: Real-time online/offline status indicators
- 🔍 **Smart Filtering**: Filter users by online status or search by name
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices
- 🔌 **Connection Status**: Visual indicator for WebSocket connection state
- 🎨 **Material-UI**: Clean, modern interface with Slack-inspired design

## Tech Stack

- **React 18** with TypeScript
- **Material-UI (MUI)** for component library
- **Socket.io Client** for WebSocket connections
- **Axios** for REST API calls
- **React Context** for state management

## Prerequisites

- Node.js 16+ and npm/yarn
- Backend server running (see [slack-sync-backend](https://github.com/dlgiant/slack-sync-backend))
- Slack workspace with OAuth app configured

## Installation

1. Clone the repository:
```bash
git clone https://github.com/dlgiant/slack-sync-frontend.git
cd slack-sync-frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
# For development (connecting to local backend)
cp .env.example .env.local
# Edit .env.local with your backend URL
```

## Environment Configuration

The app uses different configurations for development and production:

### Development (.env.development)
```env
REACT_APP_BACKEND_URL=https://your-ngrok-url.ngrok-free.app
```

### Production (.env.production)
```env
REACT_APP_BACKEND_URL=https://your-backend.railway.app
```

### Local Override (.env.local)
```env
REACT_APP_BACKEND_URL=http://localhost:3001
```

## Running the Application

### Development Mode
```bash
npm start
```
Opens at http://localhost:3000

### Production Build
```bash
npm run build
npm run serve
```

### Docker
```bash
docker build -t slack-sync-frontend .
docker run -p 3000:3000 -e REACT_APP_BACKEND_URL=http://backend:3001 slack-sync-frontend
```

## Docker Compose

Run with the backend using Docker Compose:

```yaml
services:
  frontend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - REACT_APP_BACKEND_URL=http://backend:3001
    depends_on:
      - backend
```

## Key Features Explained

### Real-time WebSocket Updates
- Automatic reconnection on connection loss
- Event-based updates for user changes
- No polling - purely event-driven architecture

### Connection Status Indicator
- Green checkmark when connected
- Orange warning when disconnected
- Tooltip with connection details

### User List Features
- **Search**: Real-time filtering by name
- **Online Filter**: Show only online users
- **User Cards**: Detailed user information on hover
- **Presence Indicators**: Green dot for online users
- **Role Badges**: Visual indicators for admins, owners, bots

### Performance Optimizations
- Virtualized scrolling for large user lists
- Debounced search input
- Optimistic UI updates
- Efficient WebSocket event handling

## Project Structure

```
src/
├── components/
│   ├── UserList.tsx       # Main user list component
│   └── ConnectionStatus.tsx # WebSocket connection indicator
├── contexts/
│   └── WebSocketContext.tsx # WebSocket connection management
├── services/
│   ├── api.ts             # REST API service
│   └── socket.ts          # WebSocket configuration
├── types/
│   └── User.ts            # TypeScript interfaces
└── App.tsx                # Main application component
```

## Deployment

### Vercel

1. Connect your GitHub repository to Vercel
2. Set environment variable:
   - `REACT_APP_BACKEND_URL`: Your backend URL
3. Deploy automatically on push to main

### Manual Deployment

1. Build the application:
```bash
npm run build
```

2. Deploy the `build` folder to your hosting service

## API Endpoints Used

- `GET /api/auth/slack/status` - Check Slack connection status
- `GET /api/users` - Fetch paginated user list
- `GET /api/users/:id` - Fetch single user details
- `POST /api/users/sync` - Trigger manual user sync

## WebSocket Events

### Incoming Events
- `userCreated` - New user added to workspace
- `userUpdated` - User information updated
- `userDeleted` - User removed from workspace
- `userPresenceChanged` - User online/offline status changed
- `connect` - WebSocket connection established
- `disconnect` - WebSocket connection lost

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please use the [GitHub Issues](https://github.com/dlgiant/slack-sync-frontend/issues) page.

## Acknowledgments

- Built with React and Material-UI
- Real-time updates powered by Socket.io
- Slack integration via Slack Web API