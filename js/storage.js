/**
 * LocalStorage Wrapper and State Management
 */

const Storage = {
  KEYS: {
    COMMENTS: 'comment_sys_comments',
    SESSION: 'comment_sys_session',
    LIKES: 'comment_sys_likes',
    THEME: 'comment_sys_theme'
  },

  // Fallback initial data if data.json cannot be fetched (e.g. file:// CORS issues)
  DEFAULT_COMMENTS: [
    {
      "id": "comment-1",
      "parentId": null,
      "content": "This project is built using pure Vanilla JS and CSS variables! The folder structure is clean and the UI looks super premium. Loving the glassmorphism design.",
      "createdAt": "2026-07-04T10:15:30.000Z",
      "score": 42,
      "user": {
        "username": "sarah_code",
        "avatar": "sarah_code"
      },
      "pinned": true,
      "reported": false
    },
    {
      "id": "comment-2",
      "parentId": "comment-1",
      "content": "Totally agree! It is a great demonstration of how you can build interactive state management without heavy frameworks like React. How are you handling the relative time updates?",
      "createdAt": "2026-07-04T11:20:00.000Z",
      "score": 18,
      "user": {
        "username": "john_dev",
        "avatar": "john_dev"
      },
      "pinned": false,
      "reported": false
    },
    {
      "id": "comment-3",
      "parentId": "comment-2",
      "content": "We can use a helper function that takes the ISO timestamp and calculates the diff from current time. Then format it as 'X minutes/hours ago'. Simple and offline-friendly!",
      "createdAt": "2026-07-04T11:45:10.000Z",
      "score": 9,
      "user": {
        "username": "sarah_code",
        "avatar": "sarah_code"
      },
      "pinned": false,
      "reported": false
    },
    {
      "id": "comment-4",
      "parentId": null,
      "content": "Does this support keyboard shortcuts? Like submitting with Ctrl+Enter? That is a must-have for keyboard-heavy users like developers.",
      "createdAt": "2026-07-04T12:00:00.000Z",
      "score": 15,
      "user": {
        "username": "developer_pro",
        "avatar": "developer_pro"
      },
      "pinned": false,
      "reported": false
    },
    {
      "id": "comment-5",
      "parentId": "comment-4",
      "content": "Yes! Press Ctrl + Enter on any comment or reply textarea to immediately submit it. Give it a try!",
      "createdAt": "2026-07-04T12:05:00.000Z",
      "score": 8,
      "user": {
        "username": "admin_user",
        "avatar": "admin_user"
      },
      "pinned": false,
      "reported": false
    }
  ],

  /**
   * Initializes the comments database. If empty, tries to fetch data.json or uses default comments.
   * @returns {Promise<Array>}
   */
  async initDatabase() {
    const existing = localStorage.getItem(this.KEYS.COMMENTS);
    if (existing) {
      return JSON.parse(existing);
    }

    try {
      // Attempt to load from JSON first (works on http/https servers)
      const response = await fetch('./js/data.json');
      if (response.ok) {
        const data = await response.json();
        this.saveComments(data);
        return data;
      }
    } catch (e) {
      console.warn('Failed to fetch data.json (likely due to file:// CORS restriction). Falling back to hardcoded default comments.', e);
    }

    // Fallback logic
    this.saveComments(this.DEFAULT_COMMENTS);
    return this.DEFAULT_COMMENTS;
  },

  /**
   * Retrieves comments list from storage
   * @returns {Array}
   */
  getComments() {
    const data = localStorage.getItem(this.KEYS.COMMENTS);
    return data ? JSON.parse(data) : [];
  },

  /**
   * Saves comments list to storage
   * @param {Array} comments 
   */
  saveComments(comments) {
    localStorage.setItem(this.KEYS.COMMENTS, JSON.stringify(comments));
  },

  /**
   * Gets the active session (logged-in user)
   * @returns {Object|null}
   */
  getSession() {
    const session = localStorage.getItem(this.KEYS.SESSION);
    return session ? JSON.parse(session) : null;
  },

  /**
   * Saves active session (logged-in user)
   * @param {Object} user 
   */
  saveSession(user) {
    localStorage.setItem(this.KEYS.SESSION, JSON.stringify(user));
  },

  /**
   * Clears active session (logout)
   */
  clearSession() {
    localStorage.removeItem(this.KEYS.SESSION);
  },

  /**
   * Gets votes for comments by this user
   * @returns {Object} { commentId: 'like' | 'dislike' }
   */
  getVotes() {
    const votes = localStorage.getItem(this.KEYS.LIKES);
    return votes ? JSON.parse(votes) : {};
  },

  /**
   * Saves votes for comments
   * @param {Object} votes 
   */
  saveVotes(votes) {
    localStorage.setItem(this.KEYS.LIKES, JSON.stringify(votes));
  },

  /**
   * Gets preferred theme (dark/light)
   * @returns {string}
   */
  getTheme() {
    return localStorage.getItem(this.KEYS.THEME) || 'dark';
  },

  /**
   * Saves theme setting
   * @param {string} theme 
   */
  saveTheme(theme) {
    localStorage.setItem(this.KEYS.THEME, theme);
  },

  /**
   * Reset all data to defaults
   */
  resetData() {
    localStorage.removeItem(this.KEYS.COMMENTS);
    localStorage.removeItem(this.KEYS.LIKES);
    this.saveComments(this.DEFAULT_COMMENTS);
  }
};
