import React, { useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import BG2 from '../assets/Background2.png'; // new page background
import '../index.css'; 
const LandingPage: React.FC = () => {
  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={containerRef}
      className="relative w-full min-h-screen bg-white text-gray-900 overflow-visible bg-center bg-cover bg-no-repeat md:bg-fixed"
      style={{ backgroundImage: `url(${BG2})` }}
    >
      <div className="relative transform origin-top h-[520px] md:h-[820px] lg:h-[850px] xl:h-[950px]">
        <Layout bgImage={null}>
          <main className="relative z-10 max-w-6xl mx-auto px-6 py-6 md:py-16 pt-16 md:pt-28 text-center mt-12 md:mt-0 md:-mt-10">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-tight">
              <span className="text-white block text-3xl sm:text-4xl md:text-6xl lg:text-7xl xl:text-8xl">
                Namdapha
              </span>
              <span className="text-purple-600 block -mt-1">House</span>
            </h1>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Link to="/whatsapp-verify" className="bg-purple-600 text-white px-3 py-2 rounded-full shadow hover:shadow-lg transition text-sm inline-block">
                Join WhatsApp Community →
              </Link>
            </div>
          </main>
        </Layout>
      </div>
     </div>
   );
 }

 export default LandingPage;