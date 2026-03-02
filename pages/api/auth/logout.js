import { clearAuthCookie } from '../../../lib/auth';

export default function handler(req, res) {
  if (req.method === 'POST' || req.method === 'GET') {
    clearAuthCookie(req, res);
    
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully'
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}