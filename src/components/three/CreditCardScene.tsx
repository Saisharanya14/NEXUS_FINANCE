import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { createCardTextures } from './CardTextures';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

const CARD_W = 3.42;
const CARD_H = 2.156;
const CARD_R = 0.145;
const CARD_D = 0.042;

function buildRoundedCardShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

const MetallicCreditCard: React.FC<{ reducedMotion: boolean }> = ({ reducedMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const textures = useMemo(() => createCardTextures(), []);

  const bodyGeo = useMemo(() => {
    const shape = buildRoundedCardShape(CARD_W, CARD_H, CARD_R);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: CARD_D,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 5,
      curveSegments: 24,
    });
    geo.center();
    return geo;
  }, []);

  const faceGeo = useMemo(() => {
    const shape = buildRoundedCardShape(CARD_W - 0.008, CARD_H - 0.008, CARD_R - 0.004);
    const geo = new THREE.ShapeGeometry(shape, 24);
    // Normalize UVs cleanly 0..1 across card surface
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + (CARD_W - 0.008) / 2) / (CARD_W - 0.008);
      uvs[i * 2 + 1] = (pos.getY(i) + (CARD_H - 0.008) / 2) / (CARD_H - 0.008);
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return geo;
  }, []);

  const chipGeo = useMemo(() => {
    const shape = buildRoundedCardShape(0.46, 0.35, 0.055);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 3,
      curveSegments: 12,
    });
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + 0.23) / 0.46;
      uvs[i * 2 + 1] = (pos.getY(i) + 0.175) / 0.35;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.center();
    return geo;
  }, []);

  const { particleGeo, particlePositions } = useMemo(() => {
    const count = 90;
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cCyan = new THREE.Color('#00D4FF');
    const cSlate = new THREE.Color('#94A3B8');
    const cBlue = new THREE.Color('#4263EB');

    for (let i = 0; i < count; i++) {
      const r = 2.6 + (i % 7) * 0.24 + Math.sin(i * 1.7) * 0.22;
      const theta = (i / count) * Math.PI * 2 * 2.1;
      const y = Math.cos(i * 1.37) * 1.35;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r * 0.72 - 0.3;

      const mix = i % 5 === 0 ? cCyan : i % 3 === 0 ? cBlue : cSlate;
      colors[i * 3] = mix.r;
      colors[i * 3 + 1] = mix.g;
      colors[i * 3 + 2] = mix.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { particleGeo: geo, particlePositions: pos };
  }, []);

  useEffect(() => {
    return () => {
      textures.dispose();
      bodyGeo.dispose();
      faceGeo.dispose();
      chipGeo.dispose();
      particleGeo.dispose();
    };
  }, [textures, bodyGeo, faceGeo, chipGeo, particleGeo]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (groupRef.current) {
      if (reducedMotion) {
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, -0.34, 0.05);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0.14, 0.05);
        groupRef.current.position.y = 0;
      } else {
        const targetY = -0.28 + Math.sin(t * 0.38) * 0.24 + state.pointer.x * 0.22;
        const targetX = 0.12 + Math.cos(t * 0.29) * 0.08 - state.pointer.y * 0.16;
        const targetZ = Math.sin(t * 0.23) * 0.035;
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, dt * 2.8);
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, dt * 2.8);
        groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetZ, dt * 2.5);
        groupRef.current.position.y = Math.sin(t * 0.72) * 0.085;
      }
    }

    if (ringARef.current && !reducedMotion) {
      ringARef.current.rotation.z = t * 0.11;
    }
    if (ringBRef.current && !reducedMotion) {
      ringBRef.current.rotation.z = -t * 0.08;
    }
    if (particlesRef.current && !reducedMotion) {
      particlesRef.current.rotation.y = t * 0.045;
      // Subtle vertical float on existing particle positions without reallocations
      const attr = particlesRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        attr.setY(i, particlePositions[i * 3 + 1] + Math.sin(t * 0.5 + i * 0.6) * 0.04);
      }
      attr.needsUpdate = true;
    }
  });

  const faceZ = CARD_D / 2 + 0.0145;

  return (
    <group>
      {/* Card Assembly */}
      <group ref={groupRef} position={[0, 0.04, 0]}>
        {/* Anodized Chamfered Metallic Core */}
        <mesh geometry={bodyGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color="#2b3a55"
            metalness={0.95}
            roughness={0.22}
          />
        </mesh>

        {/* Subtle Machined Cyan Edge Filament Accent */}
        <mesh position={[0, 0, 0]} scale={[1.002, 1.003, 0.25]} geometry={bodyGeo}>
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.14} />
        </mesh>

        {/* Front Textured Face */}
        <mesh geometry={faceGeo} position={[0, 0, faceZ]}>
          <meshStandardMaterial
            map={textures.frontMap}
            roughnessMap={textures.frontRoughness}
            bumpMap={textures.frontBump}
            bumpScale={0.008}
            metalness={0.72}
            roughness={0.34}
          />
        </mesh>

        {/* Back Textured Face */}
        <mesh geometry={faceGeo} position={[0, 0, -faceZ]} rotation={[0, Math.PI, 0]}>
          <meshStandardMaterial
            map={textures.backMap}
            roughnessMap={textures.backRoughness}
            metalness={0.8}
            roughness={0.44}
          />
        </mesh>

        {/* Raised Brushed Palladium-Gold EMV Chip */}
        <mesh geometry={chipGeo} position={[-1.16, 0.19, faceZ + 0.005]}>
          <meshStandardMaterial
            map={textures.chipMap}
            metalness={0.92}
            roughness={0.26}
          />
        </mesh>

        {/* Precision Orbital Telemetry Ring A */}
        <mesh ref={ringARef} rotation={[1.28, -0.22, 0]} position={[0, 0, -0.15]}>
          <torusGeometry args={[2.32, 0.0045, 12, 160]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.28} />
        </mesh>

        {/* Precision Orbital Telemetry Ring B */}
        <mesh ref={ringBRef} rotation={[1.42, 0.34, 0.1]} position={[0, 0, -0.22]}>
          <torusGeometry args={[2.68, 0.0035, 12, 160]} />
          <meshBasicMaterial color="#4263EB" transparent opacity={0.24} />
        </mesh>
      </group>

      {/* Subtle Orbital Dust / Transaction Nodes */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          size={0.028}
          vertexColors
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Soft Realistic Studio Floor Shadow */}
      <ContactShadows
        position={[0, -1.62, 0]}
        opacity={0.42}
        scale={9}
        blur={2.8}
        far={3.8}
        color="#020617"
      />
    </group>
  );
};

interface CreditCardSceneProps {
  reducedMotion: boolean;
}

export const CreditCardScene: React.FC<CreditCardSceneProps> = ({ reducedMotion }) => {
  const fallback = (
    <div className="flex h-full w-full items-center justify-center">
      <div className="aspect-[1.586/1] w-[320px] rounded-2xl border border-slate-700/60 bg-gradient-to-br from-[#0f172a] via-[#131d32] to-[#080d18] p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="font-display text-sm font-semibold tracking-widest text-slate-100">
            NEXUS
          </span>
          <span className="text-[10px] tracking-[0.2em] text-slate-400">TITANIUM</span>
        </div>
        <div className="mt-8 h-9 w-12 rounded-md border border-amber-200/40 bg-gradient-to-br from-[#d9c8a3] to-[#a9946b]" />
        <p className="mt-7 font-mono text-sm tracking-[0.18em] text-slate-200">
          •••• •••• •••• 4829
        </p>
        <div className="mt-6 flex items-end justify-between text-[10px] text-slate-400">
          <span>INSTITUTIONAL LEDGER</span>
          <span className="font-mono">12/29</span>
        </div>
      </div>
    </div>
  );

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.15, 5.45], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className="h-full w-full"
      >
        <ambientLight intensity={0.48} />
        <directionalLight position={[4, 5, 6]} intensity={1.55} color="#f8fafc" />
        <directionalLight position={[5.5, 2.0, 4.5]} intensity={1.1} color="#dbeafe" />
        <directionalLight position={[-5, 1.5, 3]} intensity={0.8} color="#38bdf8" />
        <directionalLight position={[5, -1.5, -2]} intensity={0.65} color="#818cf8" />

        {/* Procedural Studio Softbox Environment (zero external HDR fetch) */}
        <Environment resolution={256} frames={1} environmentIntensity={1.15}>
          <Lightformer
            form="rect"
            intensity={2.6}
            position={[0, 4.5, 3]}
            rotation={[Math.PI / 2.6, 0, 0]}
            scale={[12, 2.6, 1]}
            color="#f8fafc"
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[4.5, 1.5, 4]}
            rotation={[0, -Math.PI / 4, 0]}
            scale={[6, 6, 1]}
            color="#e0e7ff"
          />
          <Lightformer
            form="rect"
            intensity={1.7}
            position={[-6, 1, 2]}
            rotation={[0, Math.PI / 2.2, 0]}
            scale={[5, 6, 1]}
            color="#38bdf8"
          />
          <Lightformer
            form="rect"
            intensity={1.3}
            position={[6, 0.5, 1]}
            rotation={[0, -Math.PI / 2.2, 0]}
            scale={[5, 6, 1]}
            color="#a5b4fc"
          />
          <Lightformer
            form="ring"
            intensity={1.1}
            position={[0, -2.5, 3]}
            scale={[9, 9, 1]}
            color="#334155"
          />
        </Environment>

        <MetallicCreditCard reducedMotion={reducedMotion} />
      </Canvas>
    </WebGLErrorBoundary>
  );
};
