
import { GoogleGenAI, Modality } from "@google/genai";

export const editImageWithPrompt = async (
    base64ImageData: string,
    mimeType: string,
    prompt: string
): Promise<string> => {
    // This is a safety check. The API key is expected to be set in the environment.
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                    {
                        text: prompt,
                    },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        // Loop through parts to find the image data
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
            }
        }

        throw new Error("No image was generated in the response. The model may have refused the prompt.");
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error(`Failed to edit image. Please check the prompt and try again. Details: ${error instanceof Error ? error.message : String(error)}`);
    }
};
