
import axios from 'axios';

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach JWT automatically to authenticated requests.
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// --------------------------------------------------
// AUTH SERVICE
// --------------------------------------------------

export const authService = {
  register: async (userData) => {
    const response = await API.post('/api/auth/register', userData);

    if (response.data?.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response;
  },

  login: async (credentials) => {
    const response = await API.post('/api/auth/login', credentials);

    if (response.data?.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response;
  },

  getCurrentUser: () => API.get('/api/auth/me'),

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  isAuthenticated: () => Boolean(localStorage.getItem('token'))
};

// --------------------------------------------------
// POST SERVICE
// --------------------------------------------------

export const postService = {
  getLikedPosts: () =>
  API.get('/api/posts/liked'),
  getAllPosts: (
  page = 1,
  limit = 10,
  category,
  sortBy = 'createdAt',
  order = 'desc',
  search = ''
) =>
  API.get('/api/posts', {
    params: {
      page,
      limit,
      category,
      sortBy,
      order,
      search
    }
  }),

  getPostById: (id) =>
    API.get(`/api/posts/${id}`),

  createPost: (postData) =>
    API.post('/api/posts', postData),

  updatePost: (id, postData) =>
    API.put(`/api/posts/${id}`, postData),

  deletePost: (id) =>
    API.delete(`/api/posts/${id}`),

  upvotePost: (id) =>
    API.post(`/api/posts/${id}/upvote`)
};

// --------------------------------------------------
// COMMENT SERVICE
// --------------------------------------------------

export const commentService = {
  getLikedComments: () =>
  API.get('/api/comments/liked'),
  createComment: (commentData) =>
    API.post('/api/comments', commentData),

  updateComment: (id, commentData) =>
    API.put(`/api/comments/${id}`, commentData),

  deleteComment: (id) =>
    API.delete(`/api/comments/${id}`),

  upvoteComment: (id) =>
    API.post(`/api/comments/${id}/upvote`)
};

// --------------------------------------------------
// DEBATE SERVICE
// --------------------------------------------------

export const debateService = {
  getAllDebates: (
    page = 1,
    limit = 10,
    category,
    sortBy = 'createdAt',
    order = 'desc'
  ) =>
    API.get('/api/debates', {
      params: { page, limit, category, sortBy, order }
    }),

  getDebateById: (id) =>
    API.get(`/api/debates/${id}`),

  createDebate: (debateData) =>
    API.post('/api/debates', debateData),

  updateDebate: (id, debateData) =>
    API.put(`/api/debates/${id}`, debateData),

  deleteDebate: (id) =>
    API.delete(`/api/debates/${id}`),

  addReply: (debateId, replyData) =>
    API.post(`/api/debates/${debateId}/replies`, replyData),

  upvoteDebate: (id) =>
    API.post(`/api/debates/${id}/upvote`)
};

// --------------------------------------------------
// SAVED POST SERVICE
// --------------------------------------------------

export const savedPostService = {
  // Retrieve bookmarks belonging to logged-in user.
  getSavedPosts: () =>
    API.get('/api/saved-posts'),

  // Save a post.
  savePost: (postId) =>
    API.post(`/api/saved-posts/${postId}`),

  // Remove a bookmark.
  removeSavedPost: (postId) =>
    API.delete(`/api/saved-posts/${postId}`)
};

// --------------------------------------------------
// DEFAULT EXPORT
// --------------------------------------------------
// --------------------------------------------------
// SABHA AI SERVICE
// --------------------------------------------------

export const aiService = {
  sendMessage: (message, history = []) =>
    API.post('/api/ai/chat', { message, history }),

  analyzePost: (postId) =>
    API.post(`/api/ai/analyze/post/${postId}`),

  analyzeDebate: (debateId) =>
    API.post(`/api/ai/analyze/debate/${debateId}`),

  assistWriting: (payload) =>
    API.post('/api/ai/writing', payload),
};