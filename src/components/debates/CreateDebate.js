
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { debateService } from '../../services/api';

const CreateDebate = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Philosophy');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const categories = [
    'Philosophy',
    'Education',
    'Mathematics',
    'Science',
    'Culture',
    'Politics',
    'Religion',
    'Technology',
    'Arts',
    'General'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !description.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    const token = localStorage.getItem('token');

    if (!token) {
      navigate('/login');
      return;
    }

    setLoading(true);

    try {
      const response = await debateService.createDebate({
        title: title.trim(),
        description: description.trim(),
        category
      });

      const createdDebate = response.data;

      if (!createdDebate?.id) {
        throw new Error('Server did not confirm debate creation.');
      }

      navigate(`/debate/${createdDebate.id}`);

    } catch (err) {
      console.error('Debate creation failed:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to create debate. Please try again.'
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">

          <h1
            className="mb-4"
            style={{ color: 'var(--peacock-blue)' }}
          >
            Create New Debate
          </h1>

          <div className="indian-border mb-4 p-4">

            <form onSubmit={handleSubmit}>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <div className="mb-3">

                <label htmlFor="debateTitle" className="form-label">
                  Debate Title
                </label>

                <input
                  type="text"
                  className="form-control"
                  id="debateTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a clear, concise title for your debate"
                  required
                  maxLength={200}
                />

              </div>

              <div className="mb-3">

                <label htmlFor="debateDescription" className="form-label">
                  Description
                </label>

                <textarea
                  className="form-control"
                  id="debateDescription"
                  rows="5"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide context and frame the debate question clearly"
                  required
                />

              </div>

              <div className="mb-3">

                <label htmlFor="debateCategory" className="form-label">
                  Category
                </label>

                <select
                  className="form-select"
                  id="debateCategory"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >

                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}

                </select>

              </div>

              <div className="d-grid gap-2">

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Creating Debate...' : 'Create Debate'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate(-1)}
                  disabled={loading}
                >
                  Cancel
                </button>

              </div>

            </form>

          </div>

          <div className="indian-border p-4">

            <h4 className="lotus-header">
              Debate Guidelines
            </h4>

            <ul className="list-group list-group-flush">

              <li className="list-group-item">
                Frame your debate as a clear question or proposition.
              </li>

              <li className="list-group-item">
                Choose a specific topic rather than something too broad.
              </li>

              <li className="list-group-item">
                Provide enough context in the description.
              </li>

              <li className="list-group-item">
                Select the most appropriate category.
              </li>

              <li className="list-group-item">
                Be respectful and open to different viewpoints.
              </li>

            </ul>

          </div>

        </div>
      </div>
    </div>
  );
};

export default CreateDebate;
