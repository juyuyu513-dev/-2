import React, { useState, useEffect } from 'react';
import { Scene } from './components/Scene';
import { Overlay } from './components/Overlay';
import { ShapeType, CustomParticleData } from './types';

const App: React.FC = () => {
  const [currentShape, setShape] = useState<ShapeType>(ShapeType.Sphere);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [customData, setCustomData] = useState<CustomParticleData | null>(null);
  
  // Particle & Image Settings
  const [particleCount, setParticleCount] = useState<number>(30000);
  const [depthStrength, setDepthStrength] = useState<number>(100); 
  const [threshold, setThreshold] = useState<number>(0); 
  
  // Render Settings
  const [cinematicMode, setCinematicMode] = useState<boolean>(false);
  const [pointSize, setPointSize] = useState<number>(2.0); // Increased default for shader logic
  const [sizeRandomness, setSizeRandomness] = useState<number>(0.5);

  // Animation Triggers (Timestamps)
  const [explodeTrigger, setExplodeTrigger] = useState<number>(0);
  const [gatherTrigger, setGatherTrigger] = useState<number>(0);

  // Auto-rotation logic for shapes
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    
    // Only auto-play through default shapes
    if (isAutoPlaying && currentShape !== ShapeType.CustomImage) {
      const shapes = Object.values(ShapeType).filter(s => s !== ShapeType.CustomImage);
      interval = setInterval(() => {
        setShape((prev) => {
          // If we are on custom image (shouldn't happen due to if check, but safety)
          if (prev === ShapeType.CustomImage) return shapes[0];
          
          const currentIndex = shapes.indexOf(prev);
          const nextIndex = (currentIndex + 1) % shapes.length;
          return shapes[nextIndex];
        });
      }, 8000); // Switch every 8 seconds
    }

    return () => clearInterval(interval);
  }, [isAutoPlaying, currentShape]);

  return (
    <div className="w-full h-screen relative bg-black overflow-hidden selection:bg-cyan-500 selection:text-white">
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0">
        <Scene 
          currentShape={currentShape} 
          isAutoPlaying={isAutoPlaying} 
          customData={customData}
          particleCount={particleCount}
          cinematicMode={cinematicMode}
          pointSize={pointSize}
          sizeRandomness={sizeRandomness}
          explodeTrigger={explodeTrigger}
          gatherTrigger={gatherTrigger}
        />
      </div>

      {/* UI Overlay Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <Overlay 
          currentShape={currentShape} 
          setShape={setShape}
          isAutoPlaying={isAutoPlaying}
          setIsAutoPlaying={setIsAutoPlaying}
          setCustomData={setCustomData}
          particleCount={particleCount}
          setParticleCount={setParticleCount}
          cinematicMode={cinematicMode}
          setCinematicMode={setCinematicMode}
          depthStrength={depthStrength}
          setDepthStrength={setDepthStrength}
          threshold={threshold}
          setThreshold={setThreshold}
          pointSize={pointSize}
          setPointSize={setPointSize}
          sizeRandomness={sizeRandomness}
          setSizeRandomness={setSizeRandomness}
          onExplode={() => setExplodeTrigger(Date.now())}
          onGather={() => setGatherTrigger(Date.now())}
        />
      </div>
    </div>
  );
};

export default App;