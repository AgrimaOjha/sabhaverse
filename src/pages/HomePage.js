
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { postService, debateService } from '../services/api';
import './homepage.css';

// ==================================================
// CATEGORY DATA
// ==================================================

const CATEGORIES = [
  {
    name: 'Philosophy',
    icon: 'book',
    accent: '#8A6BBE',
    description: 'Explore ideas, schools of thought and the nature of existence.'
  },
  {
    name: 'Ayurveda',
    icon: 'heart-pulse',
    accent: '#39866A',
    description: 'Discover traditional approaches to health and wellbeing.'
  },
  {
    name: 'Music',
    icon: 'music-note',
    accent: '#E76D4C',
    description: 'Explore the traditions of raga, rhythm and sound.'
  },
  {
    name: 'History',
    icon: 'hourglass',
    accent: '#9C6146',
    description: 'Uncover the stories, texts and events that shaped India.'
  },
  {
    name: 'Yoga',
    icon: 'person',
    accent: '#4B9B72',
    description: 'Explore practices of movement, discipline and awareness.'
  },
  {
    name: 'Architecture',
    icon: 'building',
    accent: '#5E88A6',
    description: "Discover the principles behind India's built heritage."
  },
  {
    name: 'Literature',
    icon: 'journal',
    accent: '#C34E80',
    description: 'Read and discuss the richness of Indian literary traditions.'
  },
  {
    name: 'Science',
    icon: 'lightbulb',
    accent: '#168985',
    description: 'Explore ideas in mathematics, astronomy and discovery.'
  }
];

// ==================================================
// HELPER FUNCTIONS
// ==================================================

const formatDate = (date) => {
  if (!date) return 'Recently';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Recently';
  }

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

const getExcerpt = (content, maxLength = 155) => {
  if (!content) {
    return 'Join the conversation and share your perspective.';
  }

  if (content.length <= maxLength) return content;

  return `${content.substring(0, maxLength).trim()}...`;
};

const getErrorMessage = (error) => (
  error.response?.data?.message ||
  'Unable to load content. Please try again.'
);

// ==================================================
// CATEGORY GRID
// ==================================================

const CategoryGrid = () => (
  <div className="sv-category-grid">
    {CATEGORIES.map((category, index) => (
      <Link
        key={category.name}
        to={`/category/${category.name.toLowerCase()}`}
        className="sv-category-card"
        style={{ '--category-accent': category.accent }}
      >
        <div className="sv-category-card__top">
          <span className="sv-category-card__number">
            {String(index + 1).padStart(2, '0')}
          </span>

          <i
            className={`bi bi-${category.icon}`}
            aria-hidden="true"
          />
        </div>

        <div>
          <h3>{category.name}</h3>
          <p>{category.description}</p>
        </div>

        <span className="sv-category-card__link">
          Explore field
          <i className="bi bi-arrow-up-right" />
        </span>
      </Link>
    ))}
  </div>
);

// ==================================================
// POST CARD
// ==================================================

const PostCard = ({ post }) => {
  const commentCount =
    post._count?.comments ?? post.commentCount ?? 0;

  return (
    <article className="sv-post-card">

      <div className="sv-post-card__top">
        <span className="sv-post-card__category">
          {formatCategory(post.category)}
        </span>

        <span className="sv-post-card__date">
          {formatDate(post.createdAt)}
        </span>
      </div>

      <div className="sv-post-card__body">
        <h3>
          <Link to={`/post/${post.id}`}>
            {post.title}
          </Link>
        </h3>

        <p>
          {post.excerpt || getExcerpt(post.content)}
        </p>

        <div className="sv-post-card__footer">
          <div className="sv-post-card__stats">
            <span>
              <i className="bi bi-hand-thumbs-up" />
              {post.upvotes ?? 0}
            </span>

            <span>
              <i className="bi bi-chat-dots" />
              {commentCount}
            </span>
          </div>

          <span className="sv-post-card__author">
            By {post.author?.name || 'Community member'}
          </span>
        </div>
      </div>

      <Link
        to={`/post/${post.id}`}
        className="sv-post-card__open"
        aria-label={`Read ${post.title}`}
      >
        Read discussion
        <i className="bi bi-arrow-right" />
      </Link>

    </article>
  );
};

// ==================================================
// DEBATE CARD
// ==================================================

const DebateCard = ({ debate }) => {
  const replyCount =
    debate._count?.replies ?? debate.replyCount ?? 0;

  return (
    <article className="sv-debate-list-card">

      <div className="sv-debate-list-card__meta">
        <span>
          {formatCategory(debate.category || 'Debate')}
        </span>

        <span>{formatDate(debate.createdAt)}</span>
      </div>

      <h3>
        <Link to={`/debate/${debate.id}`}>
          {debate.title}
        </Link>
      </h3>

      <p>{getExcerpt(debate.description)}</p>

      <div className="sv-debate-list-card__footer">
        <span>
          <i className="bi bi-chat-dots" />
          {replyCount}{' '}
          {replyCount === 1 ? 'reply' : 'replies'}
        </span>

        <span>
          By {debate.author?.name || 'Community member'}
        </span>
      </div>

      <Link
        to={`/debate/${debate.id}`}
        className="sv-text-link"
      >
        Join discussion
        <i className="bi bi-arrow-right" />
      </Link>

    </article>
  );
};

// ==================================================
// LOADING STATE
// ==================================================

const LoadingState = ({ message }) => (
  <div className="sv-state">
    <div className="spinner-border" role="status">
      <span className="visually-hidden">Loading...</span>
    </div>

    <p>{message}</p>
  </div>
);

// ==================================================
// EMPTY STATE
// ==================================================

const EmptyState = ({ title, message, action }) => (
  <div className="sv-empty-state">
    <i
      className="bi bi-journal-bookmark"
      aria-hidden="true"
    />

    <h3>{title}</h3>
    <p>{message}</p>

    {action}
  </div>
);

// ==================================================
// ERROR STATE
// ==================================================

const ErrorState = ({ message, onRetry }) => (
  <div className="sv-error-state" role="alert">
    <i className="bi bi-exclamation-circle" />

    <span>{message}</span>

    <button type="button" onClick={onRetry}>
      Try again
    </button>
  </div>
);

// ==================================================
// PAGE TABS
// ==================================================

const PageTabs = ({ activeTab }) => (
  <div className="sv-page-tabs">

    <Link
      to="/posts"
      className={activeTab === 'posts' ? 'active' : ''}
    >
      Posts
    </Link>

    <Link
      to="/debates"
      className={activeTab === 'debates' ? 'active' : ''}
    >
      Debates
    </Link>

    <Link
      to="/categories"
      className={activeTab === 'categories' ? 'active' : ''}
    >
      Categories
    </Link>

  </div>
);

// ==================================================
// MAIN HOMEPAGE
// ==================================================

const HomePage = ({ user }) => {

  const location = useLocation();
  const pathname = location.pathname;

  // Determine active page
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

  // ==================================================
  // CONTENT STATE
  // ==================================================

  const [posts, setPosts] = useState([]);
  const [debates, setDebates] = useState([]);

  const [postsLoading, setPostsLoading] = useState(true);
  const [debatesLoading, setDebatesLoading] = useState(true);

  const [postsError, setPostsError] = useState('');
  const [debatesError, setDebatesError] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

  // ==================================================
  // POST DISCOVERY STATE
  // ==================================================

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortOption, setSortOption] = useState('newest');

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchQuery('');
    setSelectedCategory('');
    setSortOption('newest');
  };

  const hasActiveFilters =
    Boolean(searchQuery || selectedCategory || sortOption !== 'newest');

  const retryLoading = () => {
    setRefreshKey((previous) => previous + 1);
  };

  // ==================================================
  // FETCH DATABASE CONTENT
  // ==================================================

  useEffect(() => {
    let isActive = true;

    const fetchContent = async () => {
      setPostsLoading(true);
      setDebatesLoading(true);

      setPostsError('');
      setDebatesError('');

      // Sorting options
      const sortConfig = {
        newest: {
          sortBy: 'createdAt',
          order: 'desc'
        },
        popular: {
          sortBy: 'upvotes',
          order: 'desc'
        },
        oldest: {
          sortBy: 'createdAt',
          order: 'asc'
        },
        title: {
          sortBy: 'title',
          order: 'asc'
        }
      };

      const selectedSort =
        activeTab === 'posts' ? sortOption : 'newest';

      const { sortBy, order } =
        sortConfig[selectedSort] || sortConfig.newest;

      // Category URL takes priority
      const effectiveCategory =
        categorySlug ||
        (
          activeTab === 'posts'
            ? selectedCategory || undefined
            : undefined
        );

      const effectiveSearch =
        activeTab === 'posts' ? searchQuery : '';

      // Fetch posts and debates independently
      const [postsResult, debatesResult] = await Promise.allSettled([
        postService.getAllPosts(
          1,
          20,
          effectiveCategory,
          sortBy,
          order,
          effectiveSearch
        ),

        debateService.getAllDebates(1, 20)
      ]);

      if (!isActive) return;

      // Handle posts
      if (postsResult.status === 'fulfilled') {
        setPosts(postsResult.value.data?.posts || []);
      } else {
        console.error('Failed to fetch posts:', postsResult.reason);

        setPosts([]);
        setPostsError(getErrorMessage(postsResult.reason));
      }

      // Handle debates
      if (debatesResult.status === 'fulfilled') {
        setDebates(debatesResult.value.data?.debates || []);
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

  }, [
    categorySlug,
    refreshKey,
    activeTab,
    selectedCategory,
    sortOption,
    searchQuery
  ]);

  const featuredDebate =
    debates.length > 0 ? debates[0] : null;

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className={`sv-page sv-page--${activeTab}`}>

      {/* POSTS / DEBATES TABS */}

      {(activeTab === 'posts' || activeTab === 'debates') && (
        <div className="sv-container">
          <PageTabs activeTab={activeTab} />
        </div>
      )}

      {/* ==========================================
          ALL POSTS PAGE
      ========================================== */}

      {activeTab === 'posts' && (
        <section className="sv-listing-section">
          <div className="sv-container">

            <div className="sv-section-heading">
              <div>
                <span className="sv-eyebrow">
                  Ideas from the community
                </span>

                <h1>All discussions</h1>

                <p>
                  Explore perspectives shared by the SabhaVerse community.
                </p>
              </div>

              {user && (
                <Link
                  to="/create-post"
                  className="sv-button sv-button--dark"
                >
                  <i className="bi bi-plus-lg" />
                  Write a post
                </Link>
              )}
            </div>

            {/* SEARCH AND FILTER TOOLBAR */}

            <div className="sv-discovery-toolbar">
              <form
                className="sv-search-form"
                onSubmit={handleSearchSubmit}
                role="search"
              >
                <i className="bi bi-search" aria-hidden="true" />

                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search discussions, ideas and knowledge..."
                  aria-label="Search posts"
                />

                <button
                  type="submit"
                  className="sv-button sv-button--dark"
                >
                  Search
                </button>
              </form>

              <div className="sv-discovery-filters">

                <div className="sv-filter-field">
                  <label htmlFor="sv-post-category">
                    Category
                  </label>

                  <select
                    id="sv-post-category"
                    value={selectedCategory}
                    onChange={(event) => setSelectedCategory(event.target.value)}
                  >
                    <option value="">All categories</option>
                    {CATEGORIES.map((category) => (
                      <option
                        key={category.name}
                        value={category.name.toLowerCase()}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sv-filter-field">
                  <label htmlFor="sv-post-sort">
                    Sort by
                  </label>

                  <select
                    id="sv-post-sort"
                    value={sortOption}
                    onChange={(event) => setSortOption(event.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="popular">Most upvoted</option>
                    <option value="oldest">Oldest first</option>
                    <option value="title">Title A–Z</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="sv-clear-filters"
                  onClick={clearFilters}
                  disabled={!hasActiveFilters && !searchInput}
                >
                  <i className="bi bi-arrow-counterclockwise" />
                  Clear filters
                </button>
              </div>
            </div>

            {/* LOADING */}

            {postsLoading && (
              <LoadingState message="Loading community discussions..." />
            )}

            {/* ERROR */}

            {!postsLoading && postsError && (
              <ErrorState
                message={postsError}
                onRetry={retryLoading}
              />
            )}

            {/* EMPTY */}

            {!postsLoading && !postsError && posts.length === 0 && (
              <EmptyState
                title={
                  searchQuery || selectedCategory
                    ? 'No matching discussions found'
                    : 'The conversation starts here'
                }
                message={
                  searchQuery || selectedCategory
                    ? 'Try another search term or clear your filters to explore more discussions.'
                    : 'Be the first to share an idea with the SabhaVerse community.'
                }
                action={
                  searchQuery || selectedCategory ? (
                    <button
                      type="button"
                      className="sv-button sv-button--dark"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  ) : user ? (
                    <Link
                      to="/create-post"
                      className="sv-button sv-button--dark"
                    >
                      Create the first post
                    </Link>
                  ) : null
                }
              />
            )}

            {/* POST RESULTS */}

            {!postsLoading && !postsError && posts.length > 0 && (
              <div
                className={`sv-post-grid ${
                  posts.length === 1 ? 'sv-post-grid--single' : ''
                }`}
              >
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
        <section className="sv-listing-section">
          <div className="sv-container">

            <div className="sv-section-heading">
              <div>
                <span className="sv-eyebrow">
                  Many perspectives, one Sabha
                </span>

                <h1>Open debates</h1>

                <p>
                  Engage with questions that invite thoughtful discussion.
                </p>
              </div>

              {user && (
                <Link
                  to="/create-debate"
                  className="sv-button sv-button--dark"
                >
                  <i className="bi bi-plus-lg" />
                  Start a debate
                </Link>
              )}
            </div>

            {debatesLoading && (
              <LoadingState message="Discovering active debates..." />
            )}

            {!debatesLoading && debatesError && (
              <ErrorState
                message={debatesError}
                onRetry={retryLoading}
              />
            )}

            {!debatesLoading && !debatesError && debates.length === 0 && (
              <EmptyState
                title="A question can start a conversation"
                message="No debates have started yet. Introduce a question worth exploring."
                action={
                  user && (
                    <Link
                      to="/create-debate"
                      className="sv-button sv-button--dark"
                    >
                      Start the first debate
                    </Link>
                  )
                }
              />
            )}

            {!debatesLoading && !debatesError && debates.length > 0 && (
              <div
                className={`sv-debate-grid ${
                  debates.length === 1 ? 'sv-debate-grid--single' : ''
                }`}
              >
                {debates.map((debate) => (
                  <DebateCard
                    key={debate.id}
                    debate={debate}
                  />
                ))}
              </div>
            )}

          </div>
        </section>
      )}

      {/* ==========================================
          CATEGORY DIRECTORY
      ========================================== */}

      {activeTab === 'categories' && (
        <section className="sv-listing-section">
          <div className="sv-container">

            <div className="sv-section-heading">
              <div>
                <span className="sv-eyebrow">
                  A broad intellectual heritage
                </span>

                <h1>Explore knowledge</h1>

                <p>
                  Choose a field and discover conversations across Indian Knowledge Systems.
                </p>
              </div>
            </div>

            <CategoryGrid />

          </div>
        </section>
      )}

      {/* ==========================================
          CATEGORY DISCUSSIONS
      ========================================== */}

      {activeTab === 'category' && (
        <section className="sv-listing-section">
          <div className="sv-container">

            <div className="sv-section-heading">
              <div>
                <span className="sv-eyebrow">
                  Explore a field of knowledge
                </span>

                <h1>{formatCategory(categorySlug)}</h1>

                <p>
                  Discussions and perspectives from this knowledge category.
                </p>
              </div>

              <Link
                to="/categories"
                className="sv-button sv-button--outline"
              >
                All categories
              </Link>
            </div>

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
                title="This field is waiting for a conversation"
                message={`There are currently no posts in ${formatCategory(categorySlug)}.`}
                action={
                  user && (
                    <Link
                      to="/create-post"
                      className="sv-button sv-button--dark"
                    >
                      Share your knowledge
                    </Link>
                  )
                }
              />
            )}

            {!postsLoading && !postsError && posts.length > 0 && (
              <div
                className={`sv-post-grid ${
                  posts.length === 1 ? 'sv-post-grid--single' : ''
                }`}
              >
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}

          </div>
        </section>
      )}

      {/* ==========================================
          MAIN HOMEPAGE
      ========================================== */}

      {activeTab === 'home' && (
        <>

          {/* HERO */}

          <section className="sv-hero">
            <div className="sv-container sv-hero__inner">

              <div className="sv-hero__copy">
                <span className="sv-eyebrow sv-eyebrow--light">
                  India's knowledge. Every generation.
                </span>

                <h1>
                  Knowledge lives
                  <br />
                  when <em>we explore it.</em>
                </h1>

                <p>
                  A space to discover Indian Knowledge Systems, exchange
                  perspectives and take part in thoughtful conversations
                  that connect heritage with the present.
                </p>

                <div className="sv-hero__actions">
                  <Link
                    to="/debates"
                    className="sv-button sv-button--light"
                  >
                    Explore debates
                    <i className="bi bi-arrow-up-right" />
                  </Link>

                  {user ? (
                    <Link
                      to="/create-post"
                      className="sv-button sv-button--glass"
                    >
                      Share your knowledge
                    </Link>
                  ) : (
                    <Link
                      to="/signup"
                      className="sv-button sv-button--glass"
                    >
                      Join the Sabha
                    </Link>
                  )}
                </div>

                <div className="sv-hero__note">
                  <span />
                  Discover. Discuss. Contribute.
                </div>
              </div>

              {/* DECORATIVE KNOWLEDGE SEAL */}

              <div className="sv-hero__art" aria-hidden="true">
                <div className="sv-hero__orbit sv-hero__orbit--outer" />
                <div className="sv-hero__orbit sv-hero__orbit--inner" />

                <div className="sv-hero__seal">
                  <span className="sv-hero__seal-small">
                    THE PURSUIT OF
                  </span>

                  <span className="sv-hero__seal-main">
                    विद्या
                  </span>

                  <span className="sv-hero__seal-small">
                    KNOWLEDGE
                  </span>
                </div>

                <span className="sv-hero__art-caption">
                  A living tradition
                </span>
              </div>

            </div>
          </section>

          {/* CATEGORIES */}

          <section className="sv-section sv-section--categories">
            <div className="sv-container">

              <div className="sv-section-heading sv-section-heading--center">
                <span className="sv-eyebrow">
                  Explore the traditions
                </span>

                <h2>Many paths to knowledge.</h2>

                <p>
                  From philosophy to science, discover the fields that
                  continue to shape our understanding of the world.
                </p>
              </div>

              <CategoryGrid />

              <div className="sv-section-bottom-link">
                <Link to="/categories" className="sv-text-link">
                  Explore all knowledge categories
                  <i className="bi bi-arrow-right" />
                </Link>
              </div>

            </div>
          </section>

          {/* LATEST DISCUSSIONS */}

          <section className="sv-section sv-section--discussions">
            <div className="sv-container">

              <div className="sv-section-heading">
                <div>
                  <span className="sv-eyebrow">
                    From the community
                  </span>

                  <h2>Ideas worth discussing.</h2>

                  <p>
                    Explore the latest contributions from SabhaVerse members.
                  </p>
                </div>

                <Link
                  to="/posts"
                  className="sv-button sv-button--outline"
                >
                  View all posts
                  <i className="bi bi-arrow-right" />
                </Link>
              </div>

              {postsLoading && (
                <LoadingState message="Loading the latest discussions..." />
              )}

              {!postsLoading && postsError && (
                <ErrorState
                  message={postsError}
                  onRetry={retryLoading}
                />
              )}

              {!postsLoading && !postsError && posts.length === 0 && (
                <EmptyState
                  title="The Sabha is waiting for its first discussion"
                  message="Share an idea, a piece of knowledge or a perspective and start the conversation."
                  action={
                    user && (
                      <Link
                        to="/create-post"
                        className="sv-button sv-button--dark"
                      >
                        Create the first post
                      </Link>
                    )
                  }
                />
              )}

              {!postsLoading && !postsError && posts.length > 0 && (
                <div
                  className={`sv-post-grid ${
                    posts.length === 1 ? 'sv-post-grid--single' : ''
                  }`}
                >
                  {posts.slice(0, 3).map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              )}

            </div>
          </section>

          {/* FEATURED DEBATE */}

          <section className="sv-section sv-section--debate">
            <div className="sv-container">

              <div className="sv-section-heading">
                <div>
                  <span className="sv-eyebrow">
                    The floor is open
                  </span>

                  <h2>Perspectives in conversation.</h2>

                  <p>
                    Step into a debate and add your voice to the discussion.
                  </p>
                </div>

                <Link to="/debates" className="sv-text-link">
                  Explore all debates
                  <i className="bi bi-arrow-right" />
                </Link>
              </div>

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
                  title="Every meaningful debate begins with a question"
                  message="Start a conversation and invite the community to explore a new perspective."
                  action={
                    user && (
                      <Link
                        to="/create-debate"
                        className="sv-button sv-button--dark"
                      >
                        Start a debate
                      </Link>
                    )
                  }
                />
              )}

              {!debatesLoading && !debatesError && featuredDebate && (
                <article className="sv-featured-debate">

                  <div className="sv-featured-debate__label">
                    <span className="sv-featured-debate__mark">
                      <i className="bi bi-chat-square-quote" />
                    </span>

                    <span>Featured conversation</span>

                    <span className="sv-featured-debate__line" />
                  </div>

                  <div className="sv-featured-debate__content">

                    <div className="sv-featured-debate__main">
                      <span className="sv-featured-debate__category">
                        {formatCategory(featuredDebate.category || 'Debate')}
                      </span>

                      <h3>{featuredDebate.title}</h3>

                      <p>
                        {getExcerpt(featuredDebate.description, 260)}
                      </p>

                      <div className="sv-featured-debate__meta">
                        <span>
                          <i className="bi bi-chat-dots" />

                          {featuredDebate._count?.replies ?? 0}{' '}

                          {(featuredDebate._count?.replies ?? 0) === 1
                            ? 'reply'
                            : 'replies'}
                        </span>

                        <span>
                          Started by {
                            featuredDebate.author?.name || 'Community member'
                          }
                        </span>
                      </div>
                    </div>

                    <div className="sv-featured-debate__action">
                      <span>Have a perspective?</span>

                      <Link
                        to={`/debate/${featuredDebate.id}`}
                        className="sv-button sv-button--dark"
                      >
                        Join the debate
                        <i className="bi bi-arrow-up-right" />
                      </Link>
                    </div>

                  </div>
                </article>
              )}

            </div>
          </section>

        </>
      )}

      {/* COMMUNITY CTA */}

      <section className="sv-community-cta">
        <div className="sv-container sv-community-cta__inner">

          <div>
            <span className="sv-eyebrow sv-eyebrow--light">
              Your perspective belongs here
            </span>

            <h2>Keep the conversation alive.</h2>

            <p>
              Discover ideas, challenge perspectives and contribute to
              a growing community exploring Indian Knowledge Systems.
            </p>
          </div>

          {user ? (
            <Link
              to="/create-post"
              className="sv-button sv-button--light"
            >
              Share your knowledge
              <i className="bi bi-arrow-up-right" />
            </Link>
          ) : (
            <Link
              to="/signup"
              className="sv-button sv-button--light"
            >
              Become a member
              <i className="bi bi-arrow-up-right" />
            </Link>
          )}

        </div>
      </section>

    </div>
  );
};

export default HomePage;
