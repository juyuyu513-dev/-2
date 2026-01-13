import * as THREE from 'three';
import { ShapeType } from '../types';

const RADIUS = 25;

// Helper to distribute points in 3D to give volume to 2D curves
const getZNoise = (i: number) => (Math.random() - 0.5) * 4;

export const generateParticles = (type: ShapeType, count: number): Float32Array => {
  const positions = new Float32Array(count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0;
    const t = (i / count) * Math.PI * 2; // Normalized parameter
    const tExtended = (i / count) * Math.PI * 20; // For spirals/multiple loops
    
    // Normalized index -1 to 1
    const idx = (i / count) * 2 - 1; 

    switch (type) {
      case ShapeType.Sphere: {
        // Uniform sphere distribution (Fibonacci Sphere)
        const phi = Math.acos(1 - 2 * (i + 0.5) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
        x = RADIUS * Math.sin(phi) * Math.cos(theta);
        y = RADIUS * Math.sin(phi) * Math.sin(theta);
        z = RADIUS * Math.cos(phi);
        break;
      }

      case ShapeType.Cardioid: {
        // Polar: r = a(1 - cos(theta))
        // Stacked layers to create a 3D heart-like vortex
        const theta = t * 2 + Math.random() * 0.1;
        const a = RADIUS * 0.5;
        const r = a * (1 - Math.sin(theta));
        
        // Add depth based on 't' to create a tube/vortex
        const depthScale = Math.sin(t * 10); 
        x = r * Math.cos(theta);
        y = r * Math.sin(theta);
        z = (Math.random() - 0.5) * 10 + depthScale * 2; 
        break;
      }

      case ShapeType.Rose: {
        // Polar: r = cos(k * theta)
        // Rose curve (k=4)
        const k = 4;
        const theta = tExtended;
        const r = RADIUS * Math.cos(k * theta);
        x = r * Math.cos(theta);
        y = r * Math.sin(theta);
        z = (i / count - 0.5) * 20; // Spiral z-axis
        break;
      }

      case ShapeType.Butterfly: {
        // Temple H. Fay's Butterfly Curve
        const theta = tExtended;
        const part1 = Math.exp(Math.cos(theta));
        const part2 = 2 * Math.cos(4 * theta);
        const part3 = Math.pow(Math.sin(theta / 12), 5);
        const r = RADIUS * 0.5 * (part1 - part2 + part3);
        
        x = r * Math.sin(theta);
        y = r * Math.cos(theta); // Rotate to stand upright
        z = (Math.random() - 0.5) * 5;
        break;
      }

      case ShapeType.Archimedean: {
        // r = a + b * theta
        const theta = tExtended * 2;
        const r = 0.5 * theta;
        x = r * Math.cos(theta);
        y = r * Math.sin(theta);
        z = (Math.random() - 0.5) * 10 + Math.sin(theta) * 2;
        break;
      }

      case ShapeType.Lemniscate: {
        // Bernoulli Lemniscate: (x^2 + y^2)^2 = 2a^2(x^2 - y^2)
        // Parametric: x = a cos(t) / (1 + sin^2(t)), y = a sin(t)cos(t) / (1 + sin^2(t))
        const scale = RADIUS * 1.5;
        const theta = t * 2; // Complete loop
        const denom = 1 + Math.sin(theta) * Math.sin(theta);
        x = scale * Math.cos(theta) / denom;
        y = scale * Math.sin(theta) * Math.cos(theta) / denom;
        z = x * Math.sin(i * 0.1) * 0.2 + (Math.random() - 0.5) * 2; // Warp it slightly
        break;
      }

      case ShapeType.Catenary: {
        // y = a * cosh(x/a)
        // We will rotate the catenary to form a surface/vortex
        const xVal = (i / count - 0.5) * 4; // -2 to 2
        const a = 1.0;
        const curveY = a * Math.cosh(xVal / a);
        
        const rotation = (i % 100) / 100 * Math.PI * 2; // Rotate around Y axis
        const r = xVal * 10; // spread out radius
        
        // Creating a funnel shape
        const radius = Math.abs(xVal) * RADIUS * 0.5 + 2;
        x = radius * Math.cos(rotation * 20 + t);
        z = radius * Math.sin(rotation * 20 + t);
        y = curveY * 5 - 10;
        break;
      }

      case ShapeType.Koch: {
        // Approximating a Fractal Cloud.
        // True Koch is recursive, for particles we project onto a tetrahedron shape 
        // with noise to simulate the complexity.
        const r = RADIUS * 0.8;
        // Base positions on a sphere but perturbed by fractal-like sine waves
        const theta = Math.acos(2 * Math.random() - 1);
        const phi = 2 * Math.PI * Math.random();
        
        // Add "roughness"
        const bumps = Math.sin(theta * 10) * Math.cos(phi * 10) * 2;
        const rMod = r + bumps;
        
        x = rMod * Math.sin(theta) * Math.cos(phi);
        y = rMod * Math.sin(theta) * Math.sin(phi);
        z = rMod * Math.cos(theta);
        break;
      }
      
      default:
        x = (Math.random() - 0.5) * 50;
        y = (Math.random() - 0.5) * 50;
        z = (Math.random() - 0.5) * 50;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }

  return positions;
};
