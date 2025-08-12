import React, { useRef } from 'react';
import Layout from '../components/Layout';



function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative w-full overflow-hidden bg-black text-white" ref={containerRef}>
      
        {/* Content after background */}
        <Layout bgImage={null}>
          
        </Layout>
      </div>
    
  );
}

export default LandingPage;