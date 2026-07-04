/**
 * Authentication and Session Management
 */

const Auth = {
  // Preset mock accounts for Guest Login
  MOCK_USERS: [
    { username: 'sarah_code', displayName: 'Sarah Jenkins', role: 'Frontend Engineer' },
    { username: 'john_dev', displayName: 'John Doe', role: 'UI/UX Designer' },
    { username: 'developer_pro', displayName: 'Alex Rivera', role: 'Full Stack Developer' },
    { username: 'admin_user', displayName: 'Moderator Admin', role: 'System Admin' }
  ],

  /**
   * Gets current logged-in user
   * @returns {Object|null}
   */
  getCurrentUser() {
    return Storage.getSession();
  },

  /**
   * Simulates a user login
   * @param {string} username 
   * @param {string} customDisplayName 
   * @returns {Object} User session object
   */
  login(username, customDisplayName = '') {
    username = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!username) {
      throw new Error('Username can only contain alphanumeric characters and underscores.');
    }

    // Check if it's one of the mock users
    const mockMatch = this.MOCK_USERS.find(u => u.username === username);
    
    const user = {
      username: username,
      displayName: mockMatch ? mockMatch.displayName : (customDisplayName || username),
      role: mockMatch ? mockMatch.role : 'Contributor',
      avatar: username // We use username as seed to generate deterministic SVG avatar
    };

    Storage.saveSession(user);
    return user;
  },

  /**
   * Log out the current user and redirect
   */
  logout() {
    Storage.clearSession();
    // Redirect to login page
    const currentPath = window.location.pathname;
    if (currentPath.includes('dashboard.html')) {
      window.location.href = '../index.html';
    } else if (!currentPath.includes('login.html')) {
      window.location.href = 'pages/login.html';
    } else {
      window.location.reload();
    }
  },

  /**
   * Checks if user is authenticated.
   * If not, redirect to login page if requested.
   * @param {boolean} redirectIfUnauth 
   * @returns {boolean}
   */
  checkAuth(redirectIfUnauth = false) {
    const user = this.getCurrentUser();
    if (!user && redirectIfUnauth) {
      const isSubPage = window.location.pathname.includes('/pages/');
      window.location.href = isSubPage ? 'login.html' : 'pages/login.html';
      return false;
    }
    return !!user;
  }
};
