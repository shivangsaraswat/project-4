import React, { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useIsPresent } from 'framer-motion';
import Layout from '../components/Layout';
import Footer from '../components/ui/Footer';
import BG2 from '../assets/Background2.png';
import houseCouncilData from '../data/houseCouncil.json';
import pastEventsData from '../data/pastEvents.json';
import upcomingEventsData from '../data/upcomingEvents.json';
import clubsData from '../data/clubs.json';
import '../index.css';

interface Club {
  id: number;
  name: string;
  description: string;
  logo: string;
  color: string;
  members: number;
  activities: string[];
  meetingTime: string;
  contact: string;
}

type ValueItem = {
  title: string;
  description: string;
  icon: string;
  image: string;
};

const AnimatedValueCard = () => {
  const [active, setActive] = useState(0);

  const values: ValueItem[] = [
    {
      title: "Excellence",
      description: "We strive for excellence in all our endeavors, pushing boundaries and setting high standards for academic and personal growth.",
      icon: "🏆",
      image: "https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
    },
    {
      title: "Inclusivity",
      description: "We celebrate diversity and create an environment where everyone feels welcome, valued, and empowered to contribute.",
      icon: "🤝",
      image: "https://res.cloudinary.com/dogq9gvo8/image/upload/v1754487754/20250728_1547_Group_Beach_Gathering_remix_01k188e475eezvtpq51c33z8c3-2_w85umz.png"
    },
    {
      title: "Innovation",
      description: "We encourage creative thinking and novel approaches to challenges, fostering a culture of continuous learning.",
      icon: "💡",
      image: "https://res.cloudinary.com/dogq9gvo8/image/upload/v1754394299/20250728_1415_Indian_Subcontinent_Trees_remix_01k1835p9df9a9pvr4h1dtftz4_xdzp1e.png"
    },
    {
      title: "Community",
      description: "We build strong bonds through shared experiences, mutual support, and collaborative endeavors that last a lifetime.",
      icon: "🌟",
      image: "https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
    }
  ];

  const handleNext = () => {
    setActive((prev) => (prev + 1) % values.length);
  };

  const handlePrev = () => {
    setActive((prev) => (prev - 1 + values.length) % values.length);
  };

  const isActive = (index: number) => {
    return index === active;
  };

  // Auto-play functionality
  useEffect(() => {
    const interval = setInterval(handleNext, 4000);
    return () => clearInterval(interval);
  }, []);

  const randomRotateY = () => {
    return Math.floor(Math.random() * 21) - 10;
  };

  return (
    // Fixed-height card: prevents expanding when description is 2/3 lines.
    // Keep internal layout so nav controls stay anchored at bottom.
    <div className="bg-black/30 backdrop-blur-xl rounded-3xl overflow-hidden shadow-xl shadow-black/40 border border-white/10 p-6 h-[28rem] md:h-[26rem]">
      <div className="flex flex-col h-full">
        {/* Image Stack Section (fixed) */}
        <div className="relative h-64 w-full flex-shrink-0">
          <AnimatePresence>
            {values.map((value, index) => (
              <motion.div
                key={`${value.title}-${index}`}
                initial={{
                  opacity: 0,
                  scale: 0.9,
                  z: -100,
                  rotate: randomRotateY(),
                }}
                animate={{
                  opacity: isActive(index) ? 1 : 0.7,
                  scale: isActive(index) ? 1 : 0.95,
                  z: isActive(index) ? 0 : -100,
                  rotate: isActive(index) ? 0 : randomRotateY(),
                  zIndex: isActive(index) ? 40 : values.length + 2 - index,
                  y: isActive(index) ? [0, -20, 0] : 0,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.9,
                  z: 100,
                  rotate: randomRotateY(),
                }}
                transition={{
                  duration: 0.4,
                  ease: "easeInOut",
                }}
                className="absolute inset-0 origin-bottom"
              >
                <div className="h-full w-full rounded-2xl bg-gradient-to-br from-purple-900/50 to-blue-900/50 backdrop-blur-sm border border-white/20 overflow-hidden">
                  <div
                    className="h-full w-full bg-cover bg-center opacity-60"
                    style={{
                      backgroundImage: `url(${value.image})`,
                      backgroundBlendMode: 'overlay'
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="text-4xl mb-2">{value.icon}</div>
                    <h4 className="text-white font-bold text-xl">{value.title}</h4>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Content Section */}
        <div className="flex-1 flex flex-col justify-between min-h-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{
                y: 20,
                opacity: 0,
              }}
              animate={{
                y: 0,
                opacity: 1,
              }}
              exit={{
                y: -20,
                opacity: 0,
              }}
              transition={{
                duration: 0.3,
                ease: "easeInOut",
              }}
            >
              <h3 className="font-display text-2xl font-bold text-white mb-2">
                Our Core Values
              </h3>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-2xl">{values[active].icon}</span>
                <h4 className="text-white font-display font-semibold text-xl">
                  {values[active].title}
                </h4>
              </div>
              {/* Description: clamp to 3 lines so card height never grows */}
              <motion.p
                className="text-white/80 text-base leading-relaxed overflow-hidden"
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                }}
              >
                {values[active].description}
              </motion.p>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-6">
            <div className="flex gap-3">
              <button
                onClick={handlePrev}
                className="group/button flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 transition-all duration-200"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-white transition-transform duration-300 group-hover/button:-translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={handleNext}
                className="group/button flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 transition-all duration-200"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-white transition-transform duration-300 group-hover/button:translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Progress Indicators */}
            <div className="flex gap-2">
              {values.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setActive(index)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive(index)
                      ? 'w-8 bg-purple-500'
                      : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Call to Action */}
          <button className="mt-6 px-6 py-3 bg-purple-600/70 text-white rounded-full hover:bg-purple-600 transition-colors shadow-md shadow-purple-600/30 border border-purple-500/50 text-base font-medium backdrop-blur-md">
            Learn More About Us
          </button>
        </div>
      </div>
    </div>
  );
};

const LandingPage: React.FC = () => {
  const [isVisible, setIsVisible] = useState<{ [key: string]: boolean }>({});
  const sectionRefs = useRef<{ [key: string]: HTMLElement | null }>({});
  const [clubs] = useState<Club[]>(clubsData);
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [currentEventSlide, setCurrentEventSlide] = useState(0);
  const scrollYRef = useRef<number | null>(null);

  // Get recent events for display (moved above effects that reference it to avoid TDZ)
  const recentEvents = [...pastEventsData, ...upcomingEventsData]
    .filter(event => event.visible)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 6);

  // Autoplay slider (infinite loop)
  useEffect(() => {
    if (!recentEvents || recentEvents.length <= 3) return;
    const interval = setInterval(() => {
      setCurrentEventSlide((prev) => {
        const maxIndex = Math.max(0, recentEvents.length - 3);
        return prev >= maxIndex ? 0 : prev + 1;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, [recentEvents]);

  // Lock background scrolling while modal is open and restore scroll position on close
  useEffect(() => {
    if (selectedClub) {
      // store current scroll position and freeze body
      scrollYRef.current = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollYRef.current}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.overflow = 'hidden';
    } else {
      // restore scroll and body styles
      if (scrollYRef.current !== null) {
        const y = scrollYRef.current;
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.overflow = '';
        window.scrollTo(0, y);
        scrollYRef.current = null;
      } else {
        document.body.style.overflow = '';
      }
    }

    // cleanup in case component unmounts while modal open
    return () => {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.overflow = '';
    };
  }, [selectedClub]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(prev => ({ ...prev, [entry.target.id]: true }));
          }
        });
      },
      { threshold: 0.1 }
    );

    Object.values(sectionRefs.current).forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  const setSectionRef = (id: string) => (el: HTMLElement | null) => {
    sectionRefs.current[id] = el;
  };

  // Sample gallery images (using event images as placeholders)
  const galleryImages = pastEventsData
    .filter(event => event.imageUrl && event.visible)
    .map(event => ({
      url: event.imageUrl,
      title: event.title,
      category: event.category
    }))
    .slice(0, 8);

  return (
    <div className="relative w-full bg-white text-gray-900">
      <Layout>
        {/* Hero Section */}
        <section
          id="hero"
          ref={setSectionRef('hero')}
          className="relative w-full h-screen bg-center bg-cover bg-no-repeat flex items-center justify-center"
          style={{
            backgroundImage: `url(${BG2})`,
            marginTop: '-130px',
            paddingTop: '100px'
          }}
        >
          <div className="absolute inset-0 bg-black/30"></div>
          <div className={`relative z-10 max-w-6xl mx-auto px-6 text-center transition-all duration-1000 ${
            isVisible.hero ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-extrabold leading-tight mb-6">
              <span className="text-white block animate-fade-in-up">
                Namdapha
              </span>
              <span className="text-purple-400 block -mt-2 animate-fade-in-up animation-delay-300">
                House
              </span>
            </h1>
            <p className="text-white/90 text-base sm:text-lg md:text-xl max-w-2xl mx-auto mb-8 animate-fade-in-up animation-delay-600 px-4">
              Where Excellence Meets Community. Join us in our journey of academic achievement,
              cultural celebration, and lifelong friendships.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up animation-delay-900 px-4">
              <Link
                to="/whatsapp-verify"
                className="px-8 py-4 rounded-full text-white text-lg font-semibold transition-all duration-300 transform hover:scale-105 shadow-md"
                style={{
                  background: 'linear-gradient(90deg, #25D366 0%, #1EBE56 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                Join WhatsApp Community →
              </Link>
              <Link
                to="/about"
                className="w-full sm:w-auto border-2 border-white text-white hover:bg-white hover:text-gray-900 px-6 sm:px-8 py-3 sm:py-4 rounded-full transition-all duration-300 text-base sm:text-lg font-semibold text-center"
              >
                Learn More
              </Link>
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
            <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center">
              <div className="w-1 h-3 bg-white/50 rounded-full mt-2 animate-pulse"></div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section
          id="about"
          ref={setSectionRef('about')}
          className="py-20 bg-gradient-to-br from-gray-50 to-white"
        >
          <div className={`max-w-6xl mx-auto px-6 transition-all duration-1000 ${
            isVisible.about ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                About <span className="text-purple-600">Namdapha House</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                Named after the pristine Namdapha National Park, our house embodies the spirit of
                exploration, conservation, and unity. We are a vibrant community of learners,
                innovators, and leaders committed to excellence in all endeavors.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-12 items-center mb-16">
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">Our Mission</h3>
                <p className="text-gray-600 leading-relaxed">
                  To foster an environment where academic excellence meets personal growth,
                  where diversity is celebrated, and where every member is empowered to
                  reach their full potential while contributing to the greater community.
                </p>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                    <span className="text-gray-700">Academic Excellence & Innovation</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                    <span className="text-gray-700">Cultural Diversity & Inclusion</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                    <span className="text-gray-700">Leadership Development</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                    <span className="text-gray-700">Community Service & Impact</span>
                  </div>
                </div>
              </div>

              {/* Animated Values Card */}
              <div className="max-w-2xl mx-auto">
                <AnimatedValueCard />
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Clubs Section */}
        <section
          id="clubs"
          ref={setSectionRef('clubs')}
          className="py-20 bg-gradient-to-br from-purple-50 to-white relative overflow-hidden"
        >
          {/* Section Header */}
          <div className={`max-w-7xl mx-auto px-6 mb-16 transition-all duration-1000 ${
            isVisible.clubs ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            <div className="text-center">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                Our <span className="text-purple-600">Clubs</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Discover your passion and connect with like-minded individuals through our diverse range of clubs
              </p>
            </div>
          </div>

          {/* Modern Horizontal Club Display */}
          <div className="max-w-6xl mx-auto px-6">
            {/* Club Logo Circles - Horizontal Layout */}
            <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12 mb-16">
              {clubs.slice(0, 4).map((club, index) => (
                <div
                  key={club.id}
                  className={`group relative w-32 h-32 md:w-40 md:h-40 rounded-full shadow-lg border-2 flex items-center justify-center text-5xl md:text-6xl cursor-pointer transition-all duration-500 hover:scale-105 hover:shadow-xl hover:-translate-y-1 animate-fadeInUp backdrop-blur-sm ${
                    selectedClub?.id === club.id
                      ? 'scale-105 shadow-xl -translate-y-1'
                      : 'hover:border-purple-200'
                  }`}
                  style={{
                    backgroundColor: selectedClub?.id === club.id ? 'rgba(147, 51, 234, 0.08)' : 'rgba(255, 255, 255, 0.9)',
                    borderColor: selectedClub?.id === club.id ? '#9333ea' : 'rgba(147, 51, 234, 0.18)',
                    color: selectedClub?.id === club.id ? '#9333ea' : '#6b7280',
                    animationDelay: `${index * 0.2}s`
                  }}
                  onClick={() => setSelectedClub(club)}
                >
                  {/* Soft glow effect */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-200 to-indigo-200 opacity-0 group-hover:opacity-30 transition-opacity duration-500"></div>

                  {/* simplified, smooth logo (no layoutId morph) — keeps a pleasant hover and 3D depth */}
                  <motion.div
                    className="relative z-10 flex items-center justify-center w-full h-full transition-transform duration-300"
                    whileHover={{ y: -4, scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    style={{
                      borderRadius: '9999px',
                      boxShadow: '0 18px 36px rgba(16,24,40,0.36), 0 8px 18px rgba(147,51,234,0.06)',
                      background: 'rgba(255,255,255,0.02)',
                      willChange: 'transform, box-shadow'
                    }}
                  >
                    <div
                      className="flex items-center justify-center w-3/4 h-3/4"
                      style={{
                        filter: 'drop-shadow(0 22px 40px rgba(2,6,23,0.45))',
                        transformStyle: 'preserve-3d'
                      }}
                    >
                      {club.logo}
                    </div>
                  </motion.div>

                  {/* Subtle pulse */}
                  <div className="absolute inset-0 rounded-full bg-purple-100 opacity-0 animate-pulse group-hover:opacity-20"></div>
                </div>
              ))}
            </div>

            {/* Popup modal (appears when a club is selected)
                - no heavy blur on page (only subtle dim)
                - motion layoutId used so the logo morphs into the modal panel */}
            <AnimatePresence>
              {selectedClub && (
                <motion.div
                  key={selectedClub.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: "easeInOut" }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4"
                >
                  {/* subtle dim backdrop only */}
                  <div
                    className="absolute inset-0 bg-black/10"
                    onClick={() => setSelectedClub(null)}
                    aria-hidden
                  />

                  {/* modal panel - simple smooth scale + lift animation */}
                  <motion.div
                    initial={{ y: 10, scale: 0.995, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    exit={{ y: 8, scale: 0.995, opacity: 0 }}
                    transition={{ duration: 0.28, ease: "easeInOut" }}
                    className="relative z-10 max-w-3xl w-full rounded-2xl overflow-hidden"
                    style={{
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(147,51,234,0.03))',
                      border: '1px solid rgba(255,255,255,0.08)',
                      boxShadow: '0 30px 60px rgba(2,6,23,0.45)',
                      backdropFilter: 'blur(6px)'
                    }}
                  >
                    {/* soft purple-white edge and subtle vignette */}
                    <div
                      aria-hidden
                      className="absolute inset-0 pointer-events-none rounded-2xl"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.02), rgba(147,51,234,0.04))',
                        mixBlendMode: 'soft-light'
                      }}
                    />

                    {/* close button */}
                    <button
                      onClick={() => setSelectedClub(null)}
                      aria-label="Close"
                      className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/8 text-white/90 flex items-center justify-center hover:bg-white/12 transition"
                    >
                      ×
                    </button>

                    <div className="relative p-6 text-gray-900">
                      <div className="flex items-center gap-6 mb-4">
                        <div
                          className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl"
                          style={{
                            background: 'linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.85))',
                            border: '1px solid rgba(255,255,255,0.6)',
                            boxShadow: '0 26px 50px rgba(2,6,23,0.35), 0 8px 20px rgba(147,51,234,0.08)',
                            transform: 'translateZ(12px)'
                          }}
                        >
                          {selectedClub.logo}
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold mb-1">{selectedClub.name}</h3>
                          <p className="text-purple-600 font-medium">{selectedClub.members} active members</p>
                        </div>
                      </div>

                      <p className="text-gray-700 mb-4 leading-relaxed">
                        {selectedClub.description}
                      </p>

                      <div className="flex flex-wrap gap-3 mb-4">
                        {selectedClub.activities.map((activity, i) => (
                          <span
                            key={i}
                            className="px-3 py-1 rounded-full text-sm font-semibold bg-white/10 text-purple-700 border border-white/10"
                          >
                            {activity}
                          </span>
                        ))}
                      </div>

                      <div className="grid md:grid-cols-2 gap-3">
                        <div className="bg-white/6 p-3 rounded-lg">
                          <h4 className="text-sm text-gray-700 mb-1">Meeting Time</h4>
                          <p className="text-gray-800 font-medium">{selectedClub.meetingTime}</p>
                        </div>
                        <div className="bg-white/6 p-3 rounded-lg">
                          <h4 className="text-sm text-gray-700 mb-1">Contact</h4>
                          <p className="text-gray-800 font-medium">{selectedClub.contact}</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Revolutionary Events Slider Section */}
        <section
          id="events"
          ref={setSectionRef('events')}
          className="py-24 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 25%, #16213e 50%, #0f0f23 75%, #000000 100%)'
          }}
        >
          {/* Advanced Background Effects */}
          <div className="absolute inset-0">
            {/* Animated Grid Pattern */}
            <div className="absolute inset-0 opacity-5">
              <div className="absolute inset-0" style={{
                backgroundImage: `
                  linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
                `,
                backgroundSize: '50px 50px'
              }}></div>
            </div>

            {/* Floating Orbs */}
            <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse animation-delay-1000"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse animation-delay-2000"></div>
          </div>

          <div className={`relative z-10 transition-all duration-1000 ${
            isVisible.events ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            {/* Section Header */}
            <div className="text-center mb-20 px-6">
              <div className="inline-block relative">
                <h2 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-200 to-blue-200 mb-6 tracking-tight">
                  Recent <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">Events</span>
                </h2>
                <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"></div>
              </div>
              <p className="text-xl text-gray-300 max-w-4xl mx-auto mt-8 leading-relaxed font-light">
                Experience the extraordinary moments that shape our vibrant community through cutting-edge events and celebrations
              </p>
            </div>

            {/* Industrial Slider Container */}
            <div className="relative max-w-7xl mx-auto px-6">
              {/* Navigation Buttons */}
              <button
                onClick={() => setCurrentEventSlide(Math.max(0, currentEventSlide - 1))}
                disabled={currentEventSlide === 0}
                className="absolute left-0 top-1/2 transform -translate-y-1/2 z-30 w-16 h-16 bg-black/80 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center text-white hover:bg-purple-600/80 hover:border-purple-400/50 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed group shadow-2xl"
                style={{
                  boxShadow: '0 0 30px rgba(147, 51, 234, 0.3)'
                }}
              >
                <svg className="w-6 h-6 group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              <button
                onClick={() => setCurrentEventSlide(Math.min(recentEvents.length - 3, currentEventSlide + 1))}
                disabled={currentEventSlide >= recentEvents.length - 3}
                className="absolute right-0 top-1/2 transform -translate-y-1/2 z-30 w-16 h-16 bg-black/80 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center text-white hover:bg-purple-600/80 hover:border-purple-400/50 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed group shadow-2xl"
                style={{
                  boxShadow: '0 0 30px rgba(147, 51, 234, 0.3)'
                }}
              >
                <svg className="w-6 h-6 group-hover:scale-110 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              {/* Slider Track */}
              <div className="overflow-hidden mx-12">
                <div
                  className="flex transition-transform duration-700 ease-out"
                  style={{
                    transform: `translateX(-${currentEventSlide * (100 / 3)}%)`
                  }}
                >
                  {recentEvents.map((event, index) => (
                    <div key={event.id} className="w-1/3 flex-shrink-0 px-6">
                      {/* Larger image-first Event Card — image fully visible (object-contain) + title strip */}
                      <div className="group relative rounded-3xl overflow-hidden transition-all duration-400 shadow-2xl" style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.02), rgba(0,0,0,0.03))', border: '1px solid rgba(255,255,255,0.06)' }}>
                        {/* Poster area with internal border so border stays inside poster */}
                        <div className="relative mx-4 mt-4 rounded-xl overflow-hidden border border-white/10" style={{ background: '#0b0b0b' }}>
                          <div className="relative h-[28rem] md:h-[34rem] flex items-center justify-center bg-black/5">
                            {event.imageUrl ? (
                              <img
                                src={event.imageUrl}
                                alt={event.title}
                                className="max-w-full max-h-full object-contain transition-transform duration-500 group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-600/20 to-pink-600/20">
                                <div className="text-7xl">🎉</div>
                              </div>
                            )}

                            {/* Category & Date overlays */}
                            <div className="absolute top-4 left-4">
                              <span className="bg-white/8 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-sm border border-white/10">
                                {event.category}
                              </span>
                            </div>
                            <div className="absolute top-4 right-4">
                              <div className="bg-white/8 text-white text-xs font-semibold px-3 py-1 rounded-full border border-white/10">
                                {new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Title strip inside card (below poster) */}
                        <div className="px-6 py-4 border-t border-white/6 bg-gradient-to-t from-transparent to-white/2">
                          <h3 className="text-lg md:text-xl font-semibold text-white truncate">{event.title}</h3>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Slider Indicators */}
              <div className="flex justify-center mt-12 space-x-3">
                {Array.from({ length: Math.max(1, recentEvents.length - 2) }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentEventSlide(index)}
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${
                      currentEventSlide === index
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 scale-125 shadow-lg shadow-purple-500/50'
                        : 'bg-white/30 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Premium Call to Action */}
            <div className="text-center mt-20">
              <Link
                to="/events"
                className="inline-flex items-center justify-center bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-12 py-5 rounded-full shadow-2xl transition-all duration-300 text-xl font-bold transform hover:scale-105 border border-white/10"
                style={{ boxShadow: '0 20px 50px rgba(99,102,241,0.22)' }}
              >
                <span>Discover All Events</span>
                <svg className="w-6 h-6 ml-3 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </div>
        </section>

        {/* Leadership Section */}
        <section
          id="leadership"
          ref={setSectionRef('leadership')}
          className="py-20 bg-white"
        >
          <div className={`max-w-6xl mx-auto px-6 transition-all duration-1000 ${
            isVisible.leadership ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                Our <span className="text-purple-600">Leadership</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Meet the dedicated individuals who guide our house towards excellence and innovation.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {houseCouncilData.map((member, index) => (
                <div
                  key={member.id}
                  className={`bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-lg overflow-hidden transform hover:scale-105 transition-all duration-300 hover:shadow-xl ${
                    isVisible.leadership ? 'animate-fade-in-up' : 'opacity-0'
                  }`}
                  style={{ animationDelay: `${index * 200}ms` }}
                >
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{member.name}</h3>
                    <p className="text-purple-600 font-semibold mb-3">{member.position}</p>
                    <p className="text-gray-600 text-sm leading-relaxed">{member.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Gallery Section */}
        <section
          id="gallery"
          ref={setSectionRef('gallery')}
          className="py-20 bg-white"
        >
          <div className={`max-w-6xl mx-auto px-6 transition-all duration-1000 ${
            isVisible.gallery ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                Event <span className="text-purple-600">Gallery</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                Capturing moments of joy, achievement, and community spirit from our memorable events.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {galleryImages.map((image, index) => (
                <div
                  key={index}
                  className={`aspect-square overflow-hidden rounded-2xl shadow-lg transform hover:scale-105 transition-all duration-300 hover:shadow-xl cursor-pointer ${
                    isVisible.gallery ? 'animate-fade-in-up' : 'opacity-0'
                  }`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <img
                    src={image.url}
                    alt={image.title}
                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                  />
                </div>
              ))}
            </div>

            {galleryImages.length === 0 && (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📸</div>
                <p className="text-gray-500 text-lg">Gallery coming soon! Stay tuned for amazing moments.</p>
              </div>
            )}
          </div>
        </section>

        {/* Call to Action Section - same style as Recent Events */}
        <section
          id="cta"
          className="py-24 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 25%, #16213e 50%, #0f0f23 75%, #000000 100%)'
          }}
        >
          {/* Advanced background accents (grid + orbs) */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 opacity-6">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `
                    linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
                  `,
                  backgroundSize: '50px 50px'
                }}
              />
            </div>
            <div className="absolute top-16 left-12 w-80 h-80 bg-purple-500/8 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-16 right-12 w-80 h-80 bg-blue-500/8 rounded-full blur-3xl animate-pulse animation-delay-1000"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500/6 rounded-full blur-3xl animate-pulse animation-delay-2000"></div>
          </div>

          <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              Join Namdapha WhatsApp Community
            </h2>
            <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto">
              Become part of the Namdapha House family and embark on a journey of growth, friendship, and endless possibilities.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/whatsapp-verify"
                className="px-8 py-4 rounded-full text-white text-lg font-semibold transition-all duration-300 transform hover:scale-105 shadow-md"
                style={{
                  background: 'linear-gradient(90deg, #25D366 0%, #1EBE56 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                Join WhatsApp Community
              </Link>
              <Link
                to="/house-council"
                className="border-2 border-white/20 text-white hover:bg-white hover:text-purple-700 px-8 py-4 rounded-full transition-all duration-300 text-lg font-semibold"
              >
                Meet House Council
              </Link>
            </div>
          </div>
        </section>
      </Layout>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default LandingPage;