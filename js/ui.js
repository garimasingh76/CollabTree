/**
 * UI Rendering and DOM Manipulation
 */

const UI = {
  // DOM Elements cache (loaded in init)
  elements: {},

  /**
   * Initializes UI element selectors
   */
  init() {
    this.elements = {
      commentsList: document.getElementById('commentsList'),
      skeletonLoader: document.getElementById('skeletonLoader'),
      emptyState: document.getElementById('emptyState'),
      emptyStateTitle: document.getElementById('emptyStateTitle'),
      emptyStateDesc: document.getElementById('emptyStateDesc'),
      toastContainer: document.getElementById('toastContainer'),
      currentUserAvatar: document.getElementById('currentUserAvatar'),
      mainCommentInput: document.getElementById('mainCommentInput'),
      mainCharCounter: document.getElementById('mainCharCounter'),
      totalCommentsCount: document.getElementById('totalCommentsCount'),
      pinnedFilterCount: document.getElementById('pinnedFilterCount'),
      userFiltersList: document.getElementById('userFiltersList'),
      clearFiltersBtn: document.getElementById('clearFiltersBtn'),
      authSection: document.getElementById('authSection'),
      
      // Modals
      deleteModal: document.getElementById('deleteModal'),
      confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
      cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
      
      shareModal: document.getElementById('shareModal'),
      shareUrlInput: document.getElementById('shareUrlInput'),
      copyShareUrlBtn: document.getElementById('copyShareUrlBtn'),
      closeShareBtn: document.getElementById('closeShareBtn'),
      
      scrollTopBtn: document.getElementById('scrollTopBtn'),
      offlineBanner: document.getElementById('offlineBanner')
    };

    // Initialize auto-resize for textareas
    this.setupAutoResizeTextarea();
  },

  /**
   * Shows a beautiful toast notification with optional interactive actions (like Undo)
   * @param {string} message 
   * @param {string} type - 'success', 'error', 'warning', 'info'
   * @param {Object|null} action - { label: 'Undo', callback: function }
   */
  showToast(message, type = 'info', action = null) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let actionHtml = '';
    if (action) {
      actionHtml = `<button class="toast-undo-btn" id="toastActionBtn">${action.label}</button>`;
    }

    toast.innerHTML = `
      <span>${message}</span>
      ${actionHtml}
    `;

    this.elements.toastContainer.appendChild(toast);

    if (action) {
      const actionBtn = toast.querySelector('#toastActionBtn');
      actionBtn.addEventListener('click', () => {
        action.callback();
        toast.remove();
      });
    }

    // Auto-remove toast after 4.5 seconds
    setTimeout(() => {
      toast.style.transform = 'translateX(120%)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 4500);
  },

  /**
   * Toggle skeleton loading states
   * @param {boolean} show 
   */
  showSkeletons(show) {
    if (show) {
      this.elements.skeletonLoader.style.display = 'flex';
      this.elements.commentsList.style.display = 'none';
    } else {
      this.elements.skeletonLoader.style.display = 'none';
      this.elements.commentsList.style.display = 'flex';
    }
  },

  /**
   * Display or hide the empty state illustration
   * @param {boolean} show 
   * @param {string} title 
   * @param {string} desc 
   */
  showEmptyState(show, title = 'No Comments Yet', desc = 'Be the first to share your thoughts!') {
    if (show) {
      this.elements.emptyStateTitle.textContent = title;
      this.elements.emptyStateDesc.textContent = desc;
      this.elements.emptyState.style.display = 'flex';
      this.elements.commentsList.style.display = 'none';
    } else {
      this.elements.emptyState.style.display = 'none';
      this.elements.commentsList.style.display = 'flex';
    }
  },

  /**
   * Updates user profile headers and avatars on load
   */
  updateAuthUI() {
    const user = Auth.getCurrentUser();
    if (user) {
      const avatarUrl = Utils.generateAvatar(user.username);
      this.elements.currentUserAvatar.src = avatarUrl;
      this.elements.currentUserAvatar.alt = `${user.username} avatar`;
      
      this.elements.authSection.innerHTML = `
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

      // Attach logout handler
      document.getElementById('logoutBtn').onclick = () => {
        Auth.logout();
      };
    } else {
      this.elements.currentUserAvatar.src = Utils.generateAvatar('guest');
      this.elements.authSection.innerHTML = `
        <a href="pages/login.html" class="btn btn-primary" id="loginBtn">Sign In</a>
      `;
    }
  },

  /**
   * Builds the comments list recursively
   * @param {Array} comments - Complete list of comments
   * @param {string|null} activeFilterUser - Active username filter
   * @param {boolean} activeFilterPinned - Active pinned filter
   * @param {string} searchQuery - Search query string
   * @param {string} sortBy - Sort order ('newest', 'oldest', 'score')
   */
  renderComments(comments, activeFilterUser = null, activeFilterPinned = false, searchQuery = '', sortBy = 'newest') {
    this.elements.commentsList.innerHTML = '';
    
    // 1. Calculate and show statistics counter
    this.elements.totalCommentsCount.textContent = comments.length;
    
    // Count pinned comments for the badge
    const pinnedCount = comments.filter(c => c.pinned).length;
    this.elements.pinnedFilterCount.textContent = pinnedCount;

    // Build unique author filter list in the sidebar
    this.renderUserFilters(comments, activeFilterUser);

    // 2. Filter comments according to search & filter criteria
    let filteredComments = [...comments];

    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      filteredComments = filteredComments.filter(c => 
        c.content.toLowerCase().includes(q) || 
        c.user.username.toLowerCase().includes(q)
      );
    }

    if (activeFilterUser) {
      filteredComments = filteredComments.filter(c => c.user.username === activeFilterUser);
    }

    if (activeFilterPinned) {
      filteredComments = filteredComments.filter(c => c.pinned);
    }

    // Toggle clear button visibility
    const isFiltered = activeFilterUser || activeFilterPinned || searchQuery;
    this.elements.clearFiltersBtn.style.display = isFiltered ? 'block' : 'none';

    if (filteredComments.length === 0) {
      if (isFiltered) {
        this.showEmptyState(true, 'No Matches Found', 'Try adjusting your keywords or clearing the active filters.');
      } else {
        this.showEmptyState(true, 'No Comments Yet', 'Be the first to share your thoughts and start the conversation!');
      }
      return;
    }

    this.showEmptyState(false);

    // 3. Separate top-level comments and replies
    const topLevelComments = filteredComments.filter(c => c.parentId === null);
    
    // 4. Sort top-level threads
    if (sortBy === 'newest') {
      topLevelComments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      topLevelComments.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'score') {
      topLevelComments.sort((a, b) => (b.score || 0) - (a.score || 0));
    }

    // Always render pinned comments at the very top of top-level comments if not sorting by oldest/pinned specifically
    if (!activeFilterPinned) {
      topLevelComments.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    }

    // 5. Append top-level comment components
    topLevelComments.forEach(comment => {
      const threadNode = this.createCommentNode(comment, comments);
      this.elements.commentsList.appendChild(threadNode);
    });
  },

  /**
   * Generates a list of unique users in the sidebar with filter links
   * @param {Array} comments 
   * @param {string|null} activeFilterUser 
   */
  renderUserFilters(comments, activeFilterUser) {
    const authors = {};
    comments.forEach(c => {
      authors[c.user.username] = (authors[c.user.username] || 0) + 1;
    });

    this.elements.userFiltersList.innerHTML = '';
    
    Object.keys(authors).forEach(username => {
      const count = authors[username];
      const filterItem = document.createElement('div');
      filterItem.className = `filter-item ${activeFilterUser === username ? 'active' : ''}`;
      filterItem.dataset.username = username;
      filterItem.innerHTML = `
        <span>@${username}</span>
        <span class="filter-count">${count}</span>
      `;
      this.elements.userFiltersList.appendChild(filterItem);
    });
  },

  /**
   * Constructs the HTML Element structure for a comment card and its replies
   * @param {Object} comment - The comment data object
   * @param {Array} allComments - Complete database array
   * @returns {HTMLElement} - Nested comment DOM component
   */
  createCommentNode(comment, allComments) {
    const currentUser = Auth.getCurrentUser();
    const isOwner = currentUser && comment.user.username === currentUser.username;
    const isAdmin = currentUser && currentUser.username === 'admin_user';
    
    // User vote status
    const votes = Storage.getVotes();
    const userVote = votes[comment.id];
    
    // Construct comment card element
    const threadDiv = document.createElement('div');
    threadDiv.className = 'comment-thread';
    threadDiv.id = `thread-${comment.id}`;
    
    const isPinned = comment.pinned;
    const isReported = comment.reported;

    // Role Badges
    let badgeHtml = '';
    if (comment.user.username === 'admin_user') {
      badgeHtml = `<span class="comment-badge font-semibold" style="background: rgba(245,158,11,0.15); border: 1px solid rgba(245,158,11,0.3); color: var(--warning-color);">Mod</span>`;
    } else if (isOwner) {
      badgeHtml = `<span class="comment-badge author-op">You</span>`;
    }

    // Determine vote active classes
    const upvoteClass = userVote === 'like' ? 'upvoted' : '';
    const downvoteClass = userVote === 'dislike' ? 'downvoted' : '';
    const scoreColorClass = comment.score > 0 ? 'positive' : (comment.score < 0 ? 'negative' : '');

    // Setup action buttons based on ownership & moderator rules
    let actionButtonsHtml = '';
    if (currentUser) {
      actionButtonsHtml += `
        <button class="action-btn btn-reply" data-id="${comment.id}">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
          Reply
        </button>
      `;

      if (isOwner || isAdmin) {
        actionButtonsHtml += `
          <button class="action-btn btn-edit" data-id="${comment.id}">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </button>
          <button class="action-btn btn-delete" data-id="${comment.id}">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        `;
      }

      if (isAdmin || isOwner) {
        actionButtonsHtml += `
          <button class="action-btn btn-pin ${isPinned ? 'active' : ''}" data-id="${comment.id}">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="${isPinned ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v2l2 2v4l-2 2v4a2 2 0 01-2 2H7a2 2 0 01-2-2v-4l-2-2V9l2-2V5z" />
            </svg>
            ${isPinned ? 'Unpin' : 'Pin'}
          </button>
        `;
      }

      // Allow reporting other comments
      if (!isOwner) {
        actionButtonsHtml += `
          <button class="action-btn btn-report" data-id="${comment.id}" style="${isReported ? 'color: var(--danger-color)' : ''}">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="${isReported ? 'currentColor' : 'none'}" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21v8h-6l-1-1H5v3m0 0h14" />
            </svg>
            ${isReported ? 'Reported' : 'Report'}
          </button>
        `;
      }
    }

    actionButtonsHtml += `
      <button class="action-btn btn-share" data-id="${comment.id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 10.742l4.632-2.316m0 0a3 3 0 10-2.684-4.582 3 3 0 002.684 4.582zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Share
      </button>
      <button class="action-btn btn-copy" data-id="${comment.id}">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
        </svg>
        Copy
      </button>
    `;

    // Render inner content card
    const bodyContent = isReported 
      ? `<span class="reported-text" style="color: var(--text-muted); font-style: italic; cursor: pointer;" onclick="this.textContent = \`${Utils.escapeHTML(comment.content)}\`">(This comment has been flagged. Click to reveal content)</span>`
      : Utils.escapeHTML(comment.content);

    const editedIndicator = comment.editedAt ? `<span class="comment-time" title="Edited at ${new Date(comment.editedAt).toLocaleString()}">(edited)</span>` : '';

    threadDiv.innerHTML = `
      <div class="comment-card ${isPinned ? 'pinned' : ''}" id="card-${comment.id}">
        <!-- Score Upvote Downvote Panel -->
        <div class="comment-vote-panel">
          <button class="vote-btn btn-upvote ${upvoteClass}" data-id="${comment.id}" aria-label="Upvote">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <span class="vote-score ${scoreColorClass}">${comment.score || 0}</span>
          <button class="vote-btn btn-downvote ${downvoteClass}" data-id="${comment.id}" aria-label="Downvote">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>

        <!-- Main Comment Box -->
        <div class="comment-main">
          ${isPinned ? `<div class="pin-indicator">📌 Pinned by Moderator</div>` : ''}
          
          <div class="comment-header">
            <div class="comment-meta">
              <img class="comment-avatar" src="${Utils.generateAvatar(comment.user.username)}" alt="${comment.user.username} avatar">
              <span class="comment-author">@${comment.user.username}</span>
              ${badgeHtml}
              <span class="comment-time" title="${new Date(comment.createdAt).toLocaleString()}">• ${Utils.formatRelativeTime(comment.createdAt)}</span>
              ${editedIndicator}
            </div>
          </div>

          <div class="comment-body" id="body-${comment.id}">${bodyContent}</div>

          <div class="comment-actions">
            ${actionButtonsHtml}
          </div>
        </div>
      </div>
      <div class="reply-composer-wrapper" id="replyComposer-${comment.id}" style="display: none;"></div>
    `;

    // 6. Recursively find child replies
    const replies = allComments.filter(c => c.parentId === comment.id);
    
    // Sort replies: Inner conversations must ALWAYS read chronologically (Oldest First)
    replies.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    if (replies.length > 0) {
      const repliesWrapper = document.createElement('div');
      repliesWrapper.className = 'replies-container';
      repliesWrapper.id = `replies-${comment.id}`;
      
      replies.forEach(reply => {
        const replyNode = this.createCommentNode(reply, allComments);
        repliesWrapper.appendChild(replyNode);
      });
      
      threadDiv.appendChild(repliesWrapper);
    }

    return threadDiv;
  },

  /**
   * Spawns an inline reply form below a comment card
   * @param {string} parentId 
   */
  showReplyComposer(parentId) {
    const composerWrapper = document.getElementById(`replyComposer-${parentId}`);
    if (!composerWrapper) return;

    // Toggle if already visible
    if (composerWrapper.style.display === 'block') {
      composerWrapper.innerHTML = '';
      composerWrapper.style.display = 'none';
      return;
    }

    const currentUser = Auth.getCurrentUser();
    const avatarUrl = Utils.generateAvatar(currentUser ? currentUser.username : 'guest');

    composerWrapper.innerHTML = `
      <div class="comment-box-card" style="margin-top: 0.5rem; background: var(--bg-hover); border-color: var(--border-color-active);">
        <img class="comment-box-avatar" style="width: 32px; height: 32px;" src="${avatarUrl}" alt="your avatar">
        <div class="comment-form">
          <div class="textarea-wrapper">
            <textarea 
              id="replyInput-${parentId}" 
              class="auto-textarea" 
              placeholder="Reply to this thread... (Ctrl + Enter to submit)" 
              maxlength="500"
              style="min-height: 60px;"
            ></textarea>
          </div>
          <div class="textarea-actions">
            <span class="char-counter" id="replyCharCounter-${parentId}">0 / 500 characters</span>
            <div class="form-buttons">
              <button class="btn btn-secondary btn-cancel-reply" data-parent-id="${parentId}">Cancel</button>
              <button class="btn btn-primary btn-submit-reply" data-parent-id="${parentId}">Reply</button>
            </div>
          </div>
        </div>
      </div>
    `;

    composerWrapper.style.display = 'block';
    
    // Auto-focus input
    const textarea = document.getElementById(`replyInput-${parentId}`);
    textarea.focus();

    // Attach count listener
    textarea.addEventListener('input', () => {
      this.handleTextareaResize(textarea);
      const count = textarea.value.length;
      const counter = document.getElementById(`replyCharCounter-${parentId}`);
      counter.textContent = `${count} / 500 characters`;
      
      counter.className = 'char-counter';
      if (count > 450) counter.classList.add('warning');
      if (count >= 500) counter.classList.add('limit');
    });
  },

  /**
   * Spawns an inline editing textarea instead of the comment text block
   * @param {string} commentId 
   */
  showEditComposer(commentId) {
    const bodyNode = document.getElementById(`body-${commentId}`);
    if (!bodyNode || bodyNode.querySelector('textarea')) return;

    // Get current raw content
    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;

    const originalText = comment.content;
    bodyNode.dataset.originalHtml = bodyNode.innerHTML; // Store original html in case of cancel
    
    bodyNode.innerHTML = `
      <div class="comment-form" style="margin-top: 0.5rem; width: 100%;">
        <div class="textarea-wrapper">
          <textarea 
            id="editInput-${commentId}" 
            class="auto-textarea" 
            maxlength="500"
            style="min-height: 80px;"
          >${originalText}</textarea>
        </div>
        <div class="textarea-actions" style="margin-top: 0.5rem;">
          <span class="char-counter" id="editCharCounter-${commentId}">${originalText.length} / 500 characters</span>
          <div class="form-buttons">
            <button class="btn btn-secondary btn-cancel-edit" data-id="${commentId}">Cancel</button>
            <button class="btn btn-primary btn-submit-edit" data-id="${commentId}">Save</button>
          </div>
        </div>
      </div>
    `;

    const textarea = document.getElementById(`editInput-${commentId}`);
    textarea.focus();
    this.handleTextareaResize(textarea);

    // Attach change listener
    textarea.addEventListener('input', () => {
      this.handleTextareaResize(textarea);
      const count = textarea.value.length;
      const counter = document.getElementById(`editCharCounter-${commentId}`);
      counter.textContent = `${count} / 500 characters`;
      
      counter.className = 'char-counter';
      if (count > 450) counter.classList.add('warning');
      if (count >= 500) counter.classList.add('limit');
    });
  },

  /**
   * Resets the edit form to normal text
   * @param {string} commentId 
   */
  cancelEdit(commentId) {
    const bodyNode = document.getElementById(`body-${commentId}`);
    if (bodyNode && bodyNode.dataset.originalHtml) {
      bodyNode.innerHTML = bodyNode.dataset.originalHtml;
      delete bodyNode.dataset.originalHtml;
    }
  },

  /**
   * Handles auto-expanding heights for textareas
   */
  setupAutoResizeTextarea() {
    const mainTextarea = this.elements.mainCommentInput;
    mainTextarea.addEventListener('input', () => {
      this.handleTextareaResize(mainTextarea);
      
      const count = mainTextarea.value.length;
      const counter = this.elements.mainCharCounter;
      counter.textContent = `${count} / 500 characters`;

      counter.className = 'char-counter';
      if (count > 450) counter.classList.add('warning');
      if (count >= 500) counter.classList.add('limit');
    });
  },

  handleTextareaResize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = (textarea.scrollHeight) + 'px';
  },

  // Modal Dialog Actions
  showModal(modalElement, show = true) {
    if (show) {
      modalElement.classList.add('show');
    } else {
      modalElement.classList.remove('show');
    }
  }
};
