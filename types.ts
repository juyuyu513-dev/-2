
export enum ShapeType {
  Sphere = '宇宙球体',
  Koch = '科赫分形',
  Cardioid = '心脏线',
  Butterfly = '蝴蝶曲线',
  Archimedean = '阿基米德螺旋',
  Catenary = '悬链流线',
  Lemniscate = '伯努利双纽线',
  Rose = '玫瑰曲线',
  CustomImage = '记忆碎片',
}

export interface ParticleState {
  positions: Float32Array;
  colors: Float32Array;
}

export interface AIAnalysis {
  title: string;
  description: string;
  mathFact: string;
}

export interface CustomParticleData {
  positions: Float32Array;
  colors: Float32Array;
}
