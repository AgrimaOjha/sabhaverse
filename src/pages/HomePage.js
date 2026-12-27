
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { postService, debateService } from '../services/api';

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const CATEGORIES = [
  { name: 'Philosophy', icon: 'book', color: 'var(--rangoli-purple)' },
  { name: 'Ayurveda', icon: 'heart-pulse', color: 'var(--mehendi-green)' },
  { name: 'Music', icon: 'music-note', color: 'var(--spice-orange)' },
  { name: 'History', icon: 'hourglass', color: 'var(--henna-brown)' },
  { name: 'Yoga', icon: 'person', color: 'var(--banyan-green)' },
  { name: 'Architecture', icon: 'building', color: 'var(--kolam-blue)' },
  { name: 'Literature', icon: 'journal', color: 'var(--jaipur-pink)' },
  { name: 'Science', icon: 'lightbulb', color: 'var(--madhubani-teal)' }
];

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

const formatDate = (date) => {
  if (!date) return 'Recently';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return 'Recently';

  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const formatCategory = (category) => {
  if (!category) return 'General';

  return category.charAt(0).toUpperCase() + category.slice(1);
};

const getExcerpt = (content, maxLength = 150) => {
  if (!content) return 'No description available.';

  if (content.length <= maxLength) return content;

  return `${content.substring(0, maxLength).trim()}...`;
};

const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    'Unable to load content. Please try again.'
  );
};

// --------------------------------------------------
// REUSABLE POST CARD
// --------------------------------------------------

const PostCard = ({ post }) => {
  const commentCount = post._count?.comments ?? post.commentCount ?? 0;

  return (
    <div className="col-md-6 col-lg-4 mb-4">
      <div className="sabha-card h-100">

        <div className="sabha-card-header d-flex justify-content-between align-items-center">
          <span
            className="badge"
            style={{ backgroundColor: 'var(--saffron)' }}
          >
            {formatCategory(post.category)}
          </span>

          <small>{formatDate(post.createdAt)}</small>
        </div>

        <div className="sabha-card-body">

          <h5 className="card-title mb-3">
            <Link
              to={`/post/${post.id}`}
              className="text-decoration-none"
              style={{ color: 'var(--peacock-blue)' }}
            >
              {post.title}
            </Link>
          </h5>

          <p className="card-text text-muted">
            {post.excerpt || getExcerpt(post.content)}
          </p>

          <div className="d-flex justify-content-between align-items-center mt-3">

            <div>
              <span className="me-3">
                <i className="bi bi-hand-thumbs-up me-1"></i>
                {post.upvotes ?? 0}
              </span>

              <span>
                <i className="bi bi-chat-dots me-1"></i>
                {commentCount}
              </span>
            </div>

            <small className="text-muted">
              By {post.author?.name || 'Community member'}
            </small>

          </div>
        </div>
      </div>
    </div>
  );
};

// --------------------------------------------------
// REUSABLE DEBATE CARD
// --------------------------------------------------

const DebateCard = ({ debate }) => {
  const replyCount = debate._count?.replies ?? debate.replyCount ?? 0;

  return (
    <div className="col-md-6 col-lg-4 mb-4">
      <div className="sabha-card h-100">

        <div className="sabha-card-header d-flex justify-content-between align-items-center">

          <span
            className="badge"
            style={{ backgroundColor: 'var(--peacock-blue)' }}
          >
            {formatCategory(debate.category || 'Debate')}
          </span>

          <small>{formatDate(debate.createdAt)}</small>
        </div>

        <div className="sabha-card-body">

          <h5 className="card-title mb-3">
            <Link
              to={`/debate/${debate.id}`}
              className="text-decoration-none"
              style={{ color: 'var(--peacock-blue)' }}
            >
              {debate.title}
            </Link>
          </h5>

          <p className="card-text text-muted">
            {getExcerpt(debate.description)}
          </p>

          <div className="d-flex justify-content-between align-items-center mt-3">

            <span className="small text-muted">
              <i className="bi bi-chat-dots me-1"></i>
              {replyCount} replies
            </span>

            <Link
              to={`/debate/${debate.id}`}
              className="btn btn-sm btn-outline-primary"
            >
              Join
            </Link>

          </div>

          <small className="text-muted d-block mt-2">
            By {debate.author?.name || 'Community member'}
          </small>

        </div>
      </div>
    </div>
  );
};

// --------------------------------------------------
// LOADING STATE
// --------------------------------------------------

const LoadingState = ({ message }) => (
  <div className="text-center py-5">
    <div
      className="spinner-border"
      role="status"
      style={{ color: 'var(--peacock-blue)' }}
    >
      <span className="visually-hidden">Loading...</span>
    </div>

    <p className="text-muted mt-3">{message}</p>
  </div>
);

// --------------------------------------------------
// EMPTY STATE
// --------------------------------------------------

const EmptyState = ({ title, message, action }) => (
  <div className="text-center py-5">

    <i
      className="bi bi-journal-text display-3"
      style={{ color: 'var(--rangoli-purple)' }}
    ></i>

    <h4 className="mt-3">{title}</h4>

    <p className="text-muted">{message}</p>

    {action}

  </div>
);

// --------------------------------------------------
// ERROR STATE
// --------------------------------------------------

const ErrorState = ({ message, onRetry }) => (
  <div className="alert alert-danger text-center my-4">

    <i className="bi bi-exclamation-circle me-2"></i>
    {message}

    <div className="mt-3">
      <button
        className="btn btn-outline-danger btn-sm"
        onClick={onRetry}
      >
        <i className="bi bi-arrow-clockwise me-1"></i>
        Try Again
      </button>
    </div>

  </div>
);

// --------------------------------------------------
// MAIN HOMEPAGE COMPONENT
// --------------------------------------------------

const HomePage = ({ user }) => {

  const location = useLocation();

  // Determine the currently selected page.
  const pathname = location.pathname;

  const isCategoryRoute = pathname.startsWith('/category/');

  const categorySlug = isCategoryRoute
    ? decodeURIComponent(pathname.split('/').pop()).toLowerCase()
    : '';

  const activeTab =
    pathname === '/posts' ? 'posts' :
    pathname === '/debates' ? 'debates' :
    pathname === '/categories' ? 'categories' :
    isCategoryRoute ? 'category' :
    'home';

  // Database-backed content.
  const [posts, setPosts] = useState([]);
  const [debates, setDebates] = useState([]);

  // Separate loading and error states.
  const [postsLoading, setPostsLoading] = useState(true);
  const [debatesLoading, setDebatesLoading] = useState(true);

  const [postsError, setPostsError] = useState('');
  const [debatesError, setDebatesError] = useState('');

  // Refresh trigger.
  const [refreshKey, setRefreshKey] = useState(0);

  const retryLoading = () => {
    setRefreshKey((previous) => previous + 1);
  };

  // --------------------------------------------------
  // FETCH REAL POSTS AND DEBATES
  // --------------------------------------------------

  useEffect(() => {

    let isActive = true;

    const fetchContent = async () => {

      setPostsLoading(true);
      setDebatesLoading(true);

      setPostsError('');
      setDebatesError('');

      // Fetch both resources independently.
      // One failing request should not hide the other.

      const [postsResult, debatesResult] = await Promise.allSettled([

        postService.getAllPosts(
          1,
          20,
          categorySlug || undefined
        ),

        debateService.getAllDebates(1, 20)

      ]);

      if (!isActive) return;

      // ------------------------------
      // HANDLE POSTS
      // ------------------------------

      if (postsResult.status === 'fulfilled') {

        const responseData = postsResult.value.data;

        const fetchedPosts = responseData?.posts || [];

        setPosts(fetchedPosts);

      } else {

        console.error('Failed to fetch posts:', postsResult.reason);

        setPosts([]);
        setPostsError(getErrorMessage(postsResult.reason));

      }

      // ------------------------------
      // HANDLE DEBATES
      // ------------------------------

      if (debatesResult.status === 'fulfilled') {

        const responseData = debatesResult.value.data;

        const fetchedDebates = responseData?.debates || [];

        setDebates(fetchedDebates);

      } else {

        console.error('Failed to fetch debates:', debatesResult.reason);

        setDebates([]);
        setDebatesError(getErrorMessage(debatesResult.reason));

      }

      setPostsLoading(false);
      setDebatesLoading(false);

    };

    fetchContent();

    return () => {
      isActive = false;
    };

  }, [categorySlug, refreshKey]);

  // Latest real debate for the featured section.
  const featuredDebate = debates.length > 0 ? debates[0] : null;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>

      {/* ==========================================
          POSTS / DEBATES NAVIGATION TABS
      ========================================== */}

      {(activeTab === 'posts' || activeTab === 'debates') && (

        <div className="container mt-4">

          <ul className="nav nav-tabs">

            <li className="nav-item">
              <Link
                to="/posts"
                className={`nav-link ${activeTab === 'posts' ? 'active' : ''}`}
                style={
                  activeTab === 'posts'
                    ? { color: 'var(--peacock-blue)', fontWeight: 'bold' }
                    : {}
                }
              >
                Posts
              </Link>
            </li>

            <li className="nav-item">
              <Link
                to="/debates"
                className={`nav-link ${activeTab === 'debates' ? 'active' : ''}`}
                style={
                  activeTab === 'debates'
                    ? { color: 'var(--peacock-blue)', fontWeight: 'bold' }
                    : {}
                }
              >
                Debates
              </Link>
            </li>

            <li className="nav-item">
              <Link
                to="/categories"
                className={`nav-link ${activeTab === 'categories' ? 'active' : ''}`}
              >
                Categories
              </Link>
            </li>

          </ul>

        </div>

      )}

      {/* ==========================================
          ALL POSTS PAGE
      ========================================== */}

      {activeTab === 'posts' && (

        <section className="py-5">

          <div className="container">

            <div className="d-flex justify-content-between align-items-center mb-4">

              <h2 style={{ color: 'var(--peacock-blue)' }}>
                All Posts
              </h2>

              {user && (
                <Link to="/create-post" className="btn btn-primary">
                  <i className="bi bi-plus-circle me-2"></i>
                  Create Post
                </Link>
              )}

            </div>

            {postsLoading && (
              <LoadingState message="Loading discussions from SabhaVerse..." />
            )}

            {!postsLoading && postsError && (
              <ErrorState
                message={postsError}
                onRetry={retryLoading}
              />
            )}

            {!postsLoading && !postsError && posts.length === 0 && (
              <EmptyState
                title="No posts yet"
                message="Be the first to share your knowledge with the SabhaVerse community."
                action={
                  user && (
                    <Link to="/create-post" className="btn btn-primary mt-2">
                      Create First Post
                    </Link>
                  )
                }
              />
            )}

            {!postsLoading && !postsError && posts.length > 0 && (

              <div className="row">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>

            )}

          </div>

        </section>

      )}

      {/* ==========================================
          ALL DEBATES PAGE
      ========================================== */}

      {activeTab === 'debates' && (

        <section className="py-5">

          <div className="container">

            <div className="d-flex justify-content-between align-items-center mb-4">

              <h2 style={{ color: 'var(--peacock-blue)' }}>
                All Debates
              </h2>

              {user && (
                <Link to="/create-debate" className="btn btn-primary">
                  <i className="bi bi-plus-circle me-2"></i>
                  Create Debate
                </Link>
              )}

            </div>

            {debatesLoading && (
              <LoadingState message="Loading debates from SabhaVerse..." />
            )}

            {!debatesLoading && debatesError && (
              <ErrorState
                message={debatesError}
                onRetry={retryLoading}
              />
            )}

            {!debatesLoading && !debatesError && debates.length === 0 && (
              <EmptyState
                title="No debates yet"
                message="Start the first debate and bring new perspectives to the community."
                action={
                  user && (
                    <Link to="/create-debate" className="btn btn-primary mt-2">
                      Start a Debate
                    </Link>
                  )
                }
              />
            )}

            {!debatesLoading && !debatesError && debates.length > 0 && (

              <div className="row">
                {debates.map((debate) => (
                  <DebateCard key={debate.id} debate={debate} />
                ))}
              </div>

            )}

          </div>

        </section>

      )}

      {/* ==========================================
          CATEGORY PAGE
      ========================================== */}

      {activeTab === 'category' && (

        <section className="py-5">

          <div className="container">

            <h2 className="mb-4" style={{ color: 'var(--peacock-blue)' }}>
              Category: {formatCategory(categorySlug)}
            </h2>

            {postsLoading && (
              <LoadingState message="Exploring this knowledge category..." />
            )}

            {!postsLoading && postsError && (
              <ErrorState
                message={postsError}
                onRetry={retryLoading}
              />
            )}

            {!postsLoading && !postsError && posts.length === 0 && (
              <EmptyState
                title="No discussions in this category yet"
                message={`There are currently no posts in ${formatCategory(categorySlug)}.`}
                action={
                  user && (
                    <Link to="/create-post" className="btn btn-primary mt-2">
                      Share Your Knowledge
                    </Link>
                  )
                }
              />
            )}

            {!postsLoading && !postsError && posts.length > 0 && (

              <div className="row">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>

            )}

          </div>

        </section>

      )}

      {/* ==========================================
          ALL CATEGORIES PAGE
      ========================================== */}

      {activeTab === 'categories' && (

        <section className="py-5" style={{ background: 'var(--silk-cream)' }}>

          <div className="container">

            <h2
              className="text-center mb-5"
              style={{ color: 'var(--peacock-blue)' }}
            >
              Explore Knowledge Categories
            </h2>

            <div className="row g-4">

              {CATEGORIES.map((category) => (

                <div className="col-md-6 col-lg-3" key={category.name}>

                  <Link
                    to={`/category/${category.name.toLowerCase()}`}
                    className="text-decoration-none"
                  >

                    <div
                      className="card h-100 border-0 shadow-sm"
                      style={{
                        borderRadius: '12px',
                        overflow: 'hidden',
                        transition: 'all 0.3s ease',
                        background: 'white'
                      }}
                    >

                      <div
                        style={{
                          height: '8px',
                          background: category.color
                        }}
                      ></div>

                      <div className="card-body text-center">

                        <div
                          className="mb-3"
                          style={{
                            width: '70px',
                            height: '70px',
                            borderRadius: '50%',
                            background: `linear-gradient(135deg, ${category.color}, white)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                          }}
                        >

                          <span
                            className="display-6"
                            style={{ color: 'var(--text-dark)' }}
                          >
                            <i className={`bi bi-${category.icon}`}></i>
                          </span>

                        </div>

                        <h5
                          className="card-title"
                          style={{ color: category.color }}
                        >
                          {category.name}
                        </h5>

                        <p className="card-text text-muted">
                          Explore the rich traditions of {category.name} in Indian Knowledge Systems.
                        </p>

                      </div>

                    </div>

                  </Link>

                </div>

              ))}

            </div>

          </div>

        </section>

      )}

      {/* ==========================================
          MAIN HOMEPAGE
      ========================================== */}

      {activeTab === 'home' && (

        <>

          {/* HERO SECTION */}

          <section
            className="py-5"
            style={{
              background: 'linear-gradient(135deg, var(--rangoli-purple) 0%, var(--mehendi-green) 100%)',
              color: 'white',
              position: 'relative',
              overflow: 'hidden'
            }}
          >

            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '5px',
                background: 'linear-gradient(90deg, var(--saffron), var(--lotus-pink), var(--spice-orange), var(--marigold))'
              }}
            ></div>

            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: '5px',
                background: 'linear-gradient(90deg, var(--marigold), var(--spice-orange), var(--lotus-pink), var(--saffron))'
              }}
            ></div>

            <div className="container py-5">

              <div className="row align-items-center">

                <div className="col-lg-12 text-center text-lg-start">

                  <h1
                    className="display-4 fw-bold mb-3"
                    style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.2)' }}
                  >
                    Welcome to SabhaVerse
                  </h1>

                  <p className="lead mb-4">
                    A digital platform for exploring and discussing Indian Knowledge Systems through structured debates and insightful conversations.
                  </p>

                  <div className="d-flex flex-column flex-sm-row gap-2">

                    {!user && (
                      <Link
                        to="/signup"
                        className="btn btn-lg w-100 w-sm-auto"
                        style={{
                          background: 'linear-gradient(135deg, var(--spice-orange), var(--saffron))',
                          color: 'white',
                          border: 'none',
                          boxShadow: '0 4px 10px rgba(255, 153, 51, 0.3)'
                        }}
                      >
                        Join the Sabha
                      </Link>
                    )}

                    <Link
                      to="/debates"
                      className="btn btn-lg w-100 w-sm-auto"
                      style={{
                        background: 'linear-gradient(135deg, var(--henna-brown), var(--clay-red))',
                        color: 'white',
                        border: 'none',
                        boxShadow: '0 4px 10px rgba(185, 43, 39, 0.3)'
                      }}
                    >
                      Explore Debates
                    </Link>

                  </div>

                </div>

              </div>

            </div>

          </section>

          {/* KNOWLEDGE CATEGORIES */}

          <section
            className="py-5"
            style={{ background: 'var(--silk-cream)' }}
          >

            <div className="container">

              <h2
                className="text-center mb-5"
                style={{
                  color: 'var(--henna-brown)',
                  textShadow: '1px 1px 2px rgba(0,0,0,0.1)'
                }}
              >
                Explore Knowledge Categories
              </h2>

              <div className="row g-4">

                {CATEGORIES.map((category) => (

                  <div className="col-md-6 col-lg-3" key={category.name}>

                    <Link
                      to={`/category/${category.name.toLowerCase()}`}
                      className="text-decoration-none"
                    >

                      <div
                        className="card h-100 border-0 shadow-sm"
                        style={{
                          borderRadius: '12px',
                          overflow: 'hidden',
                          transition: 'all 0.3s ease',
                          background: 'white'
                        }}
                      >

                        <div
                          style={{
                            height: '8px',
                            background: category.color
                          }}
                        ></div>

                        <div className="card-body text-center">

                          <div
                            className="mb-3"
                            style={{
                              width: '70px',
                              height: '70px',
                              borderRadius: '50%',
                              background: `linear-gradient(135deg, ${category.color}, white)`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              margin: '0 auto',
                              boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                            }}
                          >

                            <span
                              className="display-6"
                              style={{ color: 'var(--text-dark)' }}
                            >
                              <i className={`bi bi-${category.icon}`}></i>
                            </span>

                          </div>

                          <h5
                            className="card-title"
                            style={{ color: category.color }}
                          >
                            {category.name}
                          </h5>

                          <p className="card-text text-muted">
                            Explore the rich traditions of {category.name} in Indian Knowledge Systems.
                          </p>

                        </div>

                      </div>

                    </Link>

                  </div>

                ))}

              </div>

            </div>

          </section>

          {/* LATEST DISCUSSIONS */}

          <section className="py-5">

            <div className="container">

              <div className="d-flex justify-content-between align-items-center mb-4">

                <h2 style={{ color: 'var(--peacock-blue)' }}>
                  Latest Discussions
                </h2>

                <Link to="/posts" className="btn btn-outline-primary">
                  View All
                </Link>

              </div>

              {postsLoading && (
                <LoadingState message="Loading the latest community discussions..." />
              )}

              {!postsLoading && postsError && (
                <ErrorState
                  message={postsError}
                  onRetry={retryLoading}
                />
              )}

              {!postsLoading && !postsError && posts.length === 0 && (

                <EmptyState
                  title="The Sabha is waiting for its first discussion!"
                  message="Share an idea, knowledge or perspective and start the conversation."
                  action={
                    user && (
                      <Link to="/create-post" className="btn btn-primary mt-2">
                        Create First Post
                      </Link>
                    )
                  }
                />

              )}

              {!postsLoading && !postsError && posts.length > 0 && (

                <div className="row">

                  {posts.slice(0, 3).map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}

                </div>

              )}

            </div>

          </section>

          {/* FEATURED DEBATE */}

          <section
            className="py-5"
            style={{
              background: 'linear-gradient(135deg, var(--silk-cream), white)'
            }}
          >

            <div className="container">

              <h2 className="text-center mb-5 lotus-header">
                Featured Debate
              </h2>

              {debatesLoading && (
                <LoadingState message="Discovering active debates..." />
              )}

              {!debatesLoading && debatesError && (
                <ErrorState
                  message={debatesError}
                  onRetry={retryLoading}
                />
              )}

              {!debatesLoading && !debatesError && !featuredDebate && (

                <EmptyState
                  title="No debates have started yet"
                  message="Be the first to introduce a question worth discussing."
                  action={
                    user && (
                      <Link to="/create-debate" className="btn btn-primary mt-2">
                        Start a Debate
                      </Link>
                    )
                  }
                />

              )}

              {!debatesLoading && !debatesError && featuredDebate && (

                <div
                  className="indian-border p-4"
                  style={{
                    background: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.1)',
                    borderTop: '5px solid var(--jaipur-pink)'
                  }}
                >

                  <h3
                    className="mb-3"
                    style={{ color: 'var(--madhubani-teal)' }}
                  >
                    {featuredDebate.title}
                  </h3>

                  <p className="mb-3">
                    {featuredDebate.description}
                  </p>

                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">

                    <div>

                      <span className="me-3">
                        <i className="bi bi-chat-dots me-1"></i>
                        {featuredDebate._count?.replies ?? 0} replies
                      </span>

                      <span className="text-muted">
                        By {featuredDebate.author?.name || 'Community member'}
                      </span>

                    </div>

                    <Link
                      to={`/debate/${featuredDebate.id}`}
                      className="btn btn-primary"
                      style={{
                        background: 'linear-gradient(135deg, var(--jaipur-pink), var(--rangoli-purple))',
                        border: 'none',
                        padding: '10px 25px',
                        borderRadius: '30px',
                        boxShadow: '0 4px 15px rgba(213, 62, 132, 0.3)'
                      }}
                    >
                      Join the Debate
                    </Link>

                  </div>

                </div>

              )}

            </div>

          </section>

        </>

      )}

      {/* ==========================================
          BOTTOM CALL TO ACTION
      ========================================== */}

      <section
        className="py-5"
        style={{
          background: 'linear-gradient(135deg, var(--saffron) 0%, var(--turmeric) 100%)',
          color: 'white'
        }}
      >

        <div className="container text-center py-4">

          <h2 className="mb-4">
            Ready to share your knowledge?
          </h2>

          <p className="lead mb-4">
            Join our community of scholars and enthusiasts exploring the rich traditions of Indian Knowledge Systems.
          </p>

          {!user && (

            <Link
              to="/signup"
              className="btn btn-lg w-100 w-sm-auto"
              style={{
                backgroundColor: 'white',
                color: 'var(--peacock-blue)'
              }}
            >
              Create an Account
            </Link>

          )}

          {user && (

            <Link
              to="/create-post"
              className="btn btn-lg"
              style={{
                backgroundColor: 'white',
                color: 'var(--peacock-blue)'
              }}
            >
              Share Your Knowledge
            </Link>

          )}

        </div>

      </section>

    </>
  );
};

export default HomePage;
