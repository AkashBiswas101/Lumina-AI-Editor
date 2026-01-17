import React from 'react';

interface ImageEditorProps {
  currentImage: string | null;
  originalImage: string | null;
  onClear: () => void;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ currentImage, originalImage, onClear }) => {
  if (!currentImage) return null;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-4">
      <div className="relative max-w-4xl w-full aspect-video glass-panel rounded-2xl overflow-hidden shadow-2xl">
        <img 
          src={`data:image/png;base64,${currentImage}`} 
          alt="Edited" 
          className="w-full h-full object-contain" 
        />
        
        {/* Simple "Original" badge/preview could go here, for now keeping it clean */}
        {originalImage && currentImage !== originalImage && (
           <div className="absolute top-4 left-4 bg-black/60 text-white text-xs px-2 py-1 rounded backdrop-blur-md">
             Edited Version
           </div>
        )}
      </div>

      <button 
        onClick={onClear}
        className="mt-6 text-slate-400 hover:text-white text-sm underline transition-colors"
      >
        Clear and start over
      </button>
    </div>
  );
};

export default ImageEditor;