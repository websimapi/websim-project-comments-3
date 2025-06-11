function parseTextToDocument(text) {
  return {
    type: "document",
    children: [
      {
        type: "paragraph",
        children: [
          { type: "text", text: text.trim() }
        ]
      }
    ]
  };
}

class WebsimSocket {
  constructor() {
    this.callbacks = {};
    this.collections = {};
  }

  collection(collectionName) {
    if (!this.collections[collectionName]) {
      this.collections[collectionName] = new Collection(collectionName, this);
    }
    return this.collections[collectionName];
  }
}

class Collection {
  constructor(name, room) {
    this.name = name;
    this.room = room;
    this.data = [];
    this.subscribers = [];
    this.fetchData();
  }

  async fetchData() {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      let data;
      if (window.websim && typeof window.websim.getComments === 'function') {
        data = await window.websim.getComments(projectId);
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments?sort_order=asc`);
        const json = await response.json();
        data = { comments: json.comments && json.comments.data ? json.comments.data : [] };
      }
      this.data = data.comments.map(({ comment }) => {
        return {
          message: typeof comment.content === 'string' ? comment.content : '',
          username: comment.author.username,
          id: comment.id,
          createdAt: comment.created_at
        };
      });
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  }

  async create(data) {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      const content = data.message.trim();
      
      // Get the current user's username
      const currentUser = await window.websim.getCurrentUser();
      if (currentUser && currentUser.username) {
        // Increment activity count for the current user
        userActivityCount.set(currentUser.username, (userActivityCount.get(currentUser.username) || 0) + 1);
        updateLeaderboard();
      }

      // Use websim API if available, otherwise use direct fetch
      let commentResponse;
      if (window.websim && typeof window.websim.createComment === 'function') {
        commentResponse = await window.websim.createComment(projectId, { content });
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content })
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        commentResponse = await response.json();
      }
      
      const comment = commentResponse.comment;
      const newComment = {
        message: content,
        username: comment.author.username,
        id: comment.id || crypto.randomUUID(),
        createdAt: comment.created_at || new Date().toISOString()
      };
      
      this.data.push(newComment);
      this.triggerSubscribers();
      
      return newComment;
    } catch (error) {
      console.error('Error creating comment:', error);
      throw error;
    }
  }

  async update(id, newData) {
    // Implement update functionality if needed.
  }

  async delete(id) {
    try {
      const project = await window.websim.getCurrentProject();
      const projectId = project.id;
      let deleteResponse;
      if (window.websim && typeof window.websim.deleteComment === 'function') {
        deleteResponse = await window.websim.deleteComment(projectId, id);
      } else {
        const response = await fetch(`/api/v1/projects/${projectId}/comments/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        });
        deleteResponse = await response.json();
      }
      this.data = this.data.filter(comment => comment.id !== id);
      this.triggerSubscribers();
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  }

  getList() {
    return this.data;
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    callback(this.data);
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  triggerSubscribers() {
    this.subscribers.forEach(sub => sub(this.data));
  }

  filter() {
    return this;
  }
}

async function getCurrentProject() {
  const project = await window.websim.getCurrentProject();
  return project.id;
}

async function fetchCommentPage(projectId, cursor = null) {
  try {
    const params = new URLSearchParams();
    if (cursor) params.set('after', cursor);
    params.set('first', '100');
    params.set('sort_order', 'asc');

    const response = await fetch(`/api/v1/projects/${projectId}/comments?${params}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data.comments;
  } catch (error) {
    console.error('Error fetching comments:', error);
    return { data: [], meta: { has_next_page: false } };
  }
}

async function* commentPaginator(projectId) {
  let hasNextPage = true;
  let cursor = null;
  while (hasNextPage) {
    const page = await fetchCommentPage(projectId, cursor);
    yield page.data;
    hasNextPage = page.meta.has_next_page;
    cursor = page.meta.end_cursor;
  }
}

async function getLikesAndFollowers() {
  try {
    const creatorUsername = (await window.websim.getCreatedBy()).username;
    const projectId = (await window.websim.getCurrentProject()).id;
    
    // Get creator's followers with error handling
    let followers = new Set();
    try {
      const followersResponse = await fetch(`/api/v1/users/${creatorUsername}/followers`);
      if (followersResponse.ok) {
        const followersData = await followersResponse.json();
        followers = new Set(followersData.followers.data.map(f => f.follow.user.username));
      }
    } catch (error) {
      console.warn('Error fetching followers:', error);
    }

    // Get project likes with error handling
    let likers = new Set();
    try {
      const likesResponse = await fetch(`/api/v1/project/${projectId}/like`);
      if (likesResponse.ok) {
        const likesData = await likesResponse.json();
        likers = new Set(likesData.likes ? likesData.likes.map(l => l.user.username) : []);
      }
    } catch (error) {
      console.warn('Error fetching likes:', error);
    }

    return { followers, likers };
  } catch (error) {
    console.error('Error in getLikesAndFollowers:', error);
    return { followers: new Set(), likers: new Set() };
  }
}

window.WebsimSocket = WebsimSocket;
window.getLikesAndFollowers = getLikesAndFollowers;