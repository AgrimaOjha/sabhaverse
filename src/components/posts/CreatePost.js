import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { postService } from '../../services/api';

const CreatePost = ({ user }) => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('philosophy');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {

    if (!user) {

      const t = setTimeout(() => navigate('/login'), 100);
      return () => clearTimeout(t);
    }
  }, [user, navigate]);

  
const handleSubmit = async (e) => {
  e.preventDefault();
  setError('');
  setSuccess('');

  if (!title.trim() || !content.trim()) {
    setError('Title and content are required');
    return;
  }

  const token = localStorage.getItem('token');

  if (!token) {
    setError('Please log in before publishing.');
    navigate('/login');
    return;
  }

  setLoading(true);

  try {
    const response = await postService.createPost({
      title: title.trim(),
      content: content.trim(),
      category
    });

    if (!response?.data?.id) {
      throw new Error('The server did not confirm post creation.');
    }

    setSuccess('Post published successfully!');
    navigate(`/post/${response.data.id}`);

  } catch (err) {
    console.error('Post creation failed:', err);

    setError(
      err.response?.data?.message ||
      err.message ||
      'Unable to publish post. Please try again.'
    );
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="indian-border p-4">
            <h2 className="lotus-header mb-3">Create New Post</h2>
            <p className="text-muted mb-4">Share your thoughts with the community.</p>

            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {success && <div className="alert alert-success" role="alert">{success}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a clear, descriptive title"
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="philosophy">Philosophy</option>
                  <option value="ayurveda">Ayurveda</option>
                  <option value="music">Music</option>
                  <option value="history">History</option>
                  <option value="yoga">Yoga</option>
                  <option value="architecture">Architecture</option>
                  <option value="literature">Literature</option>
                  <option value="science">Science</option>
                </select>
              </div>

              <div className="mb-3">
                <label className="form-label">Content</label>
                <textarea
                  className="form-control"
                  rows="8"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your post here..."
                  required
                ></textarea>
              </div>

              <div className="d-flex justify-content-between align-items-center">
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Publishing...' : 'Publish'}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => navigate(-1)} disabled={loading}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePost;