import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { EffectComposer, Vignette } from '@react-three/postprocessing';
import { ParticleSystem } from './ParticleSystem';
import { ShapeType, CustomParticleData } from '../types';
import * as THREE from 'three';

interface SceneProps {
  currentShape: ShapeType;
  isAutoPlaying: boolean;
  customData: CustomParticleData | null;
  particleCount: number;
  cinematicMode: boolean;
  pointSize: number;
  sizeRandomness: number;
  explodeTrigger: number;
  gatherTrigger: number;
}

// Camera Rig for cinematic movement
const CameraRig: React.FC<{ active: boolean }> = ({ active }) => {
  useFrame((state) => {
    if (active) {
      const t = state.clock.getElapsedTime();
      // Smooth push/pull (Zoom In/Out)
      // Base distance 60, varies between 40 and 100
      const distance = 70 + Math.sin(t * 0.2) * 30; 
      
      // Smoothly interpolate camera position
      state.camera.position.lerp(new THREE.Vector3(0, 0, distance), 0.02);
      state.camera.lookAt(0, 0, 0);
    }
  });
  return null;
};

export const Scene: React.FC<SceneProps> = ({ 
  currentShape, 
  isAutoPlaying, 
  customData,
  particleCount,
  cinematicMode,
  pointSize,
  sizeRandomness,
  explodeTrigger,
  gatherTrigger
}) => {
  return (
    <Canvas
      camera={{ position: [0, 0, 60], fov: 60 }}
      className="w-full h-full block bg-black"
      dpr={[1, 2]}
    >
      <color attach="background" args={['#050505']} />
      
      <CameraRig active={cinematicMode} />

      {/* Environmental Context */}
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      <ambientLight intensity={1.0} /> 
      <pointLight position={[10, 10, 10]} intensity={1} color="#ffffff" />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#ffffff" />

      <ParticleSystem 
        currentShape={currentShape} 
        isAutoPlaying={isAutoPlaying} 
        customData={customData}
        particleCount={particleCount}
        pointSize={pointSize}
        sizeRandomness={sizeRandomness}
        explodeTrigger={explodeTrigger}
        gatherTrigger={gatherTrigger}
      />

      <OrbitControls 
        enablePan={false} 
        enableZoom={!cinematicMode} // Disable manual zoom if cinematic mode is on
        minDistance={10} 
        maxDistance={200}
        autoRotate={isAutoPlaying}
        autoRotateSpeed={0.5}
      />

      <EffectComposer disableNormalPass>
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </Canvas>
  );
};