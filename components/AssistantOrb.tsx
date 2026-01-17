import React from 'react';
import { AppStatus } from '../types';

interface AssistantOrbProps {
  status: AppStatus;
}

const AssistantOrb: React.FC<AssistantOrbProps> = ({ status }) => {
  const getOrbColor = () => {
    switch (status) {
      case AppStatus.LISTENING:
        return 'bg-red-500 shadow-red-500/50';
      case AppStatus.PROCESSING:
        return 'bg-blue-500 shadow-blue-500/50';
      case AppStatus.SPEAKING:
        return 'bg-purple-500 shadow-purple-500/50';
      case AppStatus.ERROR:
        return 'bg-orange-500 shadow-orange-500/50';
      default:
        return 'bg-slate-500 shadow-slate-500/50';
    }
  };

  const isAnimating = status === AppStatus.SPEAKING || status === AppStatus.PROCESSING || status === AppStatus.LISTENING;

  return (
    <div className="relative flex items-center justify-center w-16 h-16">
      {/* Outer Pulse */}
      {isAnimating && (
        <div className={`absolute w-full h-full rounded-full opacity-30 animate-ping ${getOrbColor().split(' ')[0]}`} />
      )}
      {/* Core Orb */}
      <div 
        className={`w-12 h-12 rounded-full shadow-lg transition-all duration-500 ease-in-out ${getOrbColor()}`}
        style={{
          transform: status === AppStatus.SPEAKING ? 'scale(1.1)' : 'scale(1)',
        }}
      >
        <div className="absolute inset-0 bg-white opacity-20 rounded-full blur-sm" />
      </div>
    </div>
  );
};

export default AssistantOrb;