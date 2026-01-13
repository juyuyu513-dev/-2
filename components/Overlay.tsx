import React, { useState, useRef, useEffect } from 'react';
import { ShapeType, AIAnalysis, CustomParticleData } from '../types';
import { analyzeShape } from '../services/geminiService';
import { processImageToParticles } from '../utils/imageProcessor';

interface OverlayProps {
  currentShape: ShapeType;
  setShape: (shape: ShapeType) => void;
  isAutoPlaying: boolean;
  setIsAutoPlaying: (v: boolean) => void;
  setCustomData: (data: CustomParticleData) => void;
  particleCount: number;
  setParticleCount: (n: number) => void;
  cinematicMode: boolean;
  setCinematicMode: (v: boolean) => void;
  depthStrength: number;
  setDepthStrength: (n: number) => void;
  threshold: number;
  setThreshold: (n: number) => void;
  pointSize: number;
  setPointSize: (n: number) => void;
  sizeRandomness: number;
  setSizeRandomness: (n: number) => void;
  onExplode: () => void;
  onGather: () => void;
}

export const Overlay: React.FC<OverlayProps> = ({ 
  currentShape, 
  setShape, 
  isAutoPlaying, 
  setIsAutoPlaying,
  setCustomData,
  particleCount,
  setParticleCount,
  cinematicMode,
  setCinematicMode,
  depthStrength,
  setDepthStrength,
  threshold,
  setThreshold,
  pointSize,
  setPointSize,
  sizeRandomness,
  setSizeRandomness,
  onExplode,
  onGather
}) => {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [lastUploadedImage, setLastUploadedImage] = useState<HTMLImageElement | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setAnalysis(null);
    const result = await analyzeShape(currentShape);
    setAnalysis(result);
    setLoading(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setLastUploadedImage(img);
        if (particleCount < 50000) setParticleCount(100000); 
        
        setShape(ShapeType.CustomImage);
        setIsAutoPlaying(false);
        setCinematicMode(true); 
        // No analysis needed for custom image by default in this new layout
        setAnalysis(null);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Re-process image if particle count, depth strength, or threshold changes
  useEffect(() => {
    if (currentShape === ShapeType.CustomImage && lastUploadedImage) {
        const data = processImageToParticles(lastUploadedImage, particleCount, depthStrength, threshold);
        setCustomData(data);
    }
  }, [particleCount, depthStrength, threshold, lastUploadedImage, currentShape, setCustomData]);

  const shapeList = Object.values(ShapeType).filter(s => s !== ShapeType.CustomImage);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">
      
      {/* Header */}
      <header className="flex justify-between items-start pointer-events-auto">
        <div>
          <h1 className="text-4xl font-thin tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 font-mono">
            COSMOS.MATH
          </h1>
          <div className="flex flex-col gap-1 mt-2">
             <div className="text-xl text-white font-light tracking-wide drop-shadow-md">{currentShape}</div>
             <div className="text-xs text-gray-400 font-mono flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full animate-pulse ${cinematicMode ? 'bg-pink-500' : 'bg-green-500'}`}></span>
                {particleCount.toLocaleString()} 粒子活跃中
             </div>
          </div>
        </div>

        <button 
          onClick={() => setShowMenu(!showMenu)}
          className="md:hidden text-white border border-white/20 p-2 rounded backdrop-blur-md"
        >
          {showMenu ? '关闭' : '菜单'}
        </button>
      </header>

      {/* Main Controls - Center Right */}
      <div className={`pointer-events-auto absolute top-20 right-6 md:right-10 flex flex-col gap-2 max-h-[85vh] overflow-y-auto transition-all duration-300 ${showMenu ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 pointer-events-none md:opacity-100 md:translate-x-0 md:pointer-events-auto'}`}>
        <div className="bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-xl w-72 shadow-2xl">
            
            {/* Custom Image Controls */}
            {currentShape === ShapeType.CustomImage && (
                <div className="mb-6 p-3 bg-white/5 rounded-lg border border-pink-500/30 space-y-4">
                     <h3 className="text-pink-400 text-xs font-bold uppercase tracking-wider border-b border-pink-500/20 pb-2">图像处理</h3>
                     
                     {/* Particle Count */}
                     <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-300">数量</span>
                        <input 
                            type="number" 
                            min="1000" 
                            max="2000000" 
                            step="1000"
                            value={particleCount}
                            onChange={(e) => setParticleCount(Number(e.target.value))}
                            className="w-24 bg-gray-900 text-white text-xs px-2 py-1 rounded border border-gray-700 focus:border-pink-500 focus:outline-none text-right"
                        />
                     </div>

                     {/* Depth Strength */}
                     <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-300">3D 深度范围</span>
                        <input 
                            type="number" 
                            min="0" 
                            max="1000" 
                            step="10"
                            value={depthStrength}
                            onChange={(e) => setDepthStrength(Number(e.target.value))}
                            className="w-24 bg-gray-900 text-white text-xs px-2 py-1 rounded border border-gray-700 focus:border-pink-500 focus:outline-none text-right"
                        />
                     </div>

                     {/* Z-Axis Filter (Threshold) */}
                     <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-300">Z轴裁剪阈值</span>
                            <input 
                                type="number" 
                                min="0" 
                                max="1.0" 
                                step="0.01"
                                value={threshold}
                                onChange={(e) => setThreshold(Number(e.target.value))}
                                className="w-24 bg-gray-900 text-white text-xs px-2 py-1 rounded border border-gray-700 focus:border-pink-500 focus:outline-none text-right"
                            />
                        </div>
                        <p className="text-[10px] text-gray-500 text-right">移除背景噪点 (0.0 - 1.0)</p>
                     </div>
                </div>
            )}

            {/* Rendering Controls (Always Visible) */}
            <div className="mb-6 p-3 bg-white/5 rounded-lg border border-cyan-500/30 space-y-4">
                <h3 className="text-cyan-400 text-xs font-bold uppercase tracking-wider border-b border-cyan-500/20 pb-2">渲染设置</h3>
                
                {/* Point Size */}
                <div className="flex items-center justify-between">
                   <span className="text-xs text-gray-300">粒子大小</span>
                   <input 
                       type="number" 
                       min="0.1" 
                       max="20.0" 
                       step="0.1"
                       value={pointSize}
                       onChange={(e) => setPointSize(Number(e.target.value))}
                       className="w-24 bg-gray-900 text-white text-xs px-2 py-1 rounded border border-gray-700 focus:border-cyan-500 focus:outline-none text-right"
                   />
                </div>

                {/* Size Randomness */}
                <div className="flex items-center justify-between">
                   <span className="text-xs text-gray-300">大小随机性</span>
                   <input 
                       type="number" 
                       min="0" 
                       max="1.0" 
                       step="0.1"
                       value={sizeRandomness}
                       onChange={(e) => setSizeRandomness(Number(e.target.value))}
                       className="w-24 bg-gray-900 text-white text-xs px-2 py-1 rounded border border-gray-700 focus:border-cyan-500 focus:outline-none text-right"
                   />
                </div>
            </div>

            {/* Effect Controls */}
            <div className="mb-6 p-3 bg-white/5 rounded-lg border border-yellow-500/30 space-y-3">
                <h3 className="text-yellow-400 text-xs font-bold uppercase tracking-wider border-b border-yellow-500/20 pb-2">宇宙特效</h3>
                <div className="grid grid-cols-2 gap-2">
                    <button 
                         onClick={onExplode}
                         className="px-2 py-2 rounded bg-red-900/40 border border-red-500/50 text-red-200 text-[10px] font-bold uppercase tracking-wider hover:bg-red-800/60 transition-colors flex items-center justify-center gap-1"
                     >
                         <span>💥</span> 炸开
                     </button>
                     <button 
                         onClick={onGather}
                         className="px-2 py-2 rounded bg-indigo-900/40 border border-indigo-500/50 text-indigo-200 text-[10px] font-bold uppercase tracking-wider hover:bg-indigo-800/60 transition-colors flex items-center justify-center gap-1"
                     >
                         <span>🌪️</span> 汇聚
                     </button>
                </div>
            </div>
            
            {/* AI Analysis Button for Math Shapes - Only visible if analysis is relevant */}
            {currentShape !== ShapeType.CustomImage && (
                <div className="mt-4 pt-4 border-t border-white/10">
                     <button 
                         onClick={handleAnalyze}
                         disabled={loading}
                         className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded bg-gradient-to-r from-purple-600 to-blue-600 text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-50"
                     >
                         {loading ? <span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full"></span> : "Gemini 智能分析"}
                     </button>
                     {analysis && (
                          <div className="mt-4 space-y-2 animate-fadeIn bg-white/5 p-3 rounded border border-white/10">
                             <h3 className="text-cyan-300 font-mono text-xs font-bold">{analysis.title}</h3>
                             <p className="text-gray-300 text-[10px] leading-relaxed">{analysis.description}</p>
                             <div className="border-l-2 border-purple-500 pl-2 mt-2">
                                 <span className="text-purple-400 text-[10px] font-bold block">数学原理</span>
                                 <p className="font-mono text-[10px] text-gray-400">{analysis.mathFact}</p>
                             </div>
                          </div>
                     )}
                </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/10">
                 <h3 className="text-gray-400 text-xs mb-3 font-bold uppercase tracking-wider">上传记忆</h3>
                 <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="image/*" 
                    className="hidden" 
                 />
                 <button 
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-full text-left px-3 py-2 text-sm transition-all duration-200 rounded-md border-l-2 flex items-center gap-2 ${
                        currentShape === ShapeType.CustomImage
                        ? 'bg-white/10 border-pink-500 text-pink-300 shadow-[0_0_15px_rgba(236,72,153,0.2)]'
                        : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                 >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                    上传图像
                 </button>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-gray-400">电影感呼吸</span>
                <button 
                    onClick={() => setCinematicMode(!cinematicMode)}
                    className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${cinematicMode ? 'bg-pink-600' : 'bg-gray-700'}`}
                >
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 ${cinematicMode ? 'left-6' : 'left-1'}`}></div>
                </button>
            </div>

            <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-gray-400">自动变形</span>
                <button 
                    onClick={() => setIsAutoPlaying(!isAutoPlaying)}
                    className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${isAutoPlaying ? 'bg-cyan-600' : 'bg-gray-700'}`}
                >
                    <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all duration-300 ${isAutoPlaying ? 'left-6' : 'left-1'}`}></div>
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};