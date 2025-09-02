import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { motion, AnimatePresence } from 'framer-motion';


interface CouncilMember {
  id: number;
  name: string;
  position: string;
  image: string;
  description: string;
  email: string; // <-- Add this line
}

interface RegionalCoordinator {
  id: number;
  name: string;
  region: string;
  image: string;
  description: string;
  email: string; // <-- Add this line
}

const HouseCouncil = () => {
  const [hoveredMember, setHoveredMember] = useState<number | null>(null);
  const [hoveredCoordinator, setHoveredCoordinator] = useState<number | null>(null);
  const [councilMembers, setCouncilMembers] = useState<CouncilMember[]>([]);
  const [regionalCoordinators, setRegionalCoordinators] = useState<RegionalCoordinator[]>([]);

  useEffect(() => {
    fetch("/api/house-council")
      .then(res => res.json())
      .then(data => setCouncilMembers(data));
  }, []);

  useEffect(() => {
    fetch("/api/regional-coordinators")
      .then(res => res.json())
      .then(data => setRegionalCoordinators(data));
  }, []);

  return (
    <div className="min-h-screen relative bg-black">
      {/* Background Image */}
      <div 
        className="fixed inset-0 z-[1]"
        style={{
          backgroundImage: `url(https://res.cloudinary.com/dogq9gvo8/image/upload/v1754394299/20250728_1415_Indian_Subcontinent_Trees_remix_01k1835p9df9a9pvr4h1dtftz4_xdzp1e.png)`,
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          backgroundRepeat: 'no-repeat',
          opacity: 0.4,
        }}
      />

      {/* Main Content */}
      <div className="relative z-[2]">
        <Layout bgImage={null}>
          <div className="flex-1 max-w-full sm:max-w-2xl md:max-w-4xl lg:max-w-5xl mx-auto px-6 py-12">
            {/* Header Section */}
            <motion.div 
              className="text-center mb-8 sm:mb-10"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-3 sm:mb-4 md:mb-6">
                House Council
              </h1>
              <div className="w-16 sm:w-20 md:w-24 h-1 bg-purple-500 mx-auto mb-2 sm:mb-3 md:mb-4"></div>
              <div className="text-lg sm:text-xl md:text-2xl font-semibold text-purple-300 mb-2 sm:mb-3 md:mb-4">2025-26</div>
              <p className="text-white/70 text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2 sm:px-4">
                Meet the dedicated leaders who guide our house community.
              </p>
            </motion.div>

            {/* Council Members Grid */}
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {councilMembers.map((member, index) => (
                  <motion.div
                    key={member.id}
                    className="individual-council-member"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ 
                      duration: 0.5, 
                      delay: index * 0.1
                    }}
                    whileHover={{
                      y: -16,
                      scale: 1.05,
                      boxShadow: "0 12px 32px -8px rgba(140,80,255,0.25)"
                    }}
                  >
                    <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden transition-all duration-300 max-w-sm mx-auto md:max-w-none">
                      {/* Profile Image */}
                      <div className="p-4 pb-3">
                        <div className="relative w-full h-64 sm:h-60 md:h-56 lg:h-60 mx-auto mb-3">
                          <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl transition-all duration-500">
                            <div className="relative w-full h-full">
                              <div 
                                className="w-full h-full bg-cover bg-center bg-purple-400 rounded-2xl"
                                style={{ backgroundImage: `url(${member.image})` }}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent rounded-2xl"></div>
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* Member Info */}
                      <div className="px-4 pb-5 text-center">
                        <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                          {member.name}
                        </h3>
                        <div className="space-y-1 mb-4">
                          <p className="text-purple-300 text-sm font-medium">{member.position}</p>
                        </div>
                        <p className="text-white/70 text-sm leading-relaxed pt-2 border-t border-white/10">
                          {member.description}
                        </p>
                        <div className="flex justify-center gap-2 mt-4">
                          {/* Email icon button */}
                          <a
                            href={`mailto:${member.email}`}
                            className="p-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors text-xs"
                            title={`Email ${member.name}`}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                          </a>
                          <button className="p-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors text-xs">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
           </div>
            {/* Regional Coordinators Section */}
               <div className="flex-1 max-w-full sm:max-w-2xl md:max-w-4xl lg:max-w-5xl mx-auto px-6 py-12">
            <motion.div
              className="mt-12 sm:mt-16 md:mt-20 -mx-3 sm:-mx-4 md:-mx-6 lg:-mx-8"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              {/* Regional Coordinators Header */}
            
              <div className="text-center mb-8 sm:mb-10 px-3 sm:px-4 md:px-6 lg:px-8">
                <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 sm:mb-4">
                  Regional Coordinators
                </h2>
                <div className="w-16 sm:w-20 md:w-24 h-1 bg-orange-500 mx-auto mb-3 sm:mb-4"></div>
                <p className="text-white/70 text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-2 sm:px-4">
                  Connecting communities across different regions and fostering unity.
                </p>
              </div>

              {/* Regional Coordinators Grid */}
              <div className="w-full px-2 xl:px-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-7 sm:gap-8 md:gap-10 lg:gap-12 xl:gap-8">
                  {regionalCoordinators.map((coordinator, index) => (
                    <motion.div
                      key={coordinator.id}
                      className="individual-coordinator"
                      initial={{ opacity: 0, y: 40 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ 
                        duration: 0.5, 
                        delay: index * 0.04
                      }}
                      onMouseEnter={() => setHoveredCoordinator(coordinator.id)}
                      onMouseLeave={() => setHoveredCoordinator(null)}
                      whileHover={{ y: -8 }}
                    >
                      {/* Regional Coordinator Card */}
                      <div className={`bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden transition-all duration-300 ${hoveredCoordinator === coordinator.id ? 'border-orange-500/30 bg-white/8' : ''}`}>
                        {/* Profile Image */}
                        <div className="p-3 pb-3">
                          <div className="relative h-64 sm:h-60 md:h-56 lg:h-60 xl:h-64 w-full">
                            <div className={`w-full h-full rounded-2xl overflow-hidden shadow-2xl transition-all duration-500 ${hoveredCoordinator === coordinator.id ? 'shadow-3xl' : ''}`}>
                              <div className="relative w-full h-full">
                                <div 
                                  className="w-full h-full bg-cover bg-center bg-orange-400 rounded-2xl"
                                  style={{ 
                                    backgroundImage: `url(${coordinator.image})`,
                                    width: '100%',
                                    minWidth: '0',
                                    maxWidth: 'none',
                                    margin: 0
                                  }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent rounded-2xl"></div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Coordinator Info */}
                        <div className="px-4 pb-5 text-center">
                          <h3 className="text-lg sm:text-xl font-bold text-white mb-2">
                            {coordinator.name}
                          </h3>
                          <div className="space-y-1 mb-4">
                            <p className="text-orange-300 text-sm font-medium">{coordinator.region}</p>
                          </div>
                          {/* Only horizontal line below, no description */}
                          <hr className="border-t border-white/10 my-2" />
                          {/* Icons below the line */}
                          <div className="flex justify-center gap-2 mt-4">
                            <a
                              href={`mailto:${coordinator.email}`}
                              className="p-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors text-xs"
                              title={`Email ${coordinator.name}`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                            </a>
                            <button className="p-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors text-xs">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                        
                    </motion.div>
                    
                  ))}
                </div>
              </div>
            </motion.div>
      </div>
        </Layout>
      </div>
    </div>
  );
};

export default HouseCouncil;
