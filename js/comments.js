/**
 * Comment Business Logic & Operations
 */

const Comments = {
  // State for supporting the Undo action
  undoSnapshot: null,

  /**
   * Add a top-level comment or a reply
   * @param {string} content 
   * @param {string|null} parentId 
   * @returns {Object} The created comment
   */
  addComment(content, parentId = null) {
    const user = Auth.getCurrentUser();
    if (!user) throw new Error('You must be logged in to post comments.');

    const cleanContent = content.trim();
    if (!cleanContent) throw new Error('Comment content cannot be empty.');
    if (cleanContent.length > 500) throw new Error('Comment exceeds 500 character limit.');

    const newComment = {
      id: Utils.generateId(),
      parentId: parentId,
      content: cleanContent,
      createdAt: new Date().toISOString(),
      score: 0,
      user: {
        username: user.username,
        avatar: user.avatar
      },
      pinned: false,
      reported: false
    };

    const comments = Storage.getComments();
    comments.push(newComment);
    Storage.saveComments(comments);

    return newComment;
  },

  /**
   * Edit a comment's content
   * @param {string} commentId 
   * @param {string} newContent 
   * @returns {Object} Updated comment
   */
  editComment(commentId, newContent) {
    const user = Auth.getCurrentUser();
    if (!user) throw new Error('You must be logged in to edit comments.');

    const cleanContent = newContent.trim();
    if (!cleanContent) throw new Error('Comment content cannot be empty.');
    if (cleanContent.length > 500) throw new Error('Comment exceeds 500 character limit.');

    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === commentId);

    if (!comment) throw new Error('Comment not found.');
    
    // Check ownership: only the author or an admin can edit
    if (comment.user.username !== user.username && user.username !== 'admin_user') {
      throw new Error('You do not have permission to edit this comment.');
    }

    comment.content = cleanContent;
    comment.editedAt = new Date().toISOString();
    Storage.saveComments(comments);

    return comment;
  },

  /**
   * Delete a comment (and recursively delete replies or soft-delete)
   * @param {string} commentId 
   */
  deleteComment(commentId) {
    const user = Auth.getCurrentUser();
    if (!user) throw new Error('You must be logged in to delete comments.');

    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === commentId);

    if (!comment) throw new Error('Comment not found.');

    // Check ownership or admin status
    if (comment.user.username !== user.username && user.username !== 'admin_user') {
      throw new Error('You do not have permission to delete this comment.');
    }

    // Save snapshot of all comments before delete for potential UNDO
    this.undoSnapshot = JSON.parse(JSON.stringify(comments));

    // Gather all children recursively to delete them as well
    const idsToDelete = new Set([commentId]);
    let checking = true;
    while (checking) {
      const initialSize = idsToDelete.size;
      comments.forEach(c => {
        if (c.parentId && idsToDelete.has(c.parentId)) {
          idsToDelete.add(c.id);
        }
      });
      if (idsToDelete.size === initialSize) {
        checking = false;
      }
    }

    // Filter out deleted comments
    const updatedComments = comments.filter(c => !idsToDelete.has(c.id));
    Storage.saveComments(updatedComments);
  },

  /**
   * Restore the comment database from the pre-delete snapshot
   */
  undoDelete() {
    if (this.undoSnapshot) {
      Storage.saveComments(this.undoSnapshot);
      this.undoSnapshot = null;
      return true;
    }
    return false;
  },

  /**
   * Handles Upvoting / Downvoting (Score calculation)
   * @param {string} commentId 
   * @param {string} voteType - 'like' or 'dislike'
   * @returns {Object} { newScore, userVoteState }
   */
  voteComment(commentId, voteType) {
    const user = Auth.getCurrentUser();
    if (!user) throw new Error('You must be logged in to rate comments.');

    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === commentId);
    if (!comment) throw new Error('Comment not found.');

    const votes = Storage.getVotes();
    const currentVote = votes[commentId]; // undefined, 'like', or 'dislike'

    let scoreChange = 0;
    let newVote = null;

    if (voteType === 'like') {
      if (currentVote === 'like') {
        // Remove like
        scoreChange = -1;
        newVote = null;
      } else if (currentVote === 'dislike') {
        // Dislike to Like (flip)
        scoreChange = 2;
        newVote = 'like';
      } else {
        // New Like
        scoreChange = 1;
        newVote = 'like';
      }
    } else if (voteType === 'dislike') {
      if (currentVote === 'dislike') {
        // Remove dislike
        scoreChange = 1;
        newVote = null;
      } else if (currentVote === 'like') {
        // Like to Dislike (flip)
        scoreChange = -2;
        newVote = 'dislike';
      } else {
        // New Dislike
        scoreChange = -1;
        newVote = 'dislike';
      }
    }

    comment.score = (comment.score || 0) + scoreChange;
    Storage.saveComments(comments);

    if (newVote) {
      votes[commentId] = newVote;
    } else {
      delete votes[commentId];
    }
    Storage.saveVotes(votes);

    return {
      newScore: comment.score,
      userVoteState: newVote
    };
  },

  /**
   * Toggle Pin status (moderator feature, or admin_user mock account)
   * @param {string} commentId 
   * @returns {boolean} New pinned state
   */
  togglePin(commentId) {
    const user = Auth.getCurrentUser();
    if (!user) throw new Error('You must be logged in to pin comments.');
    
    // Simulate that only comments by or pinned by admin_user or OP can be pinned
    // For demonstration, let's allow the admin_user or any user to pin comments they own
    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === commentId);
    if (!comment) throw new Error('Comment not found.');

    if (user.username !== 'admin_user' && comment.user.username !== user.username) {
      throw new Error('Only the comment author or a moderator can pin this comment.');
    }

    comment.pinned = !comment.pinned;
    Storage.saveComments(comments);
    return comment.pinned;
  },

  /**
   * Report a comment (moderation simulation)
   * @param {string} commentId 
   * @returns {boolean} New reported state
   */
  reportComment(commentId) {
    const user = Auth.getCurrentUser();
    if (!user) throw new Error('You must be logged in to report comments.');

    const comments = Storage.getComments();
    const comment = comments.find(c => c.id === commentId);
    if (!comment) throw new Error('Comment not found.');

    comment.reported = !comment.reported;
    Storage.saveComments(comments);
    return comment.reported;
  }
};
