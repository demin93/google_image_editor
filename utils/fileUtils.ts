
import { ImageData } from '../types';

export const fileToImageData = (file: File): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            // The result is a data URL like "data:image/jpeg;base64,..."
            // We need to strip the prefix for the API call
            const base64 = result.split(',')[1];
            resolve({ base64, mimeType: file.type, url: result });
        };
        reader.onerror = (error) => reject(error);
    });
};
