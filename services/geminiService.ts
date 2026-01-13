import { GoogleGenAI, Type } from "@google/genai";
import { AIAnalysis, ShapeType } from "../types";

// Initialize assuming the API key is available in the environment variables as per guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeShape = async (shape: ShapeType): Promise<AIAnalysis> => {
  try {
    const prompt = `
      解释 "${shape}" 曲线的数学之美和宇宙意义。
      请以适合科幻可视化界面的结构化 JSON 格式提供回复。
      保持简洁、富有诗意且科学准确。
      请使用中文（简体）回答。
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "这个数学形式的诗意标题" },
            description: { type: Type.STRING, description: "关于其几何形态及其与混沌/宇宙关系的2句话描述" },
            mathFact: { type: Type.STRING, description: "定义它的核心方程或数学性质" }
          },
          required: ["title", "description", "mathFact"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AIAnalysis;
    }
    throw new Error("Empty response");

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      title: "数据传输错误",
      description: "无法从银河知识库检索数据。",
      mathFact: "连接中断"
    };
  }
};