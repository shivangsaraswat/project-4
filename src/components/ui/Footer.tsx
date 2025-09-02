import React from 'react';
import { Link } from 'react-router-dom';
import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaLinkedinIn,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaUsers,
  FaCalendarAlt,
  FaBook,
  FaAward,
  FaArrowRight,
  FaHeart
} from 'react-icons/fa';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  const socialLinks = [
    { name: 'Facebook', icon: FaFacebookF, url: '#', color: 'hover:text-blue-500' },
    { name: 'Instagram', icon: FaInstagram, url: '#', color: 'hover:text-pink-500' },
    { name: 'Twitter', icon: FaTwitter, url: '#', color: 'hover:text-sky-500' },
    { name: 'LinkedIn', icon: FaLinkedinIn, url: '#', color: 'hover:text-blue-600' },
  ];

  const quickLinks = [
    { name: 'About Us', href: '/about', icon: FaUsers },
    { name: 'Events', href: '/events', icon: FaCalendarAlt },
    { name: 'Teams', href: '/teams', icon: FaUsers },
    { name: 'Resources', href: '/resource-hub', icon: FaBook },
    { name: 'Council', href: '/house-council', icon: FaAward },
  ];

  const contactInfo = [
    { icon: FaEnvelope, text: 'namdapha@iitm.ac.in', href: 'mailto:namdapha@iitm.ac.in' },
    { icon: FaMapMarkerAlt, text: 'IIT Madras, Chennai', href: '#' },
    { icon: FaPhone, text: '+91 XXX XXX XXXX', href: 'tel:+91XXXXXXXXXX' },
  ];

  return (
    <footer className="relative bg-gradient-to-br from-purple-50 via-white to-indigo-50 overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-10 left-10 w-32 h-32 bg-purple-200/30 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute top-20 right-20 w-24 h-24 bg-indigo-200/40 rounded-full blur-xl animate-pulse animation-delay-300"></div>
        <div className="absolute bottom-10 left-1/3 w-40 h-40 bg-pink-200/20 rounded-full blur-3xl animate-pulse animation-delay-600"></div>
        <div className="absolute bottom-20 right-10 w-28 h-28 bg-purple-300/25 rounded-full blur-2xl animate-pulse animation-delay-900"></div>
      </div>

      {/* Main Footer Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">

        {/* Top Section */}
        <div className="grid lg:grid-cols-4 md:grid-cols-2 gap-8 mb-10">

          {/* Brand Section */}
          <div className="lg:col-span-2 space-y-4">
            <div className="group">
              <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-800 bg-clip-text text-transparent group-hover:from-purple-700 group-hover:to-indigo-700 transition-all duration-500">
                Namdapha House
              </h1>
              <p className="text-lg font-semibold text-purple-600 mb-3 group-hover:text-purple-700 transition-colors duration-300">
                General Student Body
              </p>
            </div>

            <p className="text-gray-600 leading-relaxed max-w-md">
              Fostering innovation, collaboration, and excellence in the heart of IIT Madras. Join our vibrant community of learners and leaders.
            </p>

            {/* Contact Cards */}
            <div className="space-y-2">
              {contactInfo.map((contact, index) => {
                const Icon = contact.icon;
                return (
                  <a
                    key={index}
                    href={contact.href}
                    className="flex items-center gap-3 p-2 rounded-lg backdrop-blur-sm bg-white/50 border border-purple-100/50 hover:bg-white/70 hover:border-purple-200 transition-all duration-300 hover:scale-105 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 flex items-center justify-center text-white group-hover:scale-110 transition-transform duration-300">
                      <Icon className="text-sm" />
                    </div>
                    <span className="text-gray-700 text-sm font-medium group-hover:text-purple-700 transition-colors duration-300">
                      {contact.text}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-indigo-500 rounded-full"></div>
              Quick Links
            </h3>
            <div className="space-y-2">
              {quickLinks.map((link, index) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={index}
                    to={link.href}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/60 hover:backdrop-blur-sm border border-transparent hover:border-purple-100 transition-all duration-300 group"
                  >
                    <Icon className="text-sm text-purple-500 group-hover:text-purple-600 group-hover:scale-110 transition-all duration-300" />
                    <span className="text-gray-700 text-sm font-medium group-hover:text-purple-700 transition-colors duration-300">
                      {link.name}
                    </span>
                    <FaArrowRight className="text-xs text-purple-400 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300 ml-auto" />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Social & Newsletter */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-indigo-500 rounded-full"></div>
              Connect
            </h3>

            {/* Social Links */}
            <div className="flex flex-wrap gap-2">
              {socialLinks.map((social, index) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.url}
                    className={`p-3 rounded-xl backdrop-blur-sm bg-white/50 border border-purple-100/50 hover:bg-white/70 hover:border-purple-200 transition-all duration-300 text-gray-600 ${social.color} transform hover:scale-110 hover:-translate-y-1 shadow-lg hover:shadow-xl group`}
                    aria-label={social.name}
                  >
                    <Icon className="text-lg group-hover:scale-110 transition-transform duration-300" />
                  </a>
                );
              })}
            </div>

            {/* Newsletter Signup */}
            <div className="p-4 rounded-xl backdrop-blur-sm bg-gradient-to-r from-purple-100/50 to-indigo-100/50 border border-purple-200/50">
              <h4 className="text-base font-bold text-gray-800 mb-2 flex items-center gap-2">
                <FaHeart className="text-sm text-purple-500" />
                Stay Updated
              </h4>
              <p className="text-gray-600 text-xs mb-3">
                Get the latest news and events delivered to your inbox.
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-purple-200 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-200 transition-all duration-300"
                />
                <button className="px-3 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-lg hover:from-purple-600 hover:to-indigo-600 transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-xl">
                  <FaArrowRight className="text-sm" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-purple-200/50 pt-6 mt-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">

            {/* Copyright */}
            <div className="text-center md:text-left">
              <p className="text-gray-600 text-sm font-medium">
                © {currentYear} Namdapha House, IIT Madras. All Rights Reserved.
              </p>
              <p className="text-gray-500 text-xs mt-1">
                Part of the General Student Body (GSB) community at Indian Institute of Technology Madras
              </p>
            </div>

            {/* Additional Links */}
            <div className="flex items-center gap-4 text-xs">
              <Link
                to="/privacy"
                className="text-gray-600 hover:text-purple-600 transition-colors duration-300 hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="text-gray-600 hover:text-purple-600 transition-colors duration-300 hover:underline"
              >
                Terms of Service
              </Link>
              <div className="flex items-center gap-1 text-gray-600">
                Made with <FaHeart className="text-xs text-red-500 animate-pulse" /> by Namdapha Team
              </div>
            </div>
          </div>

          {/* Decorative Wave */}
          <div className="mt-4 relative">
            <svg className="w-full h-3 text-purple-200" viewBox="0 0 1200 24" fill="currentColor">
              <path d="M0,12 C150,24 350,0 600,12 C850,24 1050,0 1200,12 L1200,24 L0,24 Z" />
            </svg>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
