/**
 * Analytics Dashboard Logic
 */

const Dashboard = {
  /**
   * Bootstrapper
   */
  init() {
    this.initTheme();
    this.updateAuthHeader();
    this.calculateMetrics();
    this.bindEvents();
  },

  /**
   * Theme initialization
   */
  initTheme() {
    const activeTheme = Storage.getTheme();
    document.body.className = `theme-${activeTheme}`;
    this.updateThemeButtonIcon(activeTheme);
  },

  updateThemeButtonIcon(theme) {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.innerHTML = theme === 'dark' 
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 9H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
         </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
         </svg>`;
  },

  /**
   * Header Auth indicator
   */
  updateAuthHeader() {
    const user = Auth.getCurrentUser();
    const authSection = document.getElementById('authSection');
    if (!authSection) return;

    if (user) {
      const avatarUrl = Utils.generateAvatar(user.username);
      authSection.innerHTML = `
        <div class="user-profile">
          <img class="avatar-small" src="${avatarUrl}" alt="${user.username} avatar">
          <span class="username-display">${user.displayName}</span>
          <button class="btn-icon" id="logoutBtn" title="Logout" aria-label="Logout">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      `;
      document.getElementById('logoutBtn').onclick = () => Auth.logout();
    } else {
      authSection.innerHTML = `
        <a href="login.html" class="btn btn-primary">Sign In</a>
      `;
    }
  },

  /**
   * Aggregate stats and update UI elements
   */
  calculateMetrics() {
    const comments = Storage.getComments();

    if (!comments || comments.length === 0) {
      this.renderEmptyDashboard();
      return;
    }

    // 1. Basic Counts
    const totalCount = comments.length;
    const repliesCount = comments.filter(c => c.parentId !== null).length;
    const threadsCount = totalCount - repliesCount;
    
    document.getElementById('statTotalComments').textContent = totalCount;
    document.getElementById('statTotalRootCount').textContent = `${threadsCount} threads & ${repliesCount} replies`;

    // 2. User Stats
    const userSet = new Set(comments.map(c => c.user.username));
    const totalUsers = userSet.size;
    document.getElementById('statTotalUsers').textContent = totalUsers;

    // 3. Average Comment Length
    const totalLength = comments.reduce((sum, c) => sum + c.content.length, 0);
    const avgLength = Math.round(totalLength / totalCount);
    document.getElementById('statAvgLength').textContent = `${avgLength} chars`;

    // 4. Most Active User
    const userCounts = {};
    comments.forEach(c => {
      userCounts[c.user.username] = (userCounts[c.user.username] || 0) + 1;
    });

    let activeUser = 'N/A';
    let maxPosts = 0;
    Object.keys(userCounts).forEach(username => {
      if (userCounts[username] > maxPosts) {
        maxPosts = userCounts[username];
        activeUser = username;
      }
    });

    document.getElementById('statActiveUser').textContent = `@${activeUser}`;
    document.getElementById('statActiveUserCount').textContent = `${maxPosts} posts written`;

    // 5. Most Liked Comment
    let topComment = comments[0];
    comments.forEach(c => {
      if ((c.score || 0) > (topComment.score || 0)) {
        topComment = c;
      }
    });

    const likedContainer = document.getElementById('likedCommentContent');
    if (topComment && (topComment.score || 0) >= 0) {
      likedContainer.innerHTML = `
        <div class="liked-meta">
          <img class="avatar-small" src="${Utils.generateAvatar(topComment.user.username)}" alt="${topComment.user.username} avatar">
          <span class="liked-author">@${topComment.user.username}</span>
          <span class="liked-score-badge">👍 ${topComment.score || 0} score</span>
        </div>
        <p class="liked-text">"${Utils.escapeHTML(topComment.content)}"</p>
        <a href="../index.html?comment=${topComment.id}" class="liked-link">
          View in discussion feed
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </a>
      `;
    } else {
      likedContainer.innerHTML = `<p style="color: var(--text-muted); font-style: italic; text-align: center;">No rated comments found.</p>`;
    }

    // 6. Draw Activity Chart
    this.renderActivityChart(comments);

    // 7. Render Leaderboard table
    this.renderLeaderboard(comments);
  },

  /**
   * Renders dashboard states when there are no comments
   */
  renderEmptyDashboard() {
    document.getElementById('statTotalComments').textContent = '0';
    document.getElementById('statTotalRootCount').textContent = '0 threads & 0 replies';
    document.getElementById('statTotalUsers').textContent = '0';
    document.getElementById('statAvgLength').textContent = '0';
    document.getElementById('statActiveUser').textContent = 'N/A';
    document.getElementById('statActiveUserCount').textContent = '0 posts written';
    
    document.getElementById('likedCommentContent').innerHTML = `<p style="color: var(--text-muted); font-style: italic; text-align: center;">No comments posted yet.</p>`;
    document.getElementById('activityChartWrapper').innerHTML = `<p style="color: var(--text-muted); font-style: italic;">No activity data available.</p>`;
    document.getElementById('leaderboardBody').innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); font-style: italic; padding: 2rem;">No registered contributors found.</td></tr>`;
  },

  /**
   * Generates a deterministic SVG Line Graph representing comments velocity
   * @param {Array} comments 
   */
  renderActivityChart(comments) {
    const chartWrapper = document.getElementById('activityChartWrapper');
    if (!chartWrapper) return;

    // Build map for past 7 days chronologically ending today
    const dates = [];
    const dateMap = {};
    const now = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dateString = d.toISOString().split('T')[0]; // YYYY-MM-DD
      const dateLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); // e.g. "Jun 28"
      
      dates.push(dateString);
      dateMap[dateString] = { count: 0, label: dateLabel };
    }

    // Aggregate comment dates
    comments.forEach(c => {
      const commentDateStr = c.createdAt.split('T')[0];
      if (dateMap[commentDateStr]) {
        dateMap[commentDateStr].count++;
      }
    });

    const labels = dates.map(d => dateMap[d].label);
    const counts = dates.map(d => dateMap[d].count);

    // Calculate dynamic vertical scaling factors
    const maxVal = Math.max(...counts);
    const yMax = Math.max(5, Math.ceil(maxVal / 5) * 5); // baseline scale range (multiples of 5)

    // Chart dimensions configuration
    const width = 500;
    const height = 200;
    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 30;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Generate Cartesian coordinates mapping
    const points = [];
    for (let i = 0; i < 7; i++) {
      const x = paddingLeft + (i * (chartWidth / 6));
      const y = height - paddingBottom - ((counts[i] / yMax) * chartHeight);
      points.push({ x, y, label: labels[i], count: counts[i] });
    }

    // SVG building
    let gridLinesHtml = '';
    // Draw 3 horizontal grid line helper rules
    for (let j = 0; j <= 4; j++) {
      const yLevelValue = Math.round((yMax / 4) * j);
      const yPos = height - paddingBottom - ((yLevelValue / yMax) * chartHeight);
      gridLinesHtml += `
        <line x1="${paddingLeft}" y1="${yPos}" x2="${width - paddingRight}" y2="${yPos}" class="chart-grid-line" style="stroke: var(--border-color); stroke-width: 1px;" />
        <text x="${paddingLeft - 10}" y="${yPos + 4}" class="chart-axis-text" text-anchor="end" fill="var(--text-secondary)" font-size="9px">${yLevelValue}</text>
      `;
    }

    // Polyline points builder
    const linePath = points.map(p => `${p.x},${p.y}`).join(' ');
    // Area polygon points builder (closes the shape at the bottom axis for gradient overlay)
    const areaPath = `${paddingLeft},${height - paddingBottom} ` + linePath + ` ${width - paddingRight},${height - paddingBottom}`;

    // Markers and axis text builders
    let markerDotsHtml = '';
    let xAxisLabelsHtml = '';
    points.forEach(p => {
      markerDotsHtml += `
        <circle cx="${p.x}" cy="${p.y}" r="4" class="chart-dot" style="fill: var(--bg-card); stroke: var(--primary-color); stroke-width: 2.5px; transition: r 0.2s;" title="${p.count} comments">
          <title>${p.label}: ${p.count} comments</title>
        </circle>
      `;
      xAxisLabelsHtml += `
        <text x="${p.x}" y="${height - 10}" class="chart-axis-text" text-anchor="middle" fill="var(--text-secondary)" font-size="9px">${p.label}</text>
      `;
    });

    // Final SVG DOM Construction
    chartWrapper.innerHTML = `
      <svg class="svg-chart" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--primary-color)" stop-opacity="0.3"/>
            <stop offset="100%" stop-color="var(--primary-color)" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        <!-- Horizontal helper grid lines -->
        ${gridLinesHtml}
        
        <!-- Gradient fill region underneath plot line -->
        <polygon points="${areaPath}" fill="url(#chart-gradient)" />
        
        <!-- Line graph path -->
        <polyline points="${linePath}" style="fill: none; stroke: var(--primary-color); stroke-width: 3px; stroke-linecap: round; stroke-linejoin: round;" />
        
        <!-- Interactive node markers -->
        ${markerDotsHtml}
        
        <!-- Horizonal X axis calendar day labels -->
        ${xAxisLabelsHtml}
      </svg>
    `;
  },

  /**
   * Tabulates users and ranks them by performance metrics
   * @param {Array} comments 
   */
  renderLeaderboard(comments) {
    const tableBody = document.getElementById('leaderboardBody');
    if (!tableBody) return;

    // Collect individual stats maps
    const contributors = {};

    comments.forEach(c => {
      const u = c.user.username;
      if (!contributors[u]) {
        contributors[u] = {
          username: u,
          avatar: c.user.avatar,
          totalComments: 0,
          totalScore: 0
        };
      }
      
      contributors[u].totalComments++;
      contributors[u].totalScore += (c.score || 0);
    });

    // Parse to list array and compute rank order (highest count first, then highest score)
    const sortedContributors = Object.values(contributors).sort((a, b) => {
      if (b.totalComments === a.totalComments) {
        return b.totalScore - a.totalScore;
      }
      return b.totalComments - a.totalComments;
    });

    tableBody.innerHTML = '';

    sortedContributors.forEach((c, index) => {
      const rank = index + 1;
      let badgeClass = 'rank-other';
      if (rank === 1) badgeClass = 'rank-1';
      else if (rank === 2) badgeClass = 'rank-2';
      else if (rank === 3) badgeClass = 'rank-3';

      const avgScore = (c.totalScore / c.totalComments).toFixed(1);
      const row = document.createElement('tr');
      
      row.innerHTML = `
        <td><span class="rank-badge ${badgeClass}">${rank}</span></td>
        <td>
          <div class="leaderboard-user">
            <img class="leaderboard-avatar" src="${Utils.generateAvatar(c.username)}" alt="${c.username} avatar">
            <span style="font-weight: 600;">@${c.username}</span>
          </div>
        </td>
        <td><strong>${c.totalComments}</strong></td>
        <td><span style="color: ${c.totalScore >= 0 ? 'var(--success-color)' : 'var(--danger-color)'}; font-weight: 600;">${c.totalScore > 0 ? '+' : ''}${c.totalScore}</span></td>
        <td>${avgScore}</td>
      `;
      
      tableBody.appendChild(row);
    });
  },

  /**
   * Helper to display toasts on dashboard
   */
  showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.transform = 'translateX(120%)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  /**
   * Event Binding
   */
  bindEvents() {
    // Theme Switch
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const activeTheme = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
        document.body.className = `theme-${activeTheme}`;
        Storage.saveTheme(activeTheme);
        this.updateThemeButtonIcon(activeTheme);
        // Force redraw activity chart to match grid lines with theme changes
        const comments = Storage.getComments();
        this.renderActivityChart(comments);
      });
    }

    // Refresh Sync Button
    const refreshBtn = document.getElementById('refreshStatsBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.calculateMetrics();
        this.showToast('Analytics summary sync finished!', 'success');
      });
    }
  }

};

window.addEventListener('DOMContentLoaded', () => Dashboard.init());
