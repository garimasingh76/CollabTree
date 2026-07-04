/**
 * Utilities for Interactive Comment Management System
 */

const Utils = {
  /**
   * Generates a unique ID for comments/replies
   * @returns {string}
   */
  generateId() {
    return 'comment-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  },

  /**
   * Escapes HTML text to prevent XSS vulnerability
   * @param {string} text 
   * @returns {string}
   */
  escapeHTML(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.innerText = text;
    return div.innerHTML;
  },

  /**
   * Formats ISO timestamp to relative time (e.g., "5 minutes ago")
   * @param {string} dateString - ISO date string
   * @returns {string}
   */
  formatRelativeTime(dateString) {
    if (!dateString) return 'some time ago';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffSec < 5) return 'just now';
    if (diffSec < 60) return `${diffSec} seconds ago`;
    if (diffMin === 1) return '1 minute ago';
    if (diffMin < 60) return `${diffMin} minutes ago`;
    if (diffHr === 1) return '1 hour ago';
    if (diffHr < 24) return `${diffHr} hours ago`;
    if (diffDay === 1) return 'yesterday';
    if (diffDay < 7) return `${diffDay} days ago`;

    // Standard date format fallback if older than 7 days
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  /**
   * Generates a beautiful deterministic SVG gradient avatar based on the username
   * @param {string} username 
   * @returns {string} - Data URL string containing SVG avatar
   */
  generateAvatar(username) {
    if (!username) username = 'Anonymous';
    
    // Modern harmonious color pairs (gradient start & end)
    const colorPairs = [
      ['#ff5f6d', '#ffc371'], // Warm Red/Orange
      ['#11998e', '#38ef7d'], // Fresh Teal/Green
      ['#3a7bd5', '#3a6073'], // Slate/Blue
      ['#ee0979', '#ff6a00'], // Hot Pink/Orange
      ['#4776e6', '#8e54e9'], // Indigo/Violet
      ['#f857a6', '#ff5858'], // Coral/Rose
      ['#00c6ff', '#0072ff'], // Bright Sky
      ['#fc4a1a', '#f7b733'], // Sunset
      ['#833ab4', '#fd1d1d'], // Purple/Crimson
      ['#7f00ff', '#e100ff'], // Electric Purple
      ['#0575e6', '#00f260']  // Ocean Green
    ];

    // Simple hashing algorithm
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
      hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }
    hash = Math.abs(hash);
    
    const colorPair = colorPairs[hash % colorPairs.length];
    
    // Get initials (up to 2 letters)
    let initials = '';
    const parts = username.split(/[_\-\s]/);
    if (parts.length > 1) {
      initials = (parts[0][0] + parts[1][0]).toUpperCase();
    } else {
      initials = username.substring(0, Math.min(2, username.length)).toUpperCase();
    }
    if (!initials) initials = '?';

    // SVG template with encoded characters to avoid browser rendering issues in <img> source
    const gradientId = `grad-${hash}`;
    const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
      <defs>
        <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${colorPair[0]};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${colorPair[1]};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill="url(%23${gradientId})" />
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="%23ffffff" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-weight="700" font-size="38">${initials}</text>
    </svg>`;

    return `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
  },

  /**
   * Debounce helper function to rate-limit execution (e.g., search queries)
   * @param {Function} func 
   * @param {number} wait 
   */
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
};
