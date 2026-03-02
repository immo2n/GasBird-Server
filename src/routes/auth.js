import { validateLogin, generateToken, createAuthCookie, createLogoutCookie } from '../utils/auth.js';
import { readFile } from 'fs/promises';
import { join } from 'path';

// Login page
export const loginPage = async (request, corsHeaders) => {
  try {
    const htmlPath = join(process.cwd(), 'src', 'templates', 'login.html');
    const html = await readFile(htmlPath, 'utf8');
    
    return new Response(html, {
      headers: { 'Content-Type': 'text/html', ...corsHeaders },
    });
  } catch (error) {
    console.error('Error loading login page:', error);
    return new Response('Login page not found', { 
      status: 500,
      headers: corsHeaders 
    });
  }
};

// Handle login
export const handleLogin = async (request, corsHeaders) => {
  try {
    const { username, password } = await request.json();
    
    if (!username || !password) {
      return new Response(
        JSON.stringify({ success: false, error: 'Username and password required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }

    if (validateLogin(username, password)) {
      const token = generateToken(username);
      const cookie = createAuthCookie(token);
      
      return new Response(
        JSON.stringify({ success: true, message: 'Login successful' }),
        {
          headers: { 
            'Content-Type': 'application/json',
            'Set-Cookie': cookie,
            ...corsHeaders 
          },
        }
      );
    } else {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid credentials' }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        }
      );
    }
  } catch (error) {
    console.error('Login error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      }
    );
  }
};

// Handle logout
export const handleLogout = async (request, corsHeaders) => {
  const cookie = createLogoutCookie();
  
  return new Response(null, {
    status: 302,
    headers: {
      'Location': '/auth/login',
      'Set-Cookie': cookie,
      ...corsHeaders
    }
  });
};