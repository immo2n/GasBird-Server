# GasBird IoT Server

A Bun.js server for receiving and storing IoT device data in Supabase.

## Features

- 🚀 Fast Bun.js server
- 📡 REST API endpoint for IoT data collection
- 💾 Raw JSON storage in Supabase with timestamps
- 🔍 Health check endpoint
- 🌐 CORS enabled
- 📊 Additional metadata tracking (IP, user agent, timestamps)
- 🔐 Secure authentication with JWT tokens
- 📱 Beautiful Bootstrap dashboard
- 📈 Real-time data visualization
- 🔄 Auto-refresh and manual refresh capabilities
- ⏰ 30-day login sessions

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
bun install
```

### 4. Run the Server

```bash
bun run index.js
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
bun run test-api.js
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
├── index.js                     # Main server entry
├── src/
│   ├── config/
│   │   └── database.js         # Supabase configuration
│   ├── routes/
│   │   ├── index.js            # Route handler
│   │   ├── health.js           # Health endpoint
│   │   ├── iot-data.js         # IoT data endpoint
│   │   ├── auth.js             # Authentication routes
│   │   └── dashboard.js        # Dashboard routes
│   ├── templates/
│   │   ├── login.html          # Login page
│   │   └── dashboard.html      # Dashboard page
│   └── utils/
│       └── auth.js             # Authentication utilities
├── setup-supabase-table.sql    # Database setup
├── test-api.js                 # API testing script
└── .env.example                # Environment template
```

## Production Deployment

- Set up proper environment variables
- Use strong passwords and JWT secrets
- Configure Supabase Row Level Security (RLS) policies
- Use HTTPS in production
- Consider rate limiting for production use
- Monitor logs and errors
- Set up proper backup strategies

## License

Private project# gasbird-server

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.10. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
