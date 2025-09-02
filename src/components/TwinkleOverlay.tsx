import React, { useEffect, useState, useRef } from "react";

type Star = {
  id: string;
  left: string;
  top: string;
  size: number;
  delay: number;
  duration: number;
  color: string;
  blur: number;
  opacity: number;
};

type ShootingStar = {
  id: string;
  startLeft: string;
  startTop: string;
  endLeft: string;
  endTop: string;
  duration: number;
  createdAt: number;
  isDepth?: boolean;
  depthDistance?: number;
};

const rand = (min: number, max: number) => Math.random() * (max - min) + min;
const defaultColors = ["#ffffff", "#ffd6f0", "#d9b3ff", "#b3e6ff"];

const TwinkleOverlay: React.FC<{ count?: number; opacity?: number }> = ({
  count = 60,
  opacity = 0.7,
}) => {
  const [stars, setStars] = useState<Star[]>([]);
  const [shootingStars, setShootingStars] = useState<ShootingStar[]>([]);
  const shootingCounterRef = useRef(0);

  useEffect(() => {
    const s: Star[] = Array.from({ length: count }).map(() => {
      const size = Math.round(rand(2, 10));
      return {
        id: Math.random().toString(36).slice(2, 9),
        left: `${rand(0, 100).toFixed(2)}%`,
        top: `${rand(0, 100).toFixed(2)}%`,
        size,
        delay: Number(rand(0, 6).toFixed(2)),
        duration: Number(rand(1.2, 4).toFixed(2)),
        color: defaultColors[Math.floor(Math.random() * defaultColors.length)],
        blur: Math.round(rand(0, 3)),
        opacity: Number(rand(0.35, 1).toFixed(2)),
      };
    });
    setStars(s);
  }, [count]);

  useEffect(() => {
    const id = "twinkle-overlay-keyframes";
    if (!document.getElementById(id)) {
      const style = document.createElement("style");
      style.id = id;
      style.innerHTML = `
        @keyframes twinkleOverlay {
          0% { transform: scale(0.6); opacity: 0; filter: blur(0px); }
          30% { transform: scale(1.05); opacity: 1; filter: blur(0px); }
          60% { transform: scale(0.85); opacity: 0.6; filter: blur(0.2px); }
          100% { transform: scale(0.6); opacity: 0; filter: blur(0px); }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const makeShootingStar = () => {
      const id = `shoot-${Math.random().toString(36).slice(2, 9)}`;
      // start in top-right region
      const startLeft = `${rand(70, 98).toFixed(2)}%`;
      const startTop = `${rand(0, 12).toFixed(2)}%`;
      // end in bottom-left region
      const endLeft = `${rand(0, 28).toFixed(2)}%`;
      const endTop = `${rand(70, 98).toFixed(2)}%`;
      const duration = Number(rand(0.9, 1.6).toFixed(2)); // seconds

      // determine depth effect every 3rd shooting star
      shootingCounterRef.current += 1;
      const isDepth = shootingCounterRef.current % 3 === 0;
      const depthDistance = isDepth ? Math.round(rand(180, 420)) : 0; // px "into" screen

      // inject per-star keyframes so each star animates from specific coords
      const styleId = `shoot-style-${id}`;
      const keyframesName = `shootAnim-${id}`;
      const style = document.createElement("style");
      style.id = styleId;

      // If depth effect is used, animate translateZ and scale to simulate moving into screen.
      // Ensure parent container supplies perspective (we set it on the wrapper below).
      if (isDepth) {
        style.innerHTML = `
          @keyframes ${keyframesName} {
            from {
              left: ${startLeft};
              top: ${startTop};
              opacity: 1;
              transform: translate3d(0,0,0) rotate(-20deg) scale(1);
            }
            40% {
              opacity: 1;
            }
            to {
              left: ${endLeft};
              top: ${endTop};
              opacity: 0;
              transform: translate3d(0,0,-${depthDistance}px) rotate(-20deg) scale(0.35);
            }
          }
        `;
      } else {
        style.innerHTML = `
          @keyframes ${keyframesName} {
            from { left: ${startLeft}; top: ${startTop}; opacity: 1; transform: translate(0,0) rotate(-20deg) scale(1); }
            40% { opacity: 1; }
            to { left: ${endLeft}; top: ${endTop}; opacity: 0; transform: translate(0,0) rotate(-20deg) scale(0.9); }
          }
        `;
      }

      document.head.appendChild(style);

      const star: ShootingStar = {
        id,
        startLeft,
        startTop,
        endLeft,
        endTop,
        duration,
        createdAt: Date.now(),
        isDepth,
        depthDistance,
      };

      if (!mounted) {
        // cleanup injected style immediately if not mounted
        const el = document.getElementById(styleId);
        if (el) el.remove();
        return;
      }

      setShootingStars((prev) => [...prev, star]);

      // cleanup the star state and style after animation completes
      const removeAfter = (duration + 0.25) * 1000;
      const t = window.setTimeout(() => {
        setShootingStars((prev) => prev.filter((s) => s.id !== id));
        const el = document.getElementById(styleId);
        if (el) el.remove();
      }, removeAfter);

      return t;
    };

    // run first shooting star quickly after mount, then every 8s
    let timeoutHandles: number[] = [];
    timeoutHandles.push(window.setTimeout(makeShootingStar, 1200));
    const interval = window.setInterval(makeShootingStar, 8000);

    return () => {
      mounted = false;
      timeoutHandles.forEach((h) => clearTimeout(h));
      clearInterval(interval);
      // remove any injected shooting styles left behind
      document.querySelectorAll('[id^="shoot-style-"]').forEach((el) => el.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once

  return (
    <div
      aria-hidden
      className="fixed inset-0 -z-40 pointer-events-none"
      style={{
        mixBlendMode: "screen",
        opacity,
        perspective: "900px", // required for translateZ to produce depth
        transformStyle: "preserve-3d",
      }}
    >
      {stars.map((star) => (
        <span
          key={star.id}
          aria-hidden
          style={{
            position: "absolute",
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
            borderRadius: "50%",
            background: `radial-gradient(circle at 30% 30%, ${star.color}, rgba(255,255,255,0.05) 60%)`,
            boxShadow: `0 0 ${Math.max(6, star.size)}px ${star.color}`,
            filter: `blur(${star.blur}px)`,
            opacity: star.opacity,
            transformOrigin: "center",
            zIndex: -40,
            animationName: "twinkleOverlay",
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
            animationTimingFunction: "ease-in-out",
            animationIterationCount: "infinite",
            willChange: "transform, opacity, filter",
          }}
        />
      ))}

      {shootingStars.map((s) => {
        const keyframesName = `shootAnim-${s.id}`;
        return (
          <div
            key={s.id}
            // a thin bright streak with glow; position controlled by injected keyframes
            style={{
              position: "absolute",
              left: s.startLeft,
              top: s.startTop,
              width: "140px",
              height: "3px",
              borderRadius: "2px",
              background:
                "linear-gradient(90deg, rgba(255,255,255,1), rgba(255,255,255,0.45), rgba(255,255,255,0))",
              boxShadow: "0 0 12px 3px rgba(255,255,255,0.95)",
              transformOrigin: "left center",
              zIndex: s.isDepth ? 900 : 1000,
              animationName: keyframesName,
              animationDuration: `${s.duration}s`,
              animationTimingFunction: "cubic-bezier(.2,.8,.2,1)",
              animationFillMode: "forwards",
              // slight static tilt; final transform set in keyframes (scale/translateZ)
              transform: "rotate(-20deg)",
              willChange: "left, top, transform, opacity",
            }}
          />
        );
      })}
    </div>
  );
};

export default TwinkleOverlay;