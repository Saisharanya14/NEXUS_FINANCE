import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

const ArchitecturalGeometry: React.FC<{ isDark: boolean; reducedMotion: boolean }> = ({
  isDark,
  reducedMotion,
}) => {
  const icoRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ptsRef = useRef<THREE.Points>(null);

  const ptsGeo = useMemo(() => {
    const count = 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 * 3.1;
      const r = 4.2 + (i % 9) * 0.65;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = ((i * 37) % 100) / 10 - 5;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.5 - 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.getElapsedTime();
    if (icoRef.current) {
      icoRef.current.rotation.y = t * 0.04;
      icoRef.current.rotation.x = Math.sin(t * 0.08) * 0.12;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = -t * 0.035;
    }
    if (ptsRef.current) {
      ptsRef.current.rotation.y = t * 0.015;
    }
  });

  const lineColor = isDark ? '#38bdf8' : '#3b82f6';
  const nodeColor = isDark ? '#64748b' : '#94a3b8';

  return (
    <group>
      <mesh ref={icoRef} position={[6.2, -1.8, -8]} scale={2.8}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial
          color={lineColor}
          wireframe
          transparent
          opacity={isDark ? 0.055 : 0.06}
        />
      </mesh>
      <mesh ref={ringRef} position={[-5.5, 2.2, -10]} rotation={[1.15, 0.3, 0]}>
        <torusGeometry args={[3.8, 0.012, 8, 96]} />
        <meshBasicMaterial
          color={isDark ? '#4263EB' : '#6366f1'}
          transparent
          opacity={isDark ? 0.09 : 0.07}
        />
      </mesh>
      <points ref={ptsRef} geometry={ptsGeo}>
        <pointsMaterial
          size={0.04}
          color={nodeColor}
          transparent
          opacity={isDark ? 0.25 : 0.22}
          depthWrite={false}
        />
      </points>
    </group>
  );
};

interface AmbientCanvasProps {
  isDark: boolean;
  reducedMotion: boolean;
}

export const AmbientCanvas: React.FC<AmbientCanvasProps> = ({ isDark, reducedMotion }) => {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 opacity-90 no-print"
      aria-hidden="true"
    >
      <WebGLErrorBoundary fallback={null}>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 8], fov: 45 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        >
          <ArchitecturalGeometry isDark={isDark} reducedMotion={reducedMotion} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
