import React from 'react';
import Navbar from './Navbar';
import FloatingChatbot from './ui/FloatingChatbot';
import Footer from './ui/Footer'; // <-- Import Footer

interface LayoutProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const Layout: React.FC<LayoutProps> = ({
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

      {/* Navbar - Fixed positioning with high z-index */}
      <Navbar />

      {/* Page Content */}
      <div className="relative w-full">
        {children}
      </div>

      {/* Floating Chatbot - appears on every page */}
      {/* <FloatingChatbot /> */}
    </div>
  );
};

export default Layout;