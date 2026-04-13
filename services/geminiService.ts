
import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_MODEL_IMAGE, GEMINI_MODEL_TEXT } from "../constants";
import { MaterialSample, ModelType, Resolution } from "../types";

const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found in environment variables");
  return new GoogleGenAI({ apiKey });
};

const cleanBase64 = (b64: string) => b64.replace(/^data:image\/\w+;base64,/, "");

export const GeminiService = {
  buildAlbedoPrompt: (material: string) => {
    return `TASK: GENERATE ALBEDO (BASE COLOR) MAP for ${material}. 
    Rules:
    - Output ONLY intrinsic material color.
    - REMOVE all shadows, lighting, and highlights.
    - NO ambient occlusion.
    - Result should be a flat-lit, clean texture.`;
  },
  buildPBRMapPrompt: (mapName: string, material: string) => {
    let mapSpecific = "";
    switch (mapName.toLowerCase()) {
      case 'roughness':
        mapSpecific = `Output a Grayscale map representing surface micro-roughness. Bright (White) = Rough/Matte, Dark (Black) = Smooth/Glossy.`;
        break;
      case 'normal':
        mapSpecific = `Output ONLY a standard Tangent Space Normal Map (Purple-Blue palette). OpenGL Y+.`;
        break;
      case 'height':
        mapSpecific = `Output a Grayscale map representing surface relief. White = Max Height, Black = Min Height.`;
        break;
      case 'ao':
      case 'ambient occlusion':
        mapSpecific = `Output a Grayscale map showing soft self-shadowing in crevices. White = Unoccluded, Black = Fully Occluded.`;
        break;
      case 'metalness':
      case 'metallic':
        mapSpecific = `Output a Grayscale map representing conductivity. Dielectric = Black, Metal = White.`;
        break;
      default:
        mapSpecific = `Physically correct output required.`;
    }
    return `TASK: GENERATE ${mapName.toUpperCase()} MAP for ${material}. 
    Rules:
    ${mapSpecific}
    OUTPUT: A single square image representing exactly this map. No text, no grid.`;
  },
  generateTexture: async (model: ModelType, sourceImage: string | null, prompt: string, resolution: Resolution) => {
    if (!sourceImage) throw new Error("No source image");
    const ai = getAI();
    // Use gemini-3-flash-preview for fast, gemini-3.1-pro-preview for pro
    const modelName = model === ModelType.PRO ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
    
    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/png", data: cleanBase64(sourceImage) } },
        ],
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
    throw new Error("Generation failed");
  }
};

/**
 * Remove specific material from image.
 */
export const removeMaterialFromImage = async (
  imageBase64: string,
  materialLabel: string,
  locationLabel: string,
  maskImageBase64?: string
): Promise<string> => {
  const ai = getAI();
  let prompt = "";
  const parts: any[] = [];

  if (locationLabel === 'Tự chọn vùng (Vẽ tay)' && maskImageBase64) {
    prompt = `
      I have provided an interior design image and a mask image. 
      The white area in the mask indicates the ${materialLabel} that needs removal.
      Replace ONLY the white area with a clean white architectural line-drawing style (sketch).
      Maintain everything else exactly.
    `;
    parts.push({ text: prompt });
    parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(imageBase64) } });
    parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(maskImageBase64) } });
  } else {
    prompt = `
      Identify ${materialLabel} on the ${locationLabel} in this image.
      Replace ONLY these specific surfaces with a white, architectural sketch style (wireframe).
      Keep perspective, lighting, and other objects photorealistic.
    `;
    parts.push({ text: prompt });
    parts.push({ inlineData: { mimeType: "image/png", data: cleanBase64(imageBase64) } });
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_IMAGE,
    contents: { parts },
  });

  const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
  throw new Error("Generation failed");
};

/**
 * Apply material to sketch area.
 */
export const applyMaterialToImage = async (
  baseImageBase64: string,
  materialDescription: string,
  targetMaterialType: string,
  targetLocationType: string
): Promise<string> => {
  const ai = getAI();
  const prompt = `
    Render the new material onto the white sketch areas of this image.
    Material: ${materialDescription}.
    Strictly maintain perspective, lighting, and line geometry. 
    Output a photorealistic result.
  `;
  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_IMAGE,
    contents: {
      parts: [
        { text: prompt },
        { inlineData: { mimeType: "image/png", data: cleanBase64(baseImageBase64) } },
      ],
    },
  });

  const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
  throw new Error("Generation failed");
};

/**
 * Generate a specific PBR map using strict machine-instructions and physical reconstruction logic.
 */
export const generatePBRMap = async (
  sourceImageBase64: string,
  userPrompt: string,
  mapType: string,
  mapName: string
): Promise<string> => {
  const ai = getAI();
  
  const ANALYSIS_MODE = `
    MATERIAL ANALYSIS MODE - ACT AS A PBR TEXTURE ARTIST
    The input image is a REFERENCE for material properties. 
    Analyze: material type, surface micro-structure, roughness, and relief.
    Ignore: lighting, shadows, highlights, stains, and dirt.
    Reconstruct a clean, neutral, tileable physically-based surface.
  `;

  let mapSpecific = "";

  switch (mapType) {
    case 'base_color':
      mapSpecific = `
        TASK: GENERATE ALBEDO (BASE COLOR) MAP
        Rules:
        - Output ONLY intrinsic material color.
        - REMOVE all shadows, lighting, and highlights.
        - NO ambient occlusion.
        - Result should be a flat-lit, clean texture.
      `;
      break;
    case 'normal':
      mapSpecific = `
        TASK: GENERATE NORMAL MAP (OPENGL Y+)
        Rules:
        - Output ONLY a standard Tangent Space Normal Map (Purple-Blue palette).
        - Derive micro-geometry from physical surface details.
        - DO NOT replicate image colors or brightness gradients as height.
        - Subtle details for soft materials, sharper for hard materials.
      `;
      break;
    case 'height':
    case 'displacement':
      mapSpecific = `
        TASK: GENERATE HEIGHT (DISPLACEMENT) MAP
        Rules:
        - Output a Grayscale map representing surface relief.
        - White = Maximum Height, Black = Minimum Height.
        - Smooth transitions, no lighting artifacts.
        - Scale intensity to realistic physical depth of the material.
      `;
      break;
    case 'roughness':
      mapSpecific = `
        TASK: GENERATE ROUGHNESS MAP
        Rules:
        - Output a Grayscale map representing surface micro-roughness.
        - Bright (White) = Rough/Matte, Dark (Black) = Smooth/Glossy.
        - Ignore color; focus on material reflectivity distribution.
      `;
      break;
    case 'metallic':
      mapSpecific = `
        TASK: GENERATE METALLIC MAP
        Rules:
        - Output a Grayscale map representing conductivity.
        - Most interior materials (wood, stone, fabric) are Non-Metals = PURE BLACK.
        - Metals = Pure White.
        - Output solid black if the material is dielectric.
      `;
      break;
    case 'ambient_occlusion':
      mapSpecific = `
        TASK: GENERATE AMBIENT OCCLUSION MAP
        Rules:
        - Output a Grayscale map showing soft self-shadowing in crevices.
        - White = Unoccluded, Black = Fully Occluded.
        - Subtle, realistic, no directional lighting.
      `;
      break;
    default:
      mapSpecific = `TASK: GENERATE ${mapName.toUpperCase()} MAP. Physically correct output required.`;
  }

  const finalPrompt = `
    ${ANALYSIS_MODE}
    CONTEXT: ${userPrompt}
    ${mapSpecific}
    OUTPUT: A single square image representing exactly this map. No text, no grid, no beautification.
  `;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_IMAGE,
    contents: {
      parts: [
        { text: finalPrompt },
        { inlineData: { mimeType: "image/png", data: cleanBase64(sourceImageBase64) } },
      ],
    },
  });

  const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (part?.inlineData?.data) return `data:image/png;base64,${part.inlineData.data}`;
  throw new Error(`Failed to generate ${mapName}`);
};

/**
 * Analyze board to extract material samples.
 */
export const analyzeMaterialBoard = async (
  boardImageBase64: string
): Promise<MaterialSample[]> => {
  const ai = getAI();
  const prompt = `Identify distinct materials. Return JSON list with name, description, colorHex, box_2d [ymin, xmin, ymax, xmax].`;

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_TEXT,
    contents: {
      parts: [
        { text: prompt },
        { inlineData: { mimeType: "image/png", data: cleanBase64(boardImageBase64) } },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            colorHex: { type: Type.STRING },
            box_2d: { type: Type.ARRAY, items: { type: Type.NUMBER } }
          },
          required: ["name", "description", "colorHex", "box_2d"],
        },
      },
    },
  });

  const data = JSON.parse(response.text || "[]");
  return data.map((item: any, idx: number) => ({
    id: `mat-${Date.now()}-${idx}`,
    name: item.name,
    description: item.description,
    colorHex: item.colorHex,
    box2d: item.box_2d,
    previewUrl: undefined 
  }));
};
