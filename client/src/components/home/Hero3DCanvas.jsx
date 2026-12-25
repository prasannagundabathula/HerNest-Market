import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lightweight, mobile-friendly Three.js ambient 3D depth backdrop
 * using HerNest Market Design System colors (Deep Plum, Dusty Rose, Warm Peach).
 */
export default function Hero3DCanvas() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let renderer;
    let scene;
    let camera;
    let animationId;
    let pointerX = 0;
    let pointerY = 0;

    try {
      scene = new THREE.Scene();
      const width = container.clientWidth || 800;
      const height = container.clientHeight || 500;
      camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.z = 8;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      container.appendChild(renderer.domElement);

      const palette = [0x783b59, 0xdfa9b8, 0xf4c7ae];
      const group = new THREE.Group();
      scene.add(group);

      // Soft ambient geometric orbs & rings
      const orbGeo = new THREE.SphereGeometry(0.18, 16, 16);
      const orbs = [];
      for (let i = 0; i < 16; i += 1) {
        const mat = new THREE.MeshBasicMaterial({
          color: palette[i % palette.length],
          transparent: true,
          opacity: i % 3 === 0 ? 0.14 : 0.24,
        });
        const mesh = new THREE.Mesh(orbGeo, mat);
        const scale = 0.6 + Math.random() * 1.6;
        mesh.scale.setScalar(scale);
        mesh.position.set(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 7,
          (Math.random() - 0.5) * 5
        );
        group.add(mesh);
        orbs.push({
          mesh,
          baseY: mesh.position.y,
          speed: 0.4 + Math.random() * 0.6,
          offset: Math.random() * Math.PI * 2,
        });
      }

      const ringGeo = new THREE.TorusGeometry(2.6, 0.025, 12, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xdfa9b8,
        transparent: true,
        opacity: 0.22,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(2.5, 0.2, -1.5);
      ring.rotation.x = 0.65;
      ring.rotation.y = -0.35;
      group.add(ring);

      const handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 500;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const handlePointerMove = (e) => {
        pointerX = (e.clientX / window.innerWidth - 0.5) * 0.6;
        pointerY = (e.clientY / window.innerHeight - 0.5) * 0.4;
      };

      window.addEventListener('resize', handleResize);
      window.addEventListener('pointermove', handlePointerMove, { passive: true });

      const clock = new THREE.Clock();
      const animate = () => {
        animationId = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        for (const o of orbs) {
          o.mesh.position.y = o.baseY + Math.sin(t * o.speed + o.offset) * 0.28;
        }
        ring.rotation.z = t * 0.08;
        group.rotation.y += (pointerX - group.rotation.y) * 0.04;
        group.rotation.x += (pointerY - group.rotation.x) * 0.04;
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(animationId);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pointermove', handlePointerMove);
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      // Safe fallback if WebGL is disabled
      return undefined;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden"
    />
  );
}
