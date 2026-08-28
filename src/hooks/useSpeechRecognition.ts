import { useRef, useState, useCallback, useEffect } from 'react';

type RecognitionType = typeof window extends { SpeechRecognition: infer T } ? T : any;

interface SpeechRecognitionResult {
  transcript: string;
}

export function useSpeechRecognition(onResult: (text: string) => void, onError?: (err: string) => void) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    onResultRef.current = onResult;
    onErrorRef.current = onError;
  });

  const getRecognition = useCallback((): any | null => {
    if (typeof window === 'undefined') return null;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return null;
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      onResultRef.current(transcript);
    };
    rec.onerror = (e: any) => {
      setListening(false);
      if (e.error === 'no-speech') {
        onErrorRef.current?.('No speech detected. Try again.');
      } else if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        onErrorRef.current?.('Microphone access denied. Please allow microphone permissions.');
      } else {
        onErrorRef.current?.(`Speech recognition error: ${e.error}`);
      }
    };
    rec.onend = () => {
      setListening(false);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
    return rec;
  }, []);

  const start = useCallback(() => {
    const rec = getRecognition();
    if (!rec) {
      onErrorRef.current?.('Speech recognition is not supported in this browser.');
      return;
    }
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
      // Safety timeout: 10 seconds max
      timeoutRef.current = window.setTimeout(() => {
        try { rec.stop(); } catch {}
        setListening(false);
      }, 10000);
    } catch {
      setListening(false);
      onErrorRef.current?.('Could not start microphone. Try again.');
    }
  }, [getRecognition]);

  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    setListening(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return { listening, start, stop, supported: typeof window !== 'undefined' && (!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) };
}
