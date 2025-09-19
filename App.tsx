
import React, { useState, useCallback, useRef } from 'react';
import { enhanceImageWithGemini } from './services/geminiService';
import type { ImageEditResult } from './types';

// SVG Icon Components
const UploadIcon: React.FC = () => (
  <svg className="w-10 h-10 mb-4 text-gray-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2" />
  </svg>
);

const DownloadIcon: React.FC = () => (
  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd"></path>
  </svg>
);

const LoadingSpinner: React.FC = () => (
  <div className="flex items-center justify-center h-full">
    <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-blue-500"></div>
  </div>
);

// UI Components
interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  isLoading: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelect, isLoading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  
  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImageSelect(e.dataTransfer.files[0]);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        onImageSelect(e.target.files[0]);
    }
  }

  return (
    <div className="flex items-center justify-center w-full">
      <label 
        htmlFor="dropzone-file" 
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className="flex flex-col items-center justify-center w-full h-full min-h-[30rem] border-2 border-gray-600 border-dashed rounded-lg cursor-pointer bg-gray-800 hover:bg-gray-700 transition-colors duration-300"
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <UploadIcon />
          <p className="mb-2 text-sm text-gray-400"><span className="font-semibold">Click to upload</span> or drag and drop</p>
          <p className="text-xs text-gray-500">PNG, JPG, or WEBP</p>
        </div>
        <input 
          id="dropzone-file" 
          type="file" 
          className="hidden" 
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/png, image/jpeg, image/webp"
          disabled={isLoading}
        />
      </label>
    </div>
  );
};

interface ImageViewerProps {
  title: string;
  imageUrl?: string | null;
  isLoading?: boolean;
}

const ImageViewer: React.FC<ImageViewerProps> = ({ title, imageUrl, isLoading }) => {
  return (
    <div className="bg-gray-800 rounded-lg shadow-xl p-4 flex flex-col h-full min-h-[30rem]">
      <h2 className="text-xl font-bold mb-4 text-gray-300 text-center">{title}</h2>
      <div className="flex-grow flex items-center justify-center rounded-md overflow-hidden bg-gray-900/50">
        {isLoading && <LoadingSpinner />}
        {!isLoading && imageUrl && <img src={imageUrl} alt={title} className="object-contain max-w-full max-h-full h-full w-full" />}
        {!isLoading && !imageUrl && <p className="text-gray-500">Your enhanced image will appear here</p>}
      </div>
    </div>
  );
};

// Main App Component
const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<{ file: File; url: string } | null>(null);
  const [enhancedImageResult, setEnhancedImageResult] = useState<ImageEditResult | null>(null);
  const [prompt, setPrompt] = useState<string>('Make this image more vibrant and cinematic.');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelect = useCallback((file: File) => {
    if (file && file.type.startsWith('image/')) {
        setOriginalImage({ file, url: URL.createObjectURL(file) });
        setEnhancedImageResult(null);
        setError(null);
    } else {
        setError("Please select a valid image file (PNG, JPG, WEBP).")
    }
  }, []);

  const handleEnhance = useCallback(async () => {
    if (!originalImage) return;

    setIsLoading(true);
    setError(null);
    setEnhancedImageResult(null);

    try {
      const result = await enhanceImageWithGemini(originalImage.file, prompt);
      setEnhancedImageResult(result);
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, prompt]);
  
  const handleDownload = useCallback(() => {
    if (!enhancedImageResult?.imageUrl) return;
    const link = document.createElement('a');
    link.href = enhancedImageResult.imageUrl;
    const fileExtension = enhancedImageResult.imageUrl.split(';')[0].split('/')[1] || 'png';
    link.download = `enhanced-image.${fileExtension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [enhancedImageResult]);


  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
            AI Image Enhancer
          </h1>
          <p className="mt-2 text-lg text-gray-400">Transform your images with the power of Gemini</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {originalImage ? (
            <ImageViewer title="Original Image" imageUrl={originalImage.url} />
          ) : (
            <ImageUploader onImageSelect={handleImageSelect} isLoading={isLoading} />
          )}
          <ImageViewer title="Enhanced Image" imageUrl={enhancedImageResult?.imageUrl} isLoading={isLoading} />
        </main>

        {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg relative mb-6 text-center" role="alert">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{error}</span>
            </div>
        )}

        {originalImage && (
             <div className="bg-gray-800 rounded-lg shadow-xl p-6 space-y-4">
                <label htmlFor="prompt" className="block text-lg font-medium text-gray-300">
                    Your Enhancement Prompt
                </label>
                <textarea
                    id="prompt"
                    rows={3}
                    className="w-full bg-gray-700 border-2 border-gray-600 rounded-md p-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-300 placeholder-gray-400"
                    placeholder="e.g., Change the background to a futuristic city at night"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isLoading}
                />
                <div className="flex flex-col sm:flex-row gap-4">
                    <button
                        onClick={handleEnhance}
                        disabled={isLoading || !originalImage || !prompt.trim()}
                        className="flex-1 inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 focus:ring-offset-gray-800 disabled:bg-gray-500 disabled:cursor-not-allowed transition-all duration-300"
                    >
                        {isLoading ? 'Enhancing...' : '✨ Enhance Image'}
                    </button>
                    {enhancedImageResult && (
                        <button
                            onClick={handleDownload}
                            className="flex-1 inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 focus:ring-offset-gray-800 transition-all duration-300"
                        >
                           <DownloadIcon /> Download
                        </button>
                    )}
                </div>
             </div>
        )}
      </div>
    </div>
  );
};

export default App;
