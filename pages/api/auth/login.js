import { validateLogin, generateToken, setAuthCookie } from '../../../lib/auth';

export default function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({
          success: false,
          error: 'Username and password required'
        });
      }

      if (validateLogin(username, password)) {
        const token = generateToken(username);
        setAuthCookie(token, req, res);
        
        return res.status(200).json({
          success: true,
          message: 'Login successful'
        });
      } else {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({
        success: false,
        error: 'Server error'
      });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}