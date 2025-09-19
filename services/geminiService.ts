
import { GoogleGenAI, Modality } from "@google/genai";
import type { ImageEditResult } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });

export const enhanceImageWithGemini = async (imageFile: File, prompt: string): Promise<ImageEditResult> => {
  try {
    const base64ImageData = await fileToBase64(imageFile);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64ImageData,
              mimeType: imageFile.type,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    let imageUrl: string | null = null;
    let text: string | null = null;

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData && !imageUrl) {
        const { data, mimeType } = part.inlineData;
        imageUrl = `data:${mimeType};base64,${data}`;
      } else if (part.text) {
        text = (text ? `${text}\n` : '') + part.text;
      }
    }

    if (!imageUrl) {
        const fallbackMessage = text || "The AI did not return an image. This could be due to safety filters or an issue with the prompt. Please try a different prompt or image.";
      throw new Error(fallbackMessage);
    }

    return { imageUrl, text };
  } catch (error) {
    console.error("Error enhancing image with Gemini:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to enhance image: ${error.message}`);
    }
    throw new Error("An unknown error occurred while enhancing the image.");
  }
};
