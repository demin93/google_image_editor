
import React, { useState, useCallback, useRef } from 'react';
import { ImageData } from './types';
import { fileToImageData } from './utils/fileUtils';
import { editImageWithPrompt } from './services/geminiService';

// --- Icon Components (defined outside to prevent re-creation on render) ---
const MagicWandIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M11.293 2.293a1 1 0 0 1 1.414 0l2 2a1 1 0 0 1 0 1.414l-8 8a1 1 0 0 1-.707.293H4a1 1 0 0 1-1-1v-2.293a1 1 0 0 1 .293-.707l8-8ZM13 4.414 11.586 3H10v1.586L11.414 6 13 4.414ZM9 4H7v2h2V4Zm8.414 4L16 9.414 14.586 8 13.172 9.414 14.586 10.828 16 9.414Zm-4-4L12 4.414 10.586 3 9.172 4.414 10.586 5.828 12 4.414ZM6 7H4v2h2V7Zm14.707 9.293a1 1 0 0 1-1.414 0l-2-2a1 1 0 1 1 1.414-1.414l2 2a1 1 0 0 1 0 1.414ZM19 18h2v-2h-2v2Zm-4 4h2v-2h-2v2Zm4 0h2v-2h-2v2Z" />
    </svg>
);

const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
    </svg>
);

const Loader: React.FC = () => (
    <div className="flex justify-center items-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-sky-500"></div>
    </div>
);

// --- UI Components (defined outside to prevent re-creation on render) ---
interface ImageContainerProps {
    title: string;
    children: React.ReactNode;
    isLoading?: boolean;
}

const ImageContainer: React.FC<ImageContainerProps> = ({ title, children, isLoading = false }) => (
    <div className="bg-slate-800/50 rounded-2xl p-4 md:p-6 w-full h-full flex flex-col">
        <h2 className="text-xl font-semibold text-sky-300 mb-4">{title}</h2>
        <div className="relative flex-grow flex items-center justify-center bg-slate-900/50 rounded-lg min-h-[300px] md:min-h-[400px]">
            {isLoading && (
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex flex-col justify-center items-center rounded-lg z-10">
                    <Loader />
                    <p className="text-slate-300 mt-4">Conjuring pixels...</p>
                </div>
            )}
            {children}
        </div>
    </div>
);

interface ImageUploaderProps {
    onImageUpload: (imageData: ImageData) => void;
    originalImageUrl: string | null;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload, originalImageUrl }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            try {
                const imageData = await fileToImageData(file);
                onImageUpload(imageData);
            } catch (error) {
                console.error("Error converting file:", error);
                alert("Could not process the selected file.");
            }
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <ImageContainer title="1. Upload Your Image">
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            {originalImageUrl ? (
                <img src={originalImageUrl} alt="Original" className="max-w-full max-h-full object-contain rounded-md cursor-pointer" onClick={handleUploadClick} />
            ) : (
                <button
                    onClick={handleUploadClick}
                    className="flex flex-col items-center justify-center text-slate-400 hover:text-sky-400 transition-colors duration-300 group"
                >
                    <UploadIcon className="w-16 h-16 mb-2 text-slate-500 group-hover:text-sky-500 transition-colors" />
                    <span className="font-semibold">Click to upload</span>
                    <span className="text-sm text-slate-500">PNG, JPG, WEBP, etc.</span>
                </button>
            )}
        </ImageContainer>
    );
};

export default function App() {
    const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
    const [editedImage, setEditedImage] = useState<string | null>(null);
    const [prompt, setPrompt] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    const handleImageUpload = useCallback((imageData: ImageData) => {
        setOriginalImage(imageData);
        setEditedImage(null); // Clear previous result when new image is uploaded
        setError(null);
    }, []);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!originalImage || !prompt || isLoading) {
            return;
        }

        setIsLoading(true);
        setError(null);
        setEditedImage(null);

        try {
            const resultUrl = await editImageWithPrompt(originalImage.base64, originalImage.mimeType, prompt);
            setEditedImage(resultUrl);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 font-sans p-4 md:p-8">
            <main className="max-w-7xl mx-auto">
                <header className="text-center mb-8 md:mb-12">
                    <div className="inline-flex items-center gap-3">
                        <MagicWandIcon className="w-10 h-10 text-sky-400"/>
                        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-violet-500">
                            Gemini Image Editor
                        </h1>
                    </div>
                    <p className="text-slate-400 mt-2 max-w-2xl mx-auto">
                        Bring your creative visions to life. Upload an image, describe your edits, and let AI do the magic.
                    </p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Input Column */}
                    <div className="flex flex-col gap-8">
                        <ImageUploader onImageUpload={handleImageUpload} originalImageUrl={originalImage?.url || null} />
                        
                        <div className="bg-slate-800/50 rounded-2xl p-4 md:p-6">
                            <h2 className="text-xl font-semibold text-sky-300 mb-4">2. Describe Your Edit</h2>
                            <form onSubmit={handleSubmit}>
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="e.g., 'Add a retro cinematic filter', 'Remove the person in the background', 'Make the sky look like a galaxy'..."
                                    className="w-full h-28 p-3 bg-slate-900/50 rounded-lg border-2 border-slate-700 focus:border-sky-500 focus:ring-sky-500 transition-colors duration-300 resize-none"
                                    disabled={isLoading}
                                />
                                <button
                                    type="submit"
                                    disabled={!originalImage || !prompt || isLoading}
                                    className="mt-4 w-full flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 transform active:scale-95"
                                >
                                    <MagicWandIcon className="w-5 h-5" />
                                    {isLoading ? 'Generating...' : 'Generate Image'}
                                </button>
                            </form>
                        </div>
                    </div>
                    
                    {/* Output Column */}
                    <div className="flex flex-col">
                        <ImageContainer title="Result" isLoading={isLoading}>
                           {error && (
                                <div className="text-center p-4 text-red-400 bg-red-900/50 rounded-lg">
                                    <p className="font-bold">Oops! Something went wrong.</p>
                                    <p className="text-sm mt-1">{error}</p>
                                </div>
                            )}
                            {editedImage && !isLoading && (
                                <img src={editedImage} alt="Edited result" className="max-w-full max-h-full object-contain rounded-md" />
                            )}
                            {!editedImage && !isLoading && !error && (
                               <div className="text-center text-slate-500">
                                   <p>Your edited image will appear here.</p>
                               </div>
                            )}
                        </ImageContainer>
                    </div>
                </div>
            </main>
        </div>
    );
}
