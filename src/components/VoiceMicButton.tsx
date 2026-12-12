import React from 'react';
import { useVoiceDictation } from '../utils/voice';

const MIC_SVG =
  '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M9 21h6"/>';

const STOP_SVG = '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/>';

interface VoiceMicButtonProps {
  onTranscript: (text: string) => void;
  onInterim?: (text: string) => void;
  onError?: (msg: string) => void;
  label?: string;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  onTranscript,
  onInterim,
  onError,
  label,
  compact = true,
  className = '',
  ariaLabel = 'Dictar con la voz',
}) => {
  const { isListening, isProcessing, supported, toggle } = useVoiceDictation({
    onResult: onTranscript,
    onInterim,
    onError,
  });

  if (!supported) return null;

  const stateLabel = isProcessing
    ? 'Procesando…'
    : isListening
      ? 'Parar dictado'
      : ariaLabel;

  return (
    <button
      type="button"
      className={`mic-inline${compact ? ' compact' : ''}${isListening ? ' on' : ''}${isProcessing ? ' busy' : ''}${className ? ` ${className}` : ''}`}
      onClick={toggle}
      disabled={isProcessing}
      aria-label={stateLabel}
      aria-pressed={isListening}
      title={stateLabel}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: isListening ? STOP_SVG : MIC_SVG }}
      />
      {(!compact || label || isListening || isProcessing) && (
        <span className="mic-inline-txt">
          {isProcessing ? 'Transcribiendo…' : isListening ? 'Escuchando…' : label}
        </span>
      )}
    </button>
  );
};
