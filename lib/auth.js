import jwt from 'jsonwebtoken';
import { getCookie, setCookie, deleteCookie } from 'cookies-next';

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

// Check if user is authenticated from request/response
export const isAuthenticated = (req, res) => {
  const token = getCookie('authToken', { req, res });
  if (!token) return false;
  
  const decoded = verifyToken(token);
  return decoded !== null;
};

// Get user from request/response
export const getUserFromRequest = (req, res) => {
  const token = getCookie('authToken', { req, res });
  if (!token) return null;
  
  return verifyToken(token);
};

// Validate login credentials
export const validateLogin = (username, password) => {
  return username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
};

// Set auth cookie
export const setAuthCookie = (token, req, res) => {
  setCookie('authToken', token, {
    req,
    res,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    path: '/'
  });
};

// Clear auth cookie
export const clearAuthCookie = (req, res) => {
  deleteCookie('authToken', { req, res });
};