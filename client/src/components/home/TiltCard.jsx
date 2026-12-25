import { useRef } from 'react';

export default function TiltCard({ children, className = '', maxTilt = 7 }) {
  const ref = useRef(null);

  const handleMove = (e) => {
    if (
      !ref.current ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.transform = `rotateY(${x * maxTilt}deg) rotateX(${-y * maxTilt}deg) translateZ(6px)`;
  };

  const handleLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'rotateY(0deg) rotateX(0deg) translateZ(0px)';
    }
  };

  return (
    <div className="stage-3d h-full">
      <div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className={`tilt-card-inner preserve-3d transition-transform duration-200 ease-out h-full ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
