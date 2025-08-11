import React, { useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import { motion, useScroll, useTransform } from 'framer-motion';

import frame1 from '../assets/bg/graded_4K_100_gm_85_1440_3-001.jpg';
import frame2 from '../assets/bg/graded_4K_100_gm_85_1440_3-010.jpg';
import frame3 from '../assets/bg/graded_4K_100_gm_85_1440_3-036.jpg';
import frame4 from '../assets/bg/graded_4K_100_gm_85_1440_3-052.jpg';

function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);

  const frames = [frame1, frame2, frame3, frame4];

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start", "end"]
  });

  // Auto-scroll to footer after last frame
  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", progress => {
      if (progress === 1) {
        setTimeout(() => {
          footerRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 500);
      }
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  return (
    <div className="relative w-full overflow-hidden bg-black">
      <div
        ref={containerRef}
        className="relative h-[300vh]"
      >
        {/* Sticky container with fixed position */}
        <div
          className="sticky top-0 left-0 w-full h-screen overflow-hidden relative"
          style={{ perspective: "1800px" }}
        >
          {/* Stack all frames in Z-space */}
          <div className="relative w-full h-full">
            {frames.map((src, i) => {
              // Each frame gets its own scroll interval
              const frameStart = i / frames.length;
              const frameEnd = (i + 1) / frames.length;

              // Z: moves backward for 3D illusion, each image further than previous
              const z = useTransform(
                scrollYProgress,
                [0, 1],
                [i * 0, -600 - i * 400]
              );
              // Scale: slightly zooms out for 3D effect
              const scale = useTransform(
                scrollYProgress,
                [frameStart, frameEnd],
                [1, 0.7]
              );
              // Opacity: fade out as it moves back
              const opacity = useTransform(
                scrollYProgress,
                [frameStart, frameEnd],
                [1, 0.2]
              );
              // Blur: more blur as it moves back
              const blur = useTransform(
                scrollYProgress,
                [frameStart, frameEnd],
                [0, 8]
              );

              return (
                <motion.img
                  key={i}
                  src={src}
                  alt={`Frame ${i + 1}`}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{
                    scale,
                    opacity,
                    filter: `blur(${blur.get()}px)`,
                    transform: `translateZ(${z.get()}px)`,
                    backfaceVisibility: "hidden",
                  }}
                />
              );
            })}
            {/* Vignette for depth */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at center, rgba(0,0,0,0) 60%, rgba(0,0,0,0.5) 100%)`,
                mixBlendMode: "multiply"
              }}
            />
          </div>
        </div>
      </div>

      {/* Content after animation completes */}
      <Layout bgImage={null}>
        <div
          ref={footerRef}
          className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] pt-24"
        >
          <img
            src="https://res.cloudinary.com/dogq9gvo8/image/upload/v1754390919/1000073005-modified_a0ou2c.png"
            alt="Namdapha House Logo"
            className="w-32 h-32 mb-8 rounded-full shadow-xl"
          />
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white text-center mb-6">
            Welcome to <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-300 to-purple-500">Namdapha House</span>
          </h1>
          <p className="text-lg sm:text-xl text-white/80 text-center max-w-2xl mx-auto mb-8">
            A vibrant community where students connect, learn and grow together.
          </p>
        </div>
      </Layout>
    </div>
  );
}

export default LandingPage;
<motion.div animate={{ scale: 2 }} />