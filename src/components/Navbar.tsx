import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import ActiveNavLink from './ActiveNavLink';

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

      // Keep navbar always visible
      setIsVisible(true);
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
        className={`fixed ${isScrolled ? 'top-4' : 'top-0'} left-0 w-full z-[100] transition-all duration-500 ease-in-out ${
          isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        } ${isScrolled ? 'px-4' : ''}`}
        style={{
          willChange: 'transform',
        }}
      >
        <div className={`bg-white/80 backdrop-blur-lg border border-gray-200/30 ${isScrolled ? 'rounded-2xl max-w-7xl mx-auto' : 'rounded-none'} ${isScrolled ? 'px-8' : 'px-20'} w-full flex justify-between items-center h-16 shadow-sm transition-all duration-500 ease-in-out`}>
          {/* Logo */}
          <Link to="/home" className="flex items-center gap-3">
            <img
              src="https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
              alt="Namdapha House"
              className="h-8 w-8 rounded-full"
            />
            <span className="text-xl font-bold text-gray-900">Namdapha<span className="text-blue-600"> House</span></span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-6">
            <ActiveNavLink to="/" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              Home
            </ActiveNavLink>
            <ActiveNavLink to="/about" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              About
            </ActiveNavLink>
            <ActiveNavLink to="/house-council" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              Council
            </ActiveNavLink>
            <ActiveNavLink to="/teams" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              Teams
            </ActiveNavLink>
            <ActiveNavLink to="/events" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              Events
            </ActiveNavLink>
            <ActiveNavLink to="/resource-hub" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              Resource Hub
            </ActiveNavLink>
            <ActiveNavLink to="/imp-links" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              LinkTree
            </ActiveNavLink>
            <ActiveNavLink to="/certificate-verification" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
              Certificates
            </ActiveNavLink>
            <Link to="/whatsapp-verify" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors">
              Join WhatsApp
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600 hover:text-gray-900">
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/20 backdrop-blur-sm z-[999]" onClick={() => setIsOpen(false)}>
          <div className="absolute top-20 left-4 right-4 bg-white rounded-2xl px-6 py-8 shadow-xl border border-gray-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col space-y-4">
              <ActiveNavLink to="/" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                Home
              </ActiveNavLink>
              <ActiveNavLink to="/about" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                About
              </ActiveNavLink>
              <ActiveNavLink to="/house-council" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                Council
              </ActiveNavLink>
              <ActiveNavLink to="/teams" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                Teams
              </ActiveNavLink>
              <ActiveNavLink to="/events" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                Events
              </ActiveNavLink>
              <ActiveNavLink to="/resource-hub" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                Resource Hub
              </ActiveNavLink>
              <ActiveNavLink to="/implinks" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                LinkTree
              </ActiveNavLink>
              <ActiveNavLink to="/certificate-verification" className="text-gray-600 hover:text-gray-900 font-medium py-2" onClick={() => setIsOpen(false)}>
                Certificates
              </ActiveNavLink>
              <Link to="/whatsapp-verify" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors mt-4 text-center" onClick={() => setIsOpen(false)}>
                Join WhatsApp
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Spacer to prevent overlap */}
      <div className="h-20"></div>
    </>
  );
};

export default Navbar;