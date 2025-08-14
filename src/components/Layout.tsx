import React from 'react';
import Navbar from './Navbar';
import FloatingChatbot from './ui/FloatingChatbot';
import Footer from './ui/Footer'; // <-- Import Footer

const Layout: React.FC<{ style?: React.CSSProperties }> = ({ 
  children, 
  style 
}) => {
  return (
    <div
      className="layout-container"
      style={{
        ...style, // Allow overriding styles
        background: 'transparent', // Remove default background
      }}
    >
      {/* Background with Shadow Effects */}
      {/* <div className="absolute inset-0 -z-10" style={backgroundStyle}>
        {/* Multiple shadow layers for depth }
        <div className="absolute inset-0 bg-black/20 dark:bg-black/40"></div>
        <div className="absolute inset-0 shadow-inner shadow-black/30"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/20"></div>
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-black/15"></div>
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black/10 to-transparent"></div>
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/15 to-transparent"></div>
      </div> */}

      {/* Main Content Container */}
      <div className="relative z-10 w-full min-h-screen flex flex-col">
        {/* Navbar */}
        <Navbar />

        {/* Page Content */}
        <div className="flex-1 px-0 py-0">
          {children}
        </div>

        {/* Floating Chatbot - appears on every page */}
        {/* <FloatingChatbot /> */}
      </div>

      {/* Footer - appears on every page, outside main content */}
      {/* {showFooter && (
        <footer className="w-full bg-gray-900 text-white py-6 text-center">
          <p className="text-sm">© 2025 Namdapha House. All rights reserved.</p>
        </footer>
      )} */}
    </div>
  );
};

export default Layout;