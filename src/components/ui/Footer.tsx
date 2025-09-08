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
    <footer className="bg-gradient-to-b from-blue-50 to-white border-t border-blue-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          {/* Brand Section */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
                alt="Namdapha House"
                className="h-10 w-10 rounded-full"
              />
              <div>
                <h3 className="text-xl font-bold text-gray-900">Namdapha House</h3>
                <p className="text-sm text-blue-600 font-medium">General Student Body</p>
              </div>
            </div>
            <p className="text-gray-600 mb-6 max-w-md">
              Fostering innovation, collaboration, and excellence in the heart of IIT Madras. Join our vibrant community of learners and leaders.
            </p>
            
            {/* Contact Info */}
            <div className="space-y-2">
              {contactInfo.map((contact, index) => {
                const Icon = contact.icon;
                return (
                  <a
                    key={index}
                    href={contact.href}
                    className="flex items-center gap-3 text-gray-600 hover:text-blue-600 transition-colors text-sm"
                  >
                    <Icon className="text-blue-500" />
                    {contact.text}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Quick Links</h4>
            <div className="space-y-2">
              {quickLinks.map((link, index) => (
                <Link
                  key={index}
                  to={link.href}
                  className="block text-gray-600 hover:text-blue-600 transition-colors text-sm"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Connect */}
          <div>
            <h4 className="text-lg font-semibold text-gray-900 mb-4">Connect</h4>
            
            {/* Social Links */}
            <div className="flex gap-3 mb-6">
              {socialLinks.map((social, index) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.url}
                    className="p-2 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors"
                    aria-label={social.name}
                  >
                    <Icon className="text-lg" />
                  </a>
                );
              })}
            </div>

            {/* Newsletter */}
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <h5 className="font-semibold text-gray-900 mb-2 text-sm">Stay Updated</h5>
              <p className="text-gray-600 text-xs mb-3">
                Get the latest news and events.
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="Enter email"
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-blue-200 focus:border-blue-400 focus:outline-none bg-white"
                />
                <button className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  <FaArrowRight className="text-sm" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-blue-100 pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-center md:text-left">
              <p className="text-gray-600 text-sm">
                © {currentYear} Namdapha House, IIT Madras. All Rights Reserved.
              </p>
              <p className="text-gray-500 text-xs mt-1">
                Part of the General Student Body (GSB) community at IIT Madras
              </p>
            </div>
            
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <Link to="/privacy" className="hover:text-blue-600 transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-blue-600 transition-colors">
                Terms of Service
              </Link>
              <div className="flex items-center gap-1">
                Made with <FaHeart className="text-red-500" /> by Namdapha Team
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
