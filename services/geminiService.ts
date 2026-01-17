import { GoogleGenAI, Modality } from "@google/genai";

// Ensure API key is present
const API_KEY = process.env.API_KEY || '';

if (!API_KEY) {
  console.error("Missing API_KEY environment variable.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Edits an image using Gemini 2.5 Flash Image (Nano Banana).
 * @param imageBase64 The source image in base64 format (no data URI prefix).
 * @param prompt The text instruction for editing.
 * @returns The edited image base64 string or throws error.
 */
export const editImageWithGemini = async (imageBase64: string, prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png', // Assuming PNG or standard image format
              data: imageBase64,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      // Note: responseMimeType and responseSchema are NOT supported for this model.
    });

    // Extract the image from the response
    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      const parts = candidates[0].content.parts;
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return part.inlineData.data;
        }
      }
      // If no image found, check for text rejection/explanation
      for (const part of parts) {
        if (part.text) {
          throw new Error(`Model returned text instead of image: ${part.text}`);
        }
      }
    }
    throw new Error("No image generated.");
  } catch (error) {
    console.error("Error editing image:", error);
    throw error;
  }
};

/**
 * Generates speech from text using Gemini 2.5 Flash Preview TTS.
 * @param text The text to speak.
 * @returns Base64 encoded PCM audio data.
 */
export const generateSpeech = async (text: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
          },
        },
      },
    });

    const candidate = response.candidates?.[0];
    const audioPart = candidate?.content?.parts?.[0];

    if (audioPart && audioPart.inlineData && audioPart.inlineData.data) {
      return audioPart.inlineData.data;
    }

    throw new Error("No audio data generated.");
  } catch (error) {
    console.error("Error generating speech:", error);
    throw error;
  }
};
