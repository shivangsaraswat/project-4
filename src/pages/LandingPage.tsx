import React, { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '../components/Layout';
import Footer from '../components/ui/Footer';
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
        <section className="relative min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 overflow-hidden -mt-20">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-[0.03]">
            <svg className="w-full h-full" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="heroGrid" width="8" height="8" patternUnits="userSpaceOnUse">
                  <path d="M 8 0 L 0 0 0 8" fill="none" stroke="currentColor" strokeWidth="0.5"/>
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#heroGrid)" />
            </svg>
          </div>

          {/* Floating Elements */}
          <div className="absolute inset-0">
            <div className="absolute top-32 left-20 w-3 h-3 bg-blue-400 rounded-full animate-pulse opacity-60"></div>
            <div className="absolute top-48 right-32 w-2 h-2 bg-purple-400 rounded-full animate-pulse animation-delay-1000 opacity-40"></div>
            <div className="absolute bottom-40 left-1/4 w-2.5 h-2.5 bg-indigo-400 rounded-full animate-pulse animation-delay-2000 opacity-50"></div>
            <div className="absolute top-1/3 right-20 w-1.5 h-1.5 bg-pink-400 rounded-full animate-pulse animation-delay-3000 opacity-60"></div>
            <div className="absolute bottom-1/3 right-1/4 w-2 h-2 bg-cyan-400 rounded-full animate-pulse animation-delay-4000 opacity-40"></div>
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 pt-40 pb-24">
            {/* Status Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-12"
            >
              <div className="inline-flex items-center px-6 py-3 bg-white/80 backdrop-blur-sm border border-blue-200/50 rounded-full text-blue-700 text-sm font-semibold shadow-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3 animate-pulse"></div>
                🏠 Excellence in Education Since 2020
              </div>
            </motion.div>

            {/* Main Headline */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-center mb-8"
            >
              <h1 className="text-7xl md:text-8xl lg:text-9xl font-black leading-[0.85] tracking-tight text-gray-900 mb-4">
                <span className="block">Namdapha</span>
                <span className="block bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  House
                </span>
              </h1>
            </motion.div>

            {/* Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-center mb-16"
            >
              <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto leading-relaxed font-light">
                Where excellence meets community. Join us in our journey of academic achievement,
                <br className="hidden md:block" />
                cultural celebration, and lifelong friendships at IIT Madras.
              </p>
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-20"
            >
              <Link
                to="/whatsapp-verify"
                className="group bg-blue-600 hover:bg-blue-700 text-white px-10 py-5 rounded-2xl font-bold text-lg transition-all duration-300 hover:scale-105 shadow-xl hover:shadow-2xl flex items-center gap-3"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893A11.821 11.821 0 0020.465 3.63z"/>
                </svg>
                Join WhatsApp Community
                <svg className="w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
              
              <Link
                to="/about"
                className="group bg-white/80 backdrop-blur-sm hover:bg-white text-gray-900 px-10 py-5 rounded-2xl font-bold text-lg transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-xl border border-gray-200/50 flex items-center gap-3"
              >
                Learn More
                <svg className="w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="grid grid-cols-3 gap-12 max-w-3xl mx-auto"
            >
              <div className="text-center">
                <div className="text-5xl font-black text-gray-900 mb-3">500+</div>
                <div className="text-gray-600 font-semibold">Active Members</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-black text-gray-900 mb-3">50+</div>
                <div className="text-gray-600 font-semibold">Events Hosted</div>
              </div>
              <div className="text-center">
                <div className="text-5xl font-black text-gray-900 mb-3">15+</div>
                <div className="text-gray-600 font-semibold">Active Teams</div>
              </div>
            </motion.div>
          </div>

          {/* Scroll Indicator */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
            <div className="flex flex-col items-center text-gray-500">
              <div className="text-xs font-semibold mb-3 uppercase tracking-wider">Scroll</div>
              <div className="w-6 h-10 border-2 border-gray-400 rounded-full flex justify-center">
                <div className="w-1 h-3 bg-gray-500 rounded-full mt-2 animate-pulse"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-32 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            {/* Section Header */}
            <div className="text-center mb-20">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="inline-flex items-center px-4 py-2 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-sm font-semibold mb-8"
              >
                ✨ What Makes Us Special
              </motion.div>
              
              <motion.h2
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-5xl md:text-6xl font-black text-gray-900 mb-6 tracking-tight"
              >
                Excellence Through
                <br />
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Community</span>
              </motion.h2>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed"
              >
                Discover what makes Namdapha House a unique home for academic excellence, 
                cultural diversity, and lifelong friendships.
              </motion.p>
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
              {[
                {
                  icon: '🎓',
                  title: 'Academic Excellence',
                  description: 'Fostering a culture of learning and intellectual growth through collaborative study groups and mentorship programs.',
                  color: 'blue'
                },
                {
                  icon: '🌍',
                  title: 'Cultural Diversity',
                  description: 'Celebrating our multicultural community with festivals, cultural exchanges, and inclusive activities.',
                  color: 'purple'
                },
                {
                  icon: '👑',
                  title: 'Leadership Development',
                  description: 'Nurturing tomorrow\'s leaders through student council, team management, and community service initiatives.',
                  color: 'indigo'
                },
                {
                  icon: '🤝',
                  title: 'Community Support',
                  description: 'Building strong bonds through peer support, wellness programs, and a caring residential environment.',
                  color: 'green'
                },
                {
                  icon: '🎨',
                  title: 'Creative Expression',
                  description: 'Encouraging artistic talents through music, drama, art exhibitions, and creative workshops.',
                  color: 'pink'
                },
                {
                  icon: '🏆',
                  title: 'Sports & Recreation',
                  description: 'Promoting physical wellness through inter-house competitions, fitness programs, and recreational activities.',
                  color: 'orange'
                }
              ].map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="group bg-gray-50 hover:bg-white rounded-2xl p-8 transition-all duration-300 hover:shadow-xl hover:scale-105 border border-gray-100 hover:border-gray-200"
                >
                  <div className="text-4xl mb-6">{feature.icon}</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </motion.div>
              ))}
            </div>

            {/* Stats Section */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="bg-slate-900 rounded-3xl p-12 text-white"
            >
              <div className="text-center mb-12">
                <h3 className="text-3xl font-bold mb-4">Our Impact in Numbers</h3>
                <p className="text-gray-300 text-lg">Building a legacy of excellence and community engagement</p>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                {[
                  { number: '500+', label: 'Active Members', icon: '👥' },
                  { number: '50+', label: 'Annual Events', icon: '🎉' },
                  { number: '15+', label: 'Active Teams', icon: '🏆' },
                  { number: '10+', label: 'Years Legacy', icon: '⭐' }
                ].map((stat, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="text-center"
                  >
                    <div className="text-3xl mb-3">{stat.icon}</div>
                    <div className="text-4xl font-black mb-2">{stat.number}</div>
                    <div className="text-gray-300 font-medium">{stat.label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Our Clubs Section */}
        <section className="py-32 bg-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-6">
            {/* Section Header */}
            <div className="text-center mb-20">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="inline-flex items-center px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-full text-indigo-700 text-sm font-semibold mb-8"
              >
                🏆 Our Community
              </motion.div>
              
              <motion.h2
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-5xl md:text-6xl font-black text-gray-900 mb-6 tracking-tight"
              >
                Active <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Clubs</span>
              </motion.h2>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed"
              >
                Discover diverse opportunities to pursue your passions and connect with like-minded individuals.
              </motion.p>
            </div>

            {/* Clubs Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
              {clubs.map((club, index) => (
                <motion.div
                  key={club.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => setSelectedClub(club)}
                  className="group cursor-pointer bg-gray-50 hover:bg-white rounded-2xl p-8 transition-all duration-300 hover:shadow-xl hover:scale-105 border border-gray-100 hover:border-indigo-200"
                >
                  <div className="text-4xl mb-6">{club.logo}</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors">
                    {club.name}
                  </h3>
                  <p className="text-gray-600 mb-4 leading-relaxed line-clamp-3">
                    {club.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                      {club.members} members
                    </span>
                    <svg className="w-5 h-5 text-indigo-600 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* CTA Section */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="bg-indigo-600 rounded-3xl p-12 text-white text-center"
            >
              <h3 className="text-3xl font-bold mb-4">Ready to Get Involved?</h3>
              <p className="text-xl text-indigo-100 mb-8 max-w-2xl mx-auto">
                Join one of our amazing clubs and become part of something bigger.
              </p>
              <Link
                to="/whatsapp-verify"
                className="inline-flex items-center px-8 py-4 bg-white text-indigo-600 rounded-2xl font-bold text-lg hover:bg-indigo-50 transition-all duration-300 hover:scale-105 shadow-xl"
              >
                Join Our Community
                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </motion.div>

            {/* Club Modal */}
            <AnimatePresence>
              {selectedClub && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                  onClick={() => setSelectedClub(null)}
                >
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-white rounded-3xl p-8 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="text-4xl">{selectedClub.logo}</div>
                        <div>
                          <h3 className="text-2xl font-bold text-gray-900">{selectedClub.name}</h3>
                          <p className="text-indigo-600 font-semibold">{selectedClub.members} active members</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedClub(null)}
                        className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                    
                    <p className="text-gray-700 mb-6 leading-relaxed">{selectedClub.description}</p>
                    
                    <div className="mb-6">
                      <h4 className="font-bold text-gray-900 mb-3">Activities</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedClub.activities.map((activity, i) => (
                          <span key={i} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium">
                            {activity}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="bg-gray-50 p-4 rounded-xl">
                        <h4 className="font-semibold text-gray-900 mb-1">Meeting Time</h4>
                        <p className="text-gray-700">{selectedClub.meetingTime}</p>
                      </div>
                      <div className="bg-gray-50 p-4 rounded-xl">
                        <h4 className="font-semibold text-gray-900 mb-1">Contact</h4>
                        <p className="text-gray-700">{selectedClub.contact}</p>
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
          className="py-32 bg-gradient-to-br from-white via-gray-50/50 to-purple-50/30 relative"
        >
          <div className={`max-w-7xl mx-auto px-6 transition-all duration-1000 ${
            isVisible.leadership ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            {/* Section Header */}
            <div className="text-center mb-20">
              <div className="inline-flex items-center px-4 py-2 rounded-full bg-purple-100 text-purple-700 text-sm font-semibold mb-6">
                <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                Leadership Team
              </div>
              <h2 className="text-5xl md:text-6xl font-black text-gray-900 mb-8 tracking-tight">
                Our <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Leadership</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-4xl mx-auto font-light">
                Meet the dedicated individuals who guide our house towards excellence and innovation.
              </p>
            </div>

            {/* Leadership Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {houseCouncilData.map((member, index) => (
                <div
                  key={member.id}
                  className={`group relative bg-white rounded-3xl shadow-lg overflow-hidden transform hover:scale-[1.02] transition-all duration-500 hover:shadow-2xl border border-gray-100 ${
                    isVisible.leadership ? 'animate-fade-in-up' : 'opacity-0'
                  }`}
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  {/* Image Container */}
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  </div>
                  
                  {/* Content */}
                  <div className="p-8">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{member.name}</h3>
                    <div className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-sm font-semibold mb-4">
                      {member.position}
                    </div>
                    <p className="text-gray-600 leading-relaxed">{member.description}</p>
                  </div>

                  {/* Hover Effect */}
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-pink-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Gallery Section */}
        <section
          id="gallery"
          ref={setSectionRef('gallery')}
          className="py-32 bg-gradient-to-br from-gray-50 via-white to-purple-50/30 relative overflow-hidden"
        >
          <div className={`max-w-7xl mx-auto px-6 transition-all duration-1000 ${
            isVisible.gallery ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}>
            {/* Section Header */}
            <div className="text-center mb-20">
              <div className="inline-flex items-center px-4 py-2 rounded-full bg-purple-100 text-purple-700 text-sm font-semibold mb-6">
                <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                Memories
              </div>
              <h2 className="text-5xl md:text-6xl font-black text-gray-900 mb-8 tracking-tight">
                Event <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Gallery</span>
              </h2>
              <p className="text-xl text-gray-600 max-w-4xl mx-auto font-light">
                Capturing moments of joy, achievement, and community spirit from our memorable events.
              </p>
            </div>

            {/* Enhanced Gallery Grid */}
            {galleryImages.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {galleryImages.map((image, index) => (
                  <div
                    key={index}
                    className={`group relative aspect-square overflow-hidden rounded-3xl shadow-lg transform hover:scale-[1.02] transition-all duration-500 hover:shadow-2xl cursor-pointer border border-gray-100 ${
                      isVisible.gallery ? 'animate-fade-in-up' : 'opacity-0'
                    }`}
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <img
                      src={image.url}
                      alt={image.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    
                    {/* Content Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 text-white transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                      <h4 className="font-semibold text-sm mb-1">{image.title}</h4>
                      <p className="text-xs text-white/80">{image.category}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
                  <div className="text-4xl">📸</div>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Gallery Coming Soon!</h3>
                <p className="text-gray-600 text-lg max-w-md mx-auto">Stay tuned for amazing moments and memories from our upcoming events.</p>
              </div>
            )}
          </div>
        </section>

        {/* Call to Action Section */}
        <section
          id="cta"
          className="py-32 relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 25%, #16213e 50%, #0f0f23 75%, #000000 100%)'
          }}
        >
          {/* Enhanced Background Effects */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 opacity-10">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `
                    radial-gradient(circle at 25% 25%, rgba(139, 92, 246, 0.3) 0%, transparent 50%),
                    radial-gradient(circle at 75% 75%, rgba(6, 182, 212, 0.3) 0%, transparent 50%)
                  `,
                }}
              />
            </div>
            <div className="absolute top-20 left-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse animation-delay-1000"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] bg-pink-500/8 rounded-full blur-3xl animate-pulse animation-delay-2000"></div>
          </div>

          <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
            {/* Premium Badge */}
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/90 text-sm font-medium mb-8">
              <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
              Join Our Growing Community
            </div>

            <h2 className="text-5xl md:text-6xl font-black text-white mb-8 tracking-tight leading-tight">
              Ready to Join
              <span className="block bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Namdapha House?
              </span>
            </h2>
            
            <p className="text-xl text-gray-300 mb-12 max-w-3xl mx-auto leading-relaxed font-light">
              Become part of the Namdapha House family and embark on a journey of growth, friendship, and endless possibilities. Connect with like-minded individuals and create memories that last a lifetime.
            </p>

            {/* Enhanced CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-16">
              <Link
                to="/whatsapp-verify"
                className="group relative px-12 py-6 rounded-2xl text-white text-xl font-bold transition-all duration-300 transform hover:scale-105 shadow-2xl overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #25D366 0%, #1EBE56 100%)',
                  boxShadow: '0 25px 50px rgba(37, 211, 102, 0.3)'
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <span className="relative flex items-center">
                  Join WhatsApp Community
                  <svg className="w-6 h-6 ml-3 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </span>
              </Link>
              
              <Link
                to="/house-council"
                className="group px-12 py-6 rounded-2xl border-2 border-white/30 text-white hover:bg-white hover:text-gray-900 transition-all duration-300 text-xl font-bold backdrop-blur-sm hover:backdrop-blur-md hover:shadow-2xl"
              >
                <span className="flex items-center">
                  Meet House Council
                  <svg className="w-6 h-6 ml-3 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>
            </div>

            {/* Social Proof */}
            <div className="flex items-center justify-center space-x-8 text-white/60">
              <div className="flex items-center space-x-2">
                <div className="flex -space-x-2">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 border-2 border-white/20"></div>
                  ))}
                </div>
                <span className="text-sm font-medium">500+ members</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="flex text-yellow-400">
                  {[1,2,3,4,5].map(i => (
                    <svg key={i} className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <span className="text-sm font-medium">4.9/5 rating</span>
              </div>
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