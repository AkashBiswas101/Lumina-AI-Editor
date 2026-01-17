import React, { useState, useEffect, useCallback, useRef } from 'react';
import ImageUploader from './components/ImageUploader';
import ImageEditor from './components/ImageEditor';
import AssistantOrb from './components/AssistantOrb';
import { useVoiceRecognition } from './hooks/useVoiceRecognition';
import { editImageWithGemini, generateSpeech } from './services/geminiService';
import { decodeAudioData, playAudioBuffer } from './services/audioUtils';
import { AppStatus } from './types';

const App: React.FC = () => {
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [feedbackText, setFeedbackText] = useState<string>("Ready to help.");
  
  // Audio Context for TTS
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize AudioContext on user interaction
  const ensureAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  };

  const speak = async (text: string) => {
    try {
      setStatus(AppStatus.SPEAKING);
      setFeedbackText(text);
      
      const ctx = ensureAudioContext();
      const pcmBase64 = await generateSpeech(text);
      const buffer = await decodeAudioData(pcmBase64, ctx);
      
      playAudioBuffer(buffer, ctx, () => {
        setStatus(AppStatus.IDLE);
      });
    } catch (e) {
      console.error("TTS Error:", e);
      setStatus(AppStatus.IDLE); // Fallback if TTS fails
    }
  };

  const handleEditCommand = async (command: string) => {
    if (!currentImage) {
      await speak("Please upload an image first.");
      return;
    }

    setStatus(AppStatus.PROCESSING);
    setFeedbackText("Processing your request...");

    try {
      const editedImageBase64 = await editImageWithGemini(currentImage, command);
      setCurrentImage(editedImageBase64);
      
      setStatus(AppStatus.SPEAKING);
      await speak(`I've updated the image. I ${command.replace(/^(add|remove|change|make)\s/i, '')}.`); // Simple grammar fix for response
    } catch (e) {
      console.error(e);
      setStatus(AppStatus.ERROR);
      setFeedbackText("Something went wrong with the edit.");
      setTimeout(() => setStatus(AppStatus.IDLE), 3000);
    }
  };

  const { isListening, startListening, transcript, resetTranscript, hasRecognitionSupport } = useVoiceRecognition((finalText) => {
    handleEditCommand(finalText);
  });

  const handleImageUpload = (base64: string) => {
    setOriginalImage(base64);
    setCurrentImage(base64);
    ensureAudioContext(); // Prepare audio context
    setTimeout(() => {
        speak("Image uploaded. You can tell me how to edit it. For example, say 'Add a cyberpunk filter'.");
    }, 500);
  };

  const handleClear = () => {
    setCurrentImage(null);
    setOriginalImage(null);
    resetTranscript();
    setStatus(AppStatus.IDLE);
    setFeedbackText("Ready to help.");
  };

  // Manual Text Input State
  const [textInput, setTextInput] = useState("");

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      handleEditCommand(textInput);
      setTextInput("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-slate-900 text-slate-100 overflow-hidden relative">
      
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-purple-900/20 rounded-full blur-[128px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-blue-900/20 rounded-full blur-[128px]" />
      </div>

      {/* Header */}
      <header className="w-full p-6 flex justify-between items-center z-10 glass-panel border-b-0 border-x-0 border-t-0 bg-opacity-30">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
          <h1 className="text-xl font-bold tracking-tight">Lumina</h1>
        </div>
        <div className="flex items-center gap-4">
             <span className={`text-xs px-2 py-1 rounded-full ${status === AppStatus.PROCESSING ? 'bg-blue-500/20 text-blue-300' : 'bg-slate-700/50 text-slate-400'}`}>
                {status === AppStatus.IDLE ? 'Gemini 2.5 Active' : status}
             </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl flex flex-col items-center justify-center p-6 z-10 relative">
        
        {/* Assistant Interface */}
        <div className="mb-8 flex flex-col items-center animate-fade-in-up">
            <AssistantOrb status={status} />
            <p className="mt-4 text-lg text-slate-300 font-medium text-center h-8">
              {status === AppStatus.LISTENING ? (transcript || "Listening...") : feedbackText}
            </p>
        </div>

        {/* Content Area */}
        <div className="w-full flex-1 flex flex-col items-center justify-center min-h-[400px]">
          {!currentImage ? (
            <ImageUploader onImageUpload={handleImageUpload} />
          ) : (
            <ImageEditor 
              currentImage={currentImage} 
              originalImage={originalImage} 
              onClear={handleClear} 
            />
          )}
        </div>

        {/* Controls */}
        {currentImage && (
          <div className="w-full max-w-2xl mt-8 glass-panel rounded-full p-2 flex items-center gap-2 shadow-2xl animate-fade-in-up">
            
            {/* Voice Button */}
            {hasRecognitionSupport && (
              <button
                onClick={isListening ? () => {} : startListening} // Stop is handled automatically by silence/end
                className={`p-4 rounded-full transition-all duration-300 ${
                  isListening 
                    ? 'bg-red-500 text-white animate-pulse' 
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                }`}
                title="Hold to speak"
                disabled={status === AppStatus.PROCESSING}
              >
                 {isListening ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 002 0V8a1 1 0 00-1-1zm4 0a1 1 0 00-1 1v4a1 1 0 002 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                 ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                 )}
              </button>
            )}

            {/* Text Input Fallback */}
            <form onSubmit={handleTextSubmit} className="flex-1 flex gap-2">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={isListening ? "Listening..." : "Type your edit (e.g., 'Make it look like a sketch')"}
                className="flex-1 bg-transparent border-none outline-none text-slate-100 placeholder-slate-500 px-4"
                disabled={status === AppStatus.PROCESSING || isListening}
              />
              <button 
                type="submit"
                disabled={!textInput.trim() || status === AppStatus.PROCESSING}
                className="p-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 rounded-full text-white transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" /></svg>
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;