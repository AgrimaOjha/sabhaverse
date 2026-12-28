
import React, { useState, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route
} from 'react-router-dom';
import SabhaAIPage from './pages/SabhaAIPage';
// Theme
import { ThemeProvider } from './context/ThemeContext';

// Layout
import Layout from './components/layout/Layout';

// Pages
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import SavedPosts from './pages/SavedPosts';
import LikedComments from './pages/LikedComments';

// Authentication
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';

// Posts
import PostDetail from './components/posts/PostDetail';
import CreatePost from './components/posts/CreatePost';

// Debates
import DebateDetail from './components/debates/DebateDetail';
import CreateDebate from './components/debates/CreateDebate';

// API
import { authService } from './services/api';

// Styles
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/index.css';
import './styles/themes.css';

// ==================================================
// APP
// ==================================================

function App() {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ==================================================
  // CHECK AUTHENTICATION
  // ==================================================

  useEffect(() => {
    let active = true;

    const checkAuth = async () => {

      const token = localStorage.getItem('token');

      if (token) {
        try {
          const response = await authService.getCurrentUser();

          if (active) {
            setUser(response.data);
          }

        } catch (error) {
          console.error('Error fetching user:', error);

          localStorage.removeItem('token');
          localStorage.removeItem('user');

          if (active) {
            setUser(null);
          }
        }

      } else {
        try {
          const savedUser = localStorage.getItem('user');

          if (active && savedUser) {
            setUser(JSON.parse(savedUser));
          } else if (active) {
            setUser(null);
          }

        } catch (error) {
          console.warn('Unable to restore saved user:', error);

          localStorage.removeItem('user');

          if (active) {
            setUser(null);
          }
        }
      }

      if (active) {
        setLoading(false);
      }
    };

    checkAuth();

    return () => {
      active = false;
    };

  }, []);

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <ThemeProvider>

      {loading ? (

        <div
          className="sv-app-loading"
          style={{
            minHeight: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}
        >
          <div
            className="spinner-border"
            role="status"
            style={{ color: 'var(--peacock-blue)' }}
          >
            <span className="visually-hidden">
              Loading...
            </span>
          </div>
        </div>

      ) : (

        <Router>

          <Layout user={user}>

            <Routes>

              {/* HOME */}

              <Route
                path="/"
                element={<HomePage user={user} />}
              />

              <Route
                path="/posts"
                element={<HomePage user={user} />}
              />

              <Route
                path="/debates"
                element={<HomePage user={user} />}
              />

              <Route
                path="/category/:category"
                element={<HomePage user={user} />}
              />

              <Route
                path="/categories"
                element={<HomePage user={user} />}
              />

              {/* AUTHENTICATION */}

              <Route
                path="/login"
                element={<Login setUser={setUser} />}
              />

              <Route
                path="/signup"
                element={<Signup setUser={setUser} />}
              />

              {/* PROFILE */}

              <Route
                path="/profile"
                element={<ProfilePage user={user} />}
              />

              <Route
                path="/settings"
                element={
                  <SettingsPage
                    user={user}
                    setUser={setUser}
                  />
                }
              />

              {/* SAVED AND LIKED */}

              <Route
                path="/saved"
                element={<SavedPosts />}
              />

              <Route
                path="/liked"
                element={<LikedComments />}
              />

              {/* POSTS */}

              <Route
                path="/post/:id"
                element={<PostDetail />}
              />

              <Route
                path="/create-post"
                element={<CreatePost user={user} />}
              />

              {/* DEBATES */}

              <Route
                path="/debate/:id"
                element={<DebateDetail />}
              />

              <Route
                path="/create-debate"
                element={<CreateDebate />}
              />
              <Route
  path="/ai"
  element={<SabhaAIPage user={user} />}
/>

              {/* FALLBACK */}

              <Route
                path="*"
                element={<HomePage user={user} />}
              />

            </Routes>

          </Layout>

        </Router>

      )}

    </ThemeProvider>
  );
}

export default App;
