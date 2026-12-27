import React from 'react';
import { Link } from 'react-router-dom';
import './footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const categories = [
    ['Philosophy', 'philosophy'],
    ['Ayurveda', 'ayurveda'],
    ['Music', 'music'],
    ['History', 'history'],
    ['Yoga', 'yoga'],
    ['Architecture', 'architecture'],
    ['Literature', 'literature'],
    ['Science', 'science']
  ];

  return (
    <footer className="sv-footer">

      <div className="sv-footer__main">

        <div className="sv-footer__grid">

          {/* BRAND */}

          <div className="sv-footer__brand">
            <Link to="/" className="sv-footer__logo">
              Sabha<span>Verse</span>
              <i />
            </Link>

            <span className="sv-footer__tagline">
              A living tradition of knowledge.
            </span>

            <p>
              A space for discovering Indian Knowledge Systems,
              exchanging perspectives and keeping India's rich
              intellectual heritage alive through conversations.
            </p>

            <Link to="/about" className="sv-footer__brand-link">
              Discover SabhaVerse
              <i className="bi bi-arrow-up-right" />
            </Link>
          </div>

          {/* EXPLORE */}

          <div className="sv-footer__column">
            <h3>Explore</h3>

            <ul>
              {categories.map(([name, slug]) => (
                <li key={slug}>
                  <Link to={`/category/${slug}`}>
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* COMMUNITY */}

          <div className="sv-footer__column">
            <h3>Community</h3>

            <ul>
              <li><Link to="/posts">Discussions</Link></li>
              <li><Link to="/debates">Debates</Link></li>
              <li><Link to="/saved">Saved posts</Link></li>
              <li><Link to="/liked">Liked content</Link></li>
              <li><Link to="/scholars">Scholars</Link></li>
              <li><Link to="/guidelines">Guidelines</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
            </ul>
          </div>

          {/* CONNECT */}

          <div className="sv-footer__connect">
            <h3>Stay curious.</h3>

            <p>
              The pursuit of knowledge doesn't end here.
              Explore new ideas, join discussions and contribute
              your perspective.
            </p>

            <Link to="/posts" className="sv-footer__connect-link">
              Explore discussions
              <i className="bi bi-arrow-right" />
            </Link>

            <div className="sv-footer__quote">
              <span>विद्या</span>
              <p>Knowledge is a journey, not a destination.</p>
            </div>
          </div>

        </div>

      </div>

      {/* BOTTOM BAR */}

      <div className="sv-footer__bottom">
        <div className="sv-footer__bottom-inner">

          <span className="sv-footer__copyright">
            © {currentYear} SabhaVerse. All rights reserved.
          </span>

          <div className="sv-footer__legal">
            <Link to="/terms">Terms</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/contact">Contact</Link>
          </div>

          <Link to="/" className="sv-footer__back-top">
            Back to top
            <i className="bi bi-arrow-up" />
          </Link>

        </div>
      </div>

    </footer>
  );
};

export default Footer;