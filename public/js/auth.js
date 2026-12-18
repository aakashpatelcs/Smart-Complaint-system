document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const messageEl = document.getElementById('message');

  const setMessage = (text, type = 'success') => {
    if (!messageEl) return;
    messageEl.textContent = text;
    messageEl.className = `message ${type}`;
  };

  const redirectByRole = (user) => {
    if (user.role === 'admin') {
      window.location.href = '/admin/dashboard';
    } else {
      window.location.href = '/student-dashboard';
    }
  };

  async function submitForm(url, payload) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'same-origin',
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        setMessage('Logging in...', 'success');
        const data = await submitForm('/api/auth/login', { email, password });
        setMessage(data.message || 'Login successful', 'success');
        redirectByRole(data.user);
      } catch (error) {
        setMessage(error.message, 'error');
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        setMessage('Creating account...', 'success');
        const data = await submitForm('/api/auth/register', { name, email, password });
        setMessage(data.message || 'Registration successful', 'success');
        redirectByRole(data.user);
      } catch (error) {
        setMessage(error.message, 'error');
      }
    });
  }

  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        setMessage('Authenticating admin...', 'success');
        const data = await submitForm('/api/auth/login', { email, password });
        if (data.user.role !== 'admin') {
          throw new Error('This account does not have admin access');
        }
        setMessage(data.message || 'Admin login successful', 'success');
        redirectByRole(data.user);
      } catch (error) {
        setMessage(error.message, 'error');
      }
    });
  }
});
