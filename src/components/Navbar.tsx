import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  // Effect to handle scroll position and visibility
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Check if page is scrolled more than 20px
      setIsScrolled(currentScrollY > 20);

      // Smooth visibility logic
      if (currentScrollY <= 50) {
        setIsVisible(true);
      } else if (currentScrollY < lastScrollY) {
        // Scrolling up - show navbar
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 100) {
        // Scrolling down and past 100px - hide navbar
        setIsVisible(false);
        if (isOpen) {
          setIsOpen(false); // Close mobile menu if open
        }
      }

      setLastScrollY(currentScrollY);
    };

    // Add scroll event listener
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Cleanup
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [lastScrollY, isOpen]);

  return (
    <>
      {/* Main Navbar */}
      <div
        className={`fixed top-4 left-0 w-full z-[100] transition-transform duration-300 ease-out ${
          isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        }`}
        style={{
          willChange: 'transform',
        }}
      >
        <div
          className={`backdrop-blur-md text-white rounded-3xl px-4 sm:px-8 w-full max-w-6xl mx-auto flex justify-between items-center border border-white/30 relative transition-all duration-300 ${
            isScrolled
              ? 'h-16 bg-black/60 shadow-xl shadow-black/50'
              : 'h-24 bg-black/80'
          }`}
        >
          {/* Desktop Nav - Left */}
          <div className="hidden md:flex space-x-10 font-fantasy text-lg font-bold pl-8">
            <Link to="/about" className="text-white hover:text-purple-400 transition">
              About Us
            </Link>
            <Link to="/house-council" className="text-white hover:text-purple-400 transition">
              House Council
            </Link>
            <Link to="/teams" className="text-white hover:text-purple-400 transition">
              Teams
            </Link>
          </div>

          {/* Center Logo for Large Screens */}
          <div className="hidden md:flex h-full items-center justify-center px-2">
            <Link to="/home">
              <div
                className={`p-1 rounded-full backdrop-blur-md bg-white/20 border border-white/30 shadow-lg flex items-center justify-center transition-all duration-300 ${
                  isScrolled ? 'h-12 w-12' : 'h-20 w-20'
                }`}
              >
                <img
                  src="https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
                  alt="Logo"
                  className={`object-cover rounded-full transition-all duration-300 ${
                    isScrolled ? 'h-10 w-10' : 'h-16 w-16'
                  }`}
                />
              </div>
            </Link>
          </div>

          {/* Desktop Nav - Right */}
          <div className="hidden md:flex space-x-10 font-fantasy text-lg font-bold items-center pr-8">
            <Link to="/resource-hub" className="text-white hover:text-purple-400 transition">
              Resource Hub
            </Link>
            <Link to="/events" className="text-white hover:text-purple-400 transition">
              Events
            </Link>
            <Link
              to="/chat-bot"
              className="bg-purple-600/70 hover:bg-purple-600 px-4 py-1.5 rounded-full text-white transition-colors border border-purple-400/50 shadow-md shadow-purple-500/20 pulse-subtle"
            >
              Join Us
            </Link>
          </div>

          {/* Small Screen Layout */}
          <div className="md:hidden flex items-center justify-between w-full">
            {/* Left Logo */}
            <Link to="/home">
              <div
                className={`p-1 rounded-full backdrop-blur-md bg-white/20 border border-white/30 shadow-lg flex items-center justify-center transition-all duration-300 ${
                  isScrolled ? 'h-10 w-10' : 'h-12 w-12'
                }`}
              >
                <img
                  src="https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
                  alt="Logo"
                  className={`object-cover rounded-full transition-all duration-300 ${
                    isScrolled ? 'h-8 w-8' : 'h-10 w-10'
                  }`}
                />
              </div>
            </Link>

            {/* Center Text */}
            <h1
              className={`font-bold text-white text-center transition-all duration-300 ${
                isScrolled ? 'text-lg' : 'text-xl'
              }`}
            >
              <span className="bg-gradient-to-r from-white to-purple-300 bg-clip-text text-transparent">
                Namdapha House
              </span>
            </h1>

            {/* Hamburger Menu Icon */}
            <button onClick={() => setIsOpen(!isOpen)} className="text-white relative z-50">
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[999]"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="absolute top-20 left-4 right-4 bg-black/90 backdrop-blur-lg rounded-2xl px-6 py-8 flex flex-col items-center space-y-6 shadow-xl shadow-black/50 border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <Link
              to="/home"
              className="text-white hover:text-purple-400 transition-all duration-200 hover:translate-x-1 text-lg font-bold flex items-center"
              onClick={() => setIsOpen(false)}
            >
              Home
            </Link>
            <Link
              to="/about"
              className="text-white hover:text-purple-400 transition-all duration-200 hover:translate-x-1 text-lg font-bold"
              onClick={() => setIsOpen(false)}
            >
              About Us
            </Link>
            <Link
              to="/house-council"
              className="text-white hover:text-purple-400 transition-all duration-200 hover:translate-x-1 text-lg font-bold"
              onClick={() => setIsOpen(false)}
            >
              House Council
            </Link>
            <Link
              to="/teams"
              className="text-white hover:text-purple-400 transition-all duration-200 hover:translate-x-1 text-lg font-bold"
              onClick={() => setIsOpen(false)}
            >
              Teams
            </Link>
            <Link
              to="/resource-hub"
              className="text-white hover:text-purple-400 transition-all duration-200 hover:translate-x-1 text-lg font-bold"
              onClick={() => setIsOpen(false)}
            >
              Resource Hub
            </Link>
            <Link
              to="/events"
              className="text-white hover:text-purple-400 transition-all duration-200 hover:translate-x-1 text-lg font-bold"
              onClick={() => setIsOpen(false)}
            >
              Events
            </Link>
            <Link
              to="/chat-bot"
              className="bg-purple-600/70 hover:bg-purple-600 px-6 py-2 rounded-full text-white transition-colors border border-purple-400/50 shadow-md mt-4 text-lg"
              onClick={() => setIsOpen(false)}
            >
              Join Us
            </Link>
            <button
              className="absolute top-2 right-2 text-white/70 hover:text-white p-2"
              onClick={() => setIsOpen(false)}
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      {/* Spacer to prevent overlap */}
      <div className="h-24 md:h-32"></div> {/* Adjust height as needed */}
    </>
  );
};

export default Navbar;