/**
 * Decodes raw PCM audio data from Gemini TTS into an AudioBuffer.
 */
export const decodeAudioData = async (
  base64String: string,
  audioContext: AudioContext,
  sampleRate: number = 24000
): Promise<AudioBuffer> => {
  const binaryString = atob(base64String);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Convert Uint8Array of bytes to Int16Array (PCM data)
  const dataInt16 = new Int16Array(bytes.buffer);
  
  // Create an AudioBuffer
  const buffer = audioContext.createBuffer(1, dataInt16.length, sampleRate);
  const channelData = buffer.getChannelData(0);

  // Normalize Int16 to Float32 [-1.0, 1.0]
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }

  return buffer;
};

/**
 * Plays an AudioBuffer.
 */
export const playAudioBuffer = (
  buffer: AudioBuffer,
  audioContext: AudioContext,
  onEnded?: () => void
) => {
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  if (onEnded) {
    source.onended = onEnded;
  }
  source.start();
  return source;
};
