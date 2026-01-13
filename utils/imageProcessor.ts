import * as THREE from 'three';

export const processImageToParticles = (
  img: HTMLImageElement,
  count: number,
  depthStrength: number = 40,
  threshold: number = 0
): { positions: Float32Array; colors: Float32Array } => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Canvas not supported');
  }

  const aspect = img.width / img.height;
  
  // Calculate grid dimensions to approximate particle count
  // width * height ~= count
  // width = height * aspect
  // height^2 * aspect = count => height = sqrt(count / aspect)
  const gridH = Math.floor(Math.sqrt(count / aspect));
  const gridW = Math.floor(gridH * aspect);

  canvas.width = gridW;
  canvas.height = gridH;
  // Draw image resized to grid dimensions for orderly sampling
  ctx.drawImage(img, 0, 0, gridW, gridH);

  const imgData = ctx.getImageData(0, 0, gridW, gridH);
  const data = imgData.data;

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  
  const scale = 50; 
  // Center offsets
  const xOffset = gridW / 2;
  const yOffset = gridH / 2;

  let particlesAdded = 0;

  // Iterate through the grid
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      if (particlesAdded >= count) break;

      const index = (y * gridW + x) * 4;
      const r = data[index] / 255;
      const g = data[index + 1] / 255;
      const b = data[index + 2] / 255;
      const a = data[index + 3] / 255;
      
      const brightness = r * 0.299 + g * 0.587 + b * 0.114;

      // Filter Logic: If transparent or below threshold
      if (brightness < threshold || a < 0.1) {
         continue;
      }

      // Assign position based on grid coordinates
      positions[particlesAdded * 3] = (x - xOffset) / gridW * scale;
      // Invert Y for 3D space
      positions[particlesAdded * 3 + 1] = -(y - yOffset) / gridH * (scale / aspect); 
      
      // Z Depth: Map brightness to Z, remove random noise for ordered look
      positions[particlesAdded * 3 + 2] = (brightness - 0.5) * depthStrength;

      colors[particlesAdded * 3] = r;
      colors[particlesAdded * 3 + 1] = g;
      colors[particlesAdded * 3 + 2] = b;

      particlesAdded++;
    }
  }

  // Hide unused particles
  for (let j = particlesAdded; j < count; j++) {
      positions[j * 3] = 0;
      positions[j * 3 + 1] = 0;
      positions[j * 3 + 2] = 0;
      colors[j * 3] = 0;
      colors[j * 3 + 1] = 0;
      colors[j * 3 + 2] = 0;
  }

  return { positions, colors };
};