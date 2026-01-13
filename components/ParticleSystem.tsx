import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { generateParticles } from '../utils/mathCurves';
import { ShapeType, CustomParticleData } from '../types';

interface ParticleSystemProps {
  currentShape: ShapeType;
  isAutoPlaying: boolean;
  customData: CustomParticleData | null;
  particleCount: number;
  pointSize?: number;
  sizeRandomness?: number;
  explodeTrigger: number;
  gatherTrigger: number;
}

// Custom Shader Material 
const ParticleShaderMaterial = {
  vertexShader: `
    uniform float uPixelRatio;
    uniform float uSize;
    uniform float uTime;
    attribute float aScale;
    attribute vec3 color;
    varying vec3 vColor;

    void main() {
      vColor = color;
      
      // Handle negative scale as invisible delay
      float finalScale = max(0.0, aScale); 
      
      // OPTIMIZATION & VISIBILITY FIX:
      // If scale is effectively zero, move the vertex outside clip space.
      if (finalScale < 0.001) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // Outside NDC
          gl_PointSize = 0.0;
          return;
      }

      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      
      // Size attenuation
      gl_PointSize = uSize * finalScale * uPixelRatio * (100.0 / -mvPosition.z);
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    
    void main() {
      vec2 uv = gl_PointCoord * 2.0 - 1.0;
      float rSq = dot(uv, uv);
      if (rSq > 1.0) discard;
      
      float z = sqrt(1.0 - rSq);
      vec3 normal = normalize(vec3(uv, z));
      vec3 lightDir = normalize(vec3(0.5, 0.5, 1.0));
      
      float diffuse = max(dot(normal, lightDir), 0.0);
      vec3 lighting = vColor * (0.2 + 1.5 * diffuse); 
      
      gl_FragColor = vec4(lighting, 1.0);
    }
  `
};

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ 
  currentShape, 
  isAutoPlaying, 
  customData,
  particleCount,
  pointSize = 2.0,
  sizeRandomness = 0.5,
  explodeTrigger,
  gatherTrigger
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const { gl } = useThree();
  const pixelRatio = gl.getPixelRatio();
  
  const isExplodedRef = useRef<boolean>(false);

  // Buffers
  const [currentPositions, targetPositions, currentColors, targetColors, velocities, baseScales, currentScales] = useMemo(() => {
    return [
      new Float32Array(particleCount * 3), 
      new Float32Array(particleCount * 3), 
      new Float32Array(particleCount * 3), 
      new Float32Array(particleCount * 3), 
      new Float32Array(particleCount * 3), 
      new Float32Array(particleCount),     
      new Float32Array(particleCount)      
    ];
  }, [particleCount]);
  
  const defaultColors = useMemo(() => {
    const array = new Float32Array(particleCount * 3);
    const color = new THREE.Color();
    for (let i = 0; i < particleCount; i++) {
      const t = i / particleCount;
      color.setHSL(0.6 + t * 0.4, 0.9, 0.6); 
      array[i * 3] = color.r;
      array[i * 3 + 1] = color.g;
      array[i * 3 + 2] = color.b;
    }
    return array;
  }, [particleCount]);

  // Init Scales
  useEffect(() => {
    for(let i=0; i<particleCount; i++) {
      baseScales[i] = 0.5 + Math.random(); 
      currentScales[i] = baseScales[i];
    }
    if (pointsRef.current) {
        pointsRef.current.geometry.setAttribute('aScale', new THREE.BufferAttribute(currentScales, 1));
    }
  }, [particleCount, baseScales, currentScales]);

  // Init Data
  useEffect(() => {
    const initialPos = generateParticles(ShapeType.Sphere, particleCount);
    currentPositions.set(initialPos);
    velocities.fill(0);
    
    if (currentShape === ShapeType.CustomImage && customData && customData.positions.length === particleCount * 3) {
        targetPositions.set(customData.positions);
        currentColors.set(customData.colors);
        targetColors.set(customData.colors);
    } else {
        targetPositions.set(initialPos);
        currentColors.set(defaultColors);
        targetColors.set(defaultColors);
    }

    if (pointsRef.current) {
        pointsRef.current.geometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
        pointsRef.current.geometry.setAttribute('color', new THREE.BufferAttribute(currentColors, 3));
        pointsRef.current.geometry.setAttribute('aScale', new THREE.BufferAttribute(currentScales, 1));
    }
  }, [particleCount, defaultColors, currentShape, customData]);

  // Shape Updates
  useEffect(() => {
    if (currentShape === ShapeType.CustomImage && customData) {
      if (customData.positions.length === particleCount * 3) {
        targetPositions.set(customData.positions);
        targetColors.set(customData.colors);
      }
    } else {
      const newPositions = generateParticles(currentShape, particleCount);
      targetPositions.set(newPositions);
      targetColors.set(defaultColors);
    }
  }, [currentShape, customData, defaultColors, particleCount]);

  // --- EXPLODE TRIGGER ---
  useEffect(() => {
    if (explodeTrigger === 0) return;
    
    isExplodedRef.current = true; 

    for (let i = 0; i < particleCount; i++) {
      const ix = i * 3;
      const x = currentPositions[ix];
      const y = currentPositions[ix+1];
      const z = currentPositions[ix+2];

      const len = Math.sqrt(x*x + y*y + z*z) || 0.001;
      const speed = 80 + Math.random() * 150; 
      
      velocities[ix] = (x/len) * speed;
      velocities[ix+1] = (y/len) * speed;
      velocities[ix+2] = (z/len) * speed;
    }
  }, [explodeTrigger, particleCount]);

  // --- GATHER TRIGGER ---
  useEffect(() => {
    if (gatherTrigger === 0) return;

    isExplodedRef.current = false; 

    // 1. Reset Positions to "Deep Space" (The Edge)
    // Large radius ensures they start from outside
    const spawnRadius = 180; 
    
    for(let i=0; i<particleCount; i++) {
        // Uniform spherical distribution for the "shell" at the edge
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        
        // Slight thickness to the shell so they aren't a perfect flat wall
        const r = spawnRadius + (Math.random() - 0.5) * 20;
        
        currentPositions[i*3] = r * Math.sin(phi) * Math.cos(theta);
        currentPositions[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
        currentPositions[i*3+2] = r * Math.cos(phi);
        
        // Stop movement initially. They will be pulled in by physics in useFrame.
        velocities[i*3] = 0;
        velocities[i*3+1] = 0;
        velocities[i*3+2] = 0;
    }

    // 2. Reset Scales for "Edge to Center" effect
    // We set them to negative. In useFrame, we ONLY apply physics when scale > 0.
    // This ensures they appear AT THE EDGE first, then travel inward.
    // Range -2.0 to 0.0 gives a staggered appearance over ~1 second.
    for(let i=0; i<particleCount; i++) {
        currentScales[i] = -2.0 * Math.random(); 
    }

    if (pointsRef.current && pointsRef.current.geometry.attributes.position && pointsRef.current.geometry.attributes.aScale) {
        pointsRef.current.geometry.attributes.position.needsUpdate = true;
        pointsRef.current.geometry.attributes.aScale.needsUpdate = true;
    }

  }, [gatherTrigger, particleCount]);

  useEffect(() => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uSize.value = pointSize;
      shaderRef.current.uniforms.uPixelRatio.value = pixelRatio;
    }
  }, [pointSize, pixelRatio]);

  // --- MAIN LOOP ---
  useFrame((state) => {
    if (!pointsRef.current) return;
    
    const geometry = pointsRef.current.geometry;
    if (!geometry || !geometry.attributes.position || !geometry.attributes.color || !geometry.attributes.aScale) return;

    const attrs = geometry.attributes;
    const positions = attrs.position.array as Float32Array;
    const colors = attrs.color.array as Float32Array;
    const scales = attrs.aScale.array as Float32Array;

    const tPos = targetPositions;
    const tCol = targetColors;
    
    const dt = 0.016;
    const t = state.clock.getElapsedTime();
    if (shaderRef.current) shaderRef.current.uniforms.uTime.value = t;

    const isExploded = isExplodedRef.current;

    for (let i = 0; i < particleCount; i++) {
      const ix = i * 3;
      const iy = i * 3 + 1;
      const iz = i * 3 + 2;

      // Color Interpolation
      colors[ix] += (tCol[ix] - colors[ix]) * 0.03;
      colors[iy] += (tCol[iy] - colors[iy]) * 0.03;
      colors[iz] += (tCol[iz] - colors[iz]) * 0.03;

      if (isExploded) {
        // === EXPLODE MODE ===
        positions[ix] += velocities[ix] * dt;
        positions[iy] += velocities[iy] * dt;
        positions[iz] += velocities[iz] * dt;
        
        velocities[ix] *= 0.98;
        velocities[iy] *= 0.98;
        velocities[iz] *= 0.98;

        // Slow fade out
        if (scales[i] > 0) {
            scales[i] -= 0.015; 
            if (scales[i] < 0) scales[i] = 0;
        }
      } else {
        // === GATHER MODE (EDGE TO CENTER) ===
        
        // 1. Scale Up (Appearance)
        // Always increment scale to ensure they eventually appear
        if (scales[i] < baseScales[i]) {
            scales[i] += 0.03; 
            if (scales[i] > baseScales[i]) scales[i] = baseScales[i];
        }

        // 2. Physics - ONLY when visible
        // Key Fix: Only move particles if they are effectively visible (scale > 0.1).
        // This ensures they retain their "Edge" position (Radius ~180) until they pop in.
        // Once visible, the physics pulls them to the Center.
        if (scales[i] > 0.1) {
             const px = positions[ix];
             const py = positions[iy];
             const pz = positions[iz];
             
             const tx = tPos[ix];
             const ty = tPos[iy];
             const tz = tPos[iz];

             const dx = tx - px;
             const dy = ty - py;
             const dz = tz - pz;
             
             const distSq = dx*dx + dy*dy + dz*dz;
             
             // --- IMPLOSION PHYSICS ---
             // Stronger attraction for the "suck in" effect
             const attractStrength = 0.06; 
             
             // Gentle Swirl to maintain "Cosmic Vortex" feel but keep it directional
             const swirlX = pz;
             const swirlZ = -px;
             const swirlStrength = Math.min(distSq * 0.0002, 1.0); 
             
             velocities[ix] += dx * attractStrength + swirlX * 0.01 * swirlStrength;
             velocities[iy] += dy * attractStrength; 
             velocities[iz] += dz * attractStrength + swirlZ * 0.01 * swirlStrength;

             // Damping to prevent overshooting
             velocities[ix] *= 0.90;
             velocities[iy] *= 0.90;
             velocities[iz] *= 0.90;

             positions[ix] += velocities[ix];
             positions[iy] += velocities[iy];
             positions[iz] += velocities[iz];
        }
      }
    }

    // Global Rotate
    if (currentShape !== ShapeType.CustomImage) {
        pointsRef.current.rotation.y = t * 0.05;
    } else {
        pointsRef.current.rotation.y = 0;
    }

    attrs.position.needsUpdate = true;
    attrs.color.needsUpdate = true;
    attrs.aScale.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} key={particleCount}> 
      <bufferGeometry />
      <shaderMaterial
        ref={shaderRef}
        vertexShader={ParticleShaderMaterial.vertexShader}
        fragmentShader={ParticleShaderMaterial.fragmentShader}
        uniforms={{
            uTime: { value: 0 },
            uSize: { value: pointSize },
            uPixelRatio: { value: pixelRatio }
        }}
        blending={THREE.NormalBlending}
        depthWrite={false} 
        transparent={true}
      />
    </points>
  );
};