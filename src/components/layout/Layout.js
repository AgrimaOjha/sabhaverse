import React from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

const Layout = ({ children, user, setUser }) => {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar user={user} setUser={setUser} />
      <main className="flex-grow-1">
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default Layout;