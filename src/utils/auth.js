import jwt from 'jsonwebtoken';
import { parse as parseCookie, serialize } from 'cookie';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin';

// Generate JWT token
export const generateToken = (username) => {
  return jwt.sign(
    { username, loginTime: Date.now() },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// Verify JWT token
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

// Check if user is authenticated from request
export const isAuthenticated = (request) => {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return false;

  const cookies = parseCookie(cookieHeader);
  const token = cookies.authToken;
  
  if (!token) return false;

  const decoded = verifyToken(token);
  return decoded !== null;
};

// Get user from request
export const getUserFromRequest = (request) => {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const cookies = parseCookie(cookieHeader);
  const token = cookies.authToken;
  
  if (!token) return null;

  return verifyToken(token);
};

// Validate login credentials
export const validateLogin = (username, password) => {
  return username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
};

// Create login cookie
export const createAuthCookie = (token) => {
  return serialize('authToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    path: '/'
  });
};

// Create logout cookie
export const createLogoutCookie = () => {
  return serialize('authToken', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/'
  });
};