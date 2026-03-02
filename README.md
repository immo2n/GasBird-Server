# GasBird IoT Server

A Next.js application for receiving and storing IoT device data in Supabase with a beautiful dashboard.

## Features

- 🚀 **Next.js Framework**: Fast, modern React-based server
- 📡 **REST API**: Endpoint for IoT data collection
- 💾 **Supabase Integration**: Raw JSON storage with timestamps
- 🔍 **Health Check**: API endpoint for monitoring
- 🌐 **CORS Enabled**: Ready for cross-origin requests
- 📊 **Metadata Tracking**: IP, user agent, timestamps
- 🔐 **Secure Auth**: JWT tokens with HTTP-only cookies
- 📱 **Bootstrap Dashboard**: Beautiful, responsive UI
- 📈 **Real-time Data**: Live dashboard with auto-refresh
- 🔄 **Manual Refresh**: On-demand data updates
- ⏰ **30-day Sessions**: Long-lasting login sessions
- 🚀 **Vercel Ready**: Optimized for Vercel deployment

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

Update the values:
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
PORT=3000
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password
JWT_SECRET=your_jwt_secret_key_here
```

### 2. Supabase Table Setup

Run the SQL script in your Supabase SQL editor:

```sql
-- Copy and paste the contents of setup-supabase-table.sql
```

Or use the Supabase CLI:
```bash
supabase db reset
```

### 3. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 4. Run the Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

The server will start on `http://localhost:3000`

## API Endpoints

### Public Endpoints

#### Health Check
```
GET /health
```

Response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

#### IoT Data Collection
```
POST /api/iot-data
Content-Type: application/json
```

Example request body:
```json
{
  "deviceId": "gas-sensor-001",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "sensors": {
    "temperature": 23.5,
    "humidity": 67.2,
    "gasLevel": 45,
    "pressure": 1013.25
  },
  "location": {
    "latitude": 40.7128,
    "longitude": -74.0060
  },
  "batteryLevel": 85,
  "signalStrength": -65
}
```

Response (success):
```json
{
  "success": true,
  "message": "Data saved successfully",
  "id": "uuid-here",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

Response (error):
```json
{
  "success": false,
  "error": "Error message"
}
```

### Authentication Endpoints

#### Login Page
```
GET /auth/login
```
Returns the login form

#### Login API
```
POST /auth/login
Content-Type: application/json
```

Request:
```json
{
  "username": "admin",
  "password": "your_password"
}
```

Response:
```json
{
  "success": true,
  "message": "Login successful"
}
```

#### Logout
```
GET /auth/logout
```
Clears session and redirects to login

### Protected Endpoints (Require Authentication)

#### Dashboard
```
GET /
```
Returns the main dashboard (redirects to login if not authenticated)

#### Latest Data API
```
GET /api/dashboard/latest
```
Returns the latest IoT data for dashboard display

## Dashboard Features

- 📊 **Real-time Status**: Server status and connection info
- ⏰ **Last Update Time**: When the latest data was received
- 📈 **Total Records**: Count of all stored IoT data
- 🔄 **Auto Refresh**: Data updates every 30 seconds
- 📱 **Responsive Design**: Works on desktop and mobile
- 🎨 **Bootstrap UI**: Clean, professional interface
- 📋 **JSON Display**: Formatted view of the latest device data

## Authentication

- Username/password authentication from environment variables
- JWT tokens for session management
- 30-day login sessions
- Secure HTTP-only cookies
- Protected routes with automatic redirects

## Testing

Run the test script to verify the API:

```bash
node test-api.js
```

## Usage

1. **Access Dashboard**: Navigate to `http://localhost:3000`
2. **Login**: Use the credentials from your `.env` file
3. **View Data**: See real-time IoT data on the dashboard
4. **IoT Integration**: Devices send data to `/api/iot-data`

## Data Storage

The server stores:
- **device_data**: Raw JSON from your IoT device
- **received_at**: Server timestamp when data was received
- **client_ip**: IP address of the device
- **user_agent**: User agent string
- **created_at**: Database timestamp

## IoT Device Integration

Your IoT devices should send POST requests to:
```
http://your-server-url/api/iot-data
```

With JSON payload containing your sensor data.

## File Structure

```
├── pages/                       # Next.js pages
│   ├── api/                     # API routes
│   │   ├── auth/
│   │   │   ├── login.js         # Login API
│   │   │   └── logout.js        # Logout API
│   │   ├── dashboard/
│   │   │   └── latest.js        # Dashboard data API
│   │   ├── health.js            # Health check API
│   │   └── iot-data.js          # IoT data collection API
│   ├── index.js                 # Dashboard page
│   ├── login.js                 # Login page
│   └── _document.js             # Custom HTML document
├── lib/                         # Utilities
│   ├── auth.js                  # Authentication utilities
│   └── supabase.js              # Supabase client
├── next.config.js               # Next.js configuration
├── vercel.json                  # Vercel deployment config
├── setup-supabase-table.sql     # Database setup
├── test-api.js                  # API testing script
└── .env.example                 # Environment template
```

## Deployment

### Vercel Deployment (Recommended)

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin your-repo-url
   git push -u origin main
   ```

2. **Deploy to Vercel**:
   - Connect your GitHub repository to Vercel
   - Add environment variables in Vercel dashboard
   - Deploy automatically with every push

3. **Environment Variables** (Set in Vercel dashboard):
   ```
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=your_secure_password
   JWT_SECRET=your_jwt_secret_key_here
   ```

### Production Checklist

- ✅ Set up proper environment variables
- ✅ Use strong passwords and JWT secrets
- ✅ Configure Supabase Row Level Security (RLS) policies
- ✅ HTTPS automatically handled by Vercel
- ✅ Consider rate limiting for production use
- ✅ Monitor logs through Vercel dashboard
- ✅ Set up proper backup strategies

### Build Commands

```bash
# Development
npm run dev

# Production build
npm run build

# Start production server
npm run start

# Lint code
npm run lint
```

## License

Private project
