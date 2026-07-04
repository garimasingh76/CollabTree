/**
 * Main Application Coordinator
 */

const App = {
  // Global Application State
  state: {
    activeUserFilter: null,
    activePinnedFilter: false,
    searchQuery: '',
    sortBy: 'newest',
    commentIdToDelete: null
  },

  /**
   * Application Bootstrapper
   */
  async init() {
    // 1. Initialize UI elements selection
    UI.init();

    // 2. Initialize Theme
    this.initTheme();

    // 3. Initialize Database
    UI.showSkeletons(true);
    // Simulate minor loading lag for beautiful skeleton feel
    setTimeout(async () => {
      try {
        await Storage.initDatabase();
        this.render();
      } catch (err) {
        console.error(err);
        UI.showToast('Failed to load database. Loading defaults.', 'error');
        Storage.resetData();
        this.render();
      }
    }, 800);

    // 4. Update Header Authentication
    UI.updateAuthUI();

    // 5. Register Global Event Listeners
    this.bindEvents();

    // 6. Check Online Status
    this.checkOnlineStatus();

    // 7. Check if deep-linked to a comment
    this.handleDeepLink();
  },

  /**
   * Main Render Coordinator
   */
  render() {
    const comments = Storage.getComments();
    UI.renderComments(
      comments,
      this.state.activeUserFilter,
      this.state.activePinnedFilter,
      this.state.searchQuery,
      this.state.sortBy,
      this.state.activePinnedFilter ? 'newest' : this.state.sortBy
    );
    UI.showSkeletons(false);
  },

  /**
   * Theme configuration setup
   */
  initTheme() {
    const activeTheme = Storage.getTheme();
    document.body.className = `theme-${activeTheme}`;
    this.updateThemeButtonIcon(activeTheme);
  },

  updateThemeButtonIcon(theme) {
    const btn = UI.elements.themeToggle;
    btn.innerHTML = theme === 'dark' 
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 9H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
         </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
         </svg>`;
  },

  /**
   * Event Listeners Registration
   */
  bindEvents() {
    // Theme Toggle
    UI.elements.themeToggle.addEventListener('click', () => {
      const activeTheme = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
      document.body.className = `theme-${activeTheme}`;
      Storage.saveTheme(activeTheme);
      this.updateThemeButtonIcon(activeTheme);
    });

    // Main Comment Submission
    document.getElementById('submitMainCommentBtn').addEventListener('click', () => this.handleMainCommentSubmit());

    // Sort Handler
    document.getElementById('sortSelect').addEventListener('change', (e) => {
      this.state.sortBy = e.target.value;
      this.render();
    });

    // Search Input Handler (Debounced)
    const searchHandler = Utils.debounce((e) => {
      this.state.searchQuery = e.target.value;
      this.render();
    }, 300);
    document.getElementById('searchInput').addEventListener('input', searchHandler);

    // Sidebar Filters Event Handler (Event Delegation)
    document.querySelector('.filter-list').addEventListener('click', (e) => {
      const filterItem = e.target.closest('.filter-item');
      if (!filterItem) return;

      if (filterItem.id === 'filterPinned') {
        this.state.activePinnedFilter = !this.state.activePinnedFilter;
        filterItem.classList.toggle('active', this.state.activePinnedFilter);
      } else if (filterItem.dataset.username) {
        const username = filterItem.dataset.username;
        this.state.activeUserFilter = this.state.activeUserFilter === username ? null : username;
      }
      this.render();
    });

    // Clear Filters Button
    UI.elements.clearFiltersBtn.addEventListener('click', () => {
      this.state.activeUserFilter = null;
      this.state.activePinnedFilter = false;
      this.state.searchQuery = '';
      
      document.getElementById('searchInput').value = '';
      const pinnedFilter = document.getElementById('filterPinned');
      if (pinnedFilter) pinnedFilter.classList.remove('active');

      this.render();
    });

    // Event Delegation for Interactive Comments Feed Actions
    UI.elements.commentsList.addEventListener('click', (e) => this.handleFeedActions(e));

    // Modal Confirmation Controls
    UI.elements.cancelDeleteBtn.addEventListener('click', () => UI.showModal(UI.elements.deleteModal, false));
    UI.elements.confirmDeleteBtn.addEventListener('click', () => this.handleConfirmDelete());

    // Share link buttons
    UI.elements.closeShareBtn.addEventListener('click', () => UI.showModal(UI.elements.shareModal, false));
    UI.elements.copyShareUrlBtn.addEventListener('click', () => this.handleCopyShareUrl());

    // Keyboard Shortcuts Listener
    document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));

    // System Operations
    document.getElementById('resetDataBtn').addEventListener('click', () => this.handleResetData());
    document.getElementById('exportDataBtn').addEventListener('click', () => this.handleExportData());
    
    // Import trigger click
    document.getElementById('importDataTrigger').addEventListener('click', () => {
      document.getElementById('importDataInput').click();
    });
    document.getElementById('importDataInput').addEventListener('change', (e) => this.handleImportData(e));

    // Online/Offline detection
    window.addEventListener('online', () => this.checkOnlineStatus());
    window.addEventListener('offline', () => this.checkOnlineStatus());

    // Scroll to top controls
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        UI.elements.scrollTopBtn.classList.add('show');
      } else {
        UI.elements.scrollTopBtn.classList.remove('show');
      }
    });
    UI.elements.scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  },

  /**
   * Submit Top-Level Comment
   */
  handleMainCommentSubmit() {
    const input = UI.elements.mainCommentInput;
    const content = input.value.trim();

    if (!Auth.checkAuth()) {
      UI.showToast('You must be signed in to post comments.', 'warning');
      // Redirect to login after a tiny delay
      setTimeout(() => {
        window.location.href = 'pages/login.html';
      }, 1000);
      return;
    }

    try {
      Comments.addComment(content);
      input.value = '';
      UI.elements.mainCharCounter.textContent = '0 / 500 characters';
      UI.elements.mainCharCounter.className = 'char-counter';
      UI.handleTextareaResize(input);
      
      this.render();
      UI.showToast('Comment posted successfully!', 'success');
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  },

  /**
   * Handles keyboard shortcuts: '/' to focus input, Ctrl+Enter to submit
   * @param {KeyboardEvent} e 
   */
  handleKeyboardShortcuts(e) {
    // Ctrl + Enter to submit active comment form
    if (e.ctrlKey && e.key === 'Enter') {
      const activeEl = document.activeElement;
      if (activeEl && activeEl.tagName === 'TEXTAREA') {
        e.preventDefault();
        
        if (activeEl.id === 'mainCommentInput') {
          this.handleMainCommentSubmit();
        } else if (activeEl.id.startsWith('replyInput-')) {
          const parentId = activeEl.id.split('replyInput-')[1];
          this.handleReplySubmit(parentId);
        } else if (activeEl.id.startsWith('editInput-')) {
          const commentId = activeEl.id.split('editInput-')[1];
          this.handleEditSubmit(commentId);
        }
      }
    }

    // '/' to focus main comments input
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      UI.elements.mainCommentInput.focus();
    }

    // Escape to close editors/replies
    if (e.key === 'Escape') {
      // Close open modals
      UI.showModal(UI.elements.deleteModal, false);
      UI.showModal(UI.elements.shareModal, false);

      // Close editing states
      const editingTextareas = document.querySelectorAll('[id^="editInput-"]');
      editingTextareas.forEach(ta => {
        const id = ta.id.split('editInput-')[1];
        UI.cancelEdit(id);
      });

      // Close reply states
      const replyComposers = document.querySelectorAll('[id^="replyComposer-"]');
      replyComposers.forEach(comp => {
        comp.innerHTML = '';
        comp.style.display = 'none';
      });
    }
  },

  /**
   * Processes all feed clicks (Event Delegation)
   * @param {Event} e 
   */
  handleFeedActions(e) {
    const target = e.target;
    
    // 1. Voting Actions
    const upvoteBtn = target.closest('.btn-upvote');
    if (upvoteBtn) {
      const id = upvoteBtn.dataset.id;
      this.handleVote(id, 'like');
      return;
    }

    const downvoteBtn = target.closest('.btn-downvote');
    if (downvoteBtn) {
      const id = downvoteBtn.dataset.id;
      this.handleVote(id, 'dislike');
      return;
    }

    // 2. Reply Composers triggers
    const replyBtn = target.closest('.btn-reply');
    if (replyBtn) {
      const id = replyBtn.dataset.id;
      UI.showReplyComposer(id);
      return;
    }

    const cancelReplyBtn = target.closest('.btn-cancel-reply');
    if (cancelReplyBtn) {
      const parentId = cancelReplyBtn.dataset.parentId;
      const comp = document.getElementById(`replyComposer-${parentId}`);
      comp.innerHTML = '';
      comp.style.display = 'none';
      return;
    }

    const submitReplyBtn = target.closest('.btn-submit-reply');
    if (submitReplyBtn) {
      const parentId = submitReplyBtn.dataset.parentId;
      this.handleReplySubmit(parentId);
      return;
    }

    // 3. Edit Composer triggers
    const editBtn = target.closest('.btn-edit');
    if (editBtn) {
      const id = editBtn.dataset.id;
      UI.showEditComposer(id);
      return;
    }

    const cancelEditBtn = target.closest('.btn-cancel-edit');
    if (cancelEditBtn) {
      const id = cancelEditBtn.dataset.id;
      UI.cancelEdit(id);
      return;
    }

    const submitEditBtn = target.closest('.btn-submit-edit');
    if (submitEditBtn) {
      const id = submitEditBtn.dataset.id;
      this.handleEditSubmit(id);
      return;
    }

    // 4. Delete Trigger
    const deleteBtn = target.closest('.btn-delete');
    if (deleteBtn) {
      this.state.commentIdToDelete = deleteBtn.dataset.id;
      UI.showModal(UI.elements.deleteModal, true);
      return;
    }

    // 5. Pin Trigger
    const pinBtn = target.closest('.btn-pin');
    if (pinBtn) {
      const id = pinBtn.dataset.id;
      this.handlePinToggle(id);
      return;
    }

    // 6. Report Trigger
    const reportBtn = target.closest('.btn-report');
    if (reportBtn) {
      const id = reportBtn.dataset.id;
      this.handleReport(id);
      return;
    }

    // 7. Share Link Trigger
    const shareBtn = target.closest('.btn-share');
    if (shareBtn) {
      const id = shareBtn.dataset.id;
      this.handleShareTrigger(id);
      return;
    }

    // 8. Copy Text Content Trigger
    const copyBtn = target.closest('.btn-copy');
    if (copyBtn) {
      const id = copyBtn.dataset.id;
      this.handleCopyContent(id);
      return;
    }
  },

  /**
   * Action: Vote on a comment
   */
  handleVote(id, type) {
    try {
      const { newScore, userVoteState } = Comments.voteComment(id, type);
      
      // Update DOM immediately instead of complete re-render for clean performance
      const card = document.getElementById(`card-${id}`);
      if (card) {
        const scoreVal = card.querySelector('.vote-score');
        const upBtn = card.querySelector('.btn-upvote');
        const downBtn = card.querySelector('.btn-downvote');
        
        scoreVal.textContent = newScore;
        
        // Remove classes
        scoreVal.className = 'vote-score';
        upBtn.classList.remove('upvoted');
        downBtn.classList.remove('downvoted');

        if (newScore > 0) scoreVal.classList.add('positive');
        if (newScore < 0) scoreVal.classList.add('negative');

        if (userVoteState === 'like') upBtn.classList.add('upvoted');
        if (userVoteState === 'dislike') downBtn.classList.add('downvoted');
      }
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  },

  /**
   * Action: Submit Inline Reply
   */
  handleReplySubmit(parentId) {
    const input = document.getElementById(`replyInput-${parentId}`);
    if (!input) return;
    const content = input.value.trim();

    try {
      Comments.addComment(content, parentId);
      
      // Close composer
      const composer = document.getElementById(`replyComposer-${parentId}`);
      composer.innerHTML = '';
      composer.style.display = 'none';
      
      this.render();
      UI.showToast('Reply added successfully!', 'success');
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  },

  /**
   * Action: Submit Edited Text
   */
  handleEditSubmit(commentId) {
    const input = document.getElementById(`editInput-${commentId}`);
    if (!input) return;
    const content = input.value.trim();

    try {
      Comments.editComment(commentId, content);
      UI.cancelEdit(commentId);
      this.render();
      UI.showToast('Comment updated!', 'success');
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  },

  /**
   * Action: Confirm Deletion
   */
  handleConfirmDelete() {
    const id = this.state.commentIdToDelete;
    if (!id) return;

    try {
      Comments.deleteComment(id);
      UI.showModal(UI.elements.deleteModal, false);
      this.render();

      UI.showToast('Comment and its replies deleted.', 'warning', {
        label: 'Undo',
        callback: () => {
          Comments.undoDelete();
          this.render();
          UI.showToast('Action undone! Comment restored.', 'success');
        }
      });

      this.state.commentIdToDelete = null;
    } catch (err) {
      UI.showToast(err.message, 'error');
      UI.showModal(UI.elements.deleteModal, false);
    }
  },

  /**
   * Action: Pin / Unpin comment
   */
  handlePinToggle(id) {
    try {
      const isPinned = Comments.togglePin(id);
      this.render();
      UI.showToast(isPinned ? 'Comment pinned to top!' : 'Comment unpinned.', 'success');
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  },

  /**
   * Action: Flag / Report comment
   */
  handleReport(id) {
    try {
      const isReported = Comments.reportComment(id);
      this.render();
      UI.showToast(
        isReported 
          ? 'Comment has been reported to moderators. Content blurred.' 
          : 'Report retracted.', 
        'warning'
      );
    } catch (err) {
      UI.showToast(err.message, 'error');
    }
  },

  /**
   * Action: Open Share Dialog with direct URL
   */
  handleShareTrigger(id) {
    // Generate Permalink: e.g. /index.html?comment=comment-123
    const url = new URL(window.location.href);
    url.searchParams.set('comment', id);
    
    UI.elements.shareUrlInput.value = url.toString();
    UI.showModal(UI.elements.shareModal, true);
  },

  /**
   * Action: Copy link of the comment
   */
  handleCopyShareUrl() {
    const urlInput = UI.elements.shareUrlInput;
    urlInput.select();
    urlInput.setSelectionRange(0, 99999); // Mobile compatibility

    try {
      navigator.clipboard.writeText(urlInput.value);
      UI.showToast('Share link copied to clipboard!', 'success');
      UI.showModal(UI.elements.shareModal, false);
    } catch (err) {
      UI.showToast('Failed to copy to clipboard.', 'error');
    }
  },

  /**
   * Action: Copy comment content to clipboard
   */
  handleCopyContent(id) {
    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === id);
    if (!comment) return;

    try {
      navigator.clipboard.writeText(comment.content);
      UI.showToast('Comment text copied!', 'success');
    } catch (err) {
      UI.showToast('Failed to copy text.', 'error');
    }
  },

  /**
   * System Action: Reset All Database Data
   */
  handleResetData() {
    if (confirm('Are you sure you want to restore the system default comments? All custom comments will be lost.')) {
      Storage.resetData();
      this.render();
      UI.showToast('Database reset to initial defaults.', 'success');
    }
  },

  /**
   * System Action: Export database to JSON file download
   */
  handleExportData() {
    try {
      const comments = Storage.getComments();
      const dataStr = JSON.stringify(comments, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'interactive_comments_export.json';
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      UI.showToast('Data exported successfully!', 'success');
    } catch (err) {
      UI.showToast('Failed to export data.', 'error');
    }
  },

  /**
   * System Action: Import comment data from uploaded JSON file
   */
  handleImportData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedData = JSON.parse(event.target.result);
        
        // Basic schema validation
        if (!Array.isArray(importedData)) {
          throw new Error('Data is not a valid JSON array.');
        }

        const validSchema = importedData.every(c => c.id && c.content && c.user && c.createdAt);
        if (!validSchema) {
          throw new Error('File schema is invalid. Missing required fields.');
        }

        Storage.saveComments(importedData);
        this.render();
        UI.showToast('Comments imported successfully!', 'success');
        
        // Reset file input value
        e.target.value = '';
      } catch (err) {
        UI.showToast(`Import failed: ${err.message}`, 'error');
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  },

  /**
   * System checks if deep-linked to comment, scrolls to and flashes it
   */
  handleDeepLink() {
    const urlParams = new URLSearchParams(window.location.search);
    const commentId = urlParams.get('comment');
    if (!commentId) return;

    // We wait slightly for initial render to finish
    setTimeout(() => {
      const card = document.getElementById(`card-${commentId}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Apply flash border effect
        card.style.borderColor = 'var(--primary-color)';
        card.style.boxShadow = '0 0 0 4px rgba(88, 101, 242, 0.4)';
        
        // Fade out highlights back to normal after 2.5s
        setTimeout(() => {
          card.style.borderColor = '';
          card.style.boxShadow = '';
        }, 2500);
      }
    }, 1200);
  },

  /**
   * Checks network connection state
   */
  checkOnlineStatus() {
    const banner = UI.elements.offlineBanner;
    if (navigator.onLine) {
      if (banner.style.display === 'block') {
        banner.style.display = 'none';
        UI.showToast('Connection restored. You are online.', 'success');
      }
    } else {
      banner.style.display = 'block';
      UI.showToast('You are currently offline. Operations will save locally.', 'warning');
    }
  }
};

// Start application when page is loaded
window.addEventListener('DOMContentLoaded', () => App.init());
