import { useState, useCallback, useRef, useEffect } from 'react';
import { Mic, Square, AlertCircle } from 'lucide-react';
import AIOrb, { OrbState } from './AIOrb';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';
import { processQuery, AIContext } from '@/lib/aiEngine';
import { Task } from '@/lib/supabase';

interface NEXAAssistantProps {
  tasks: Task[];
}

interface Message {
  role: 'user' | 'nexa';
  text: string;
}

export default function NEXAAssistant({ tasks }: NEXAAssistantProps) {
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState('');
  const ctxRef = useRef<AIContext>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const { speaking, speak, stop: stopSpeaking } = useTextToSpeech();

  const handleResult = useCallback((text: string) => {
    setLastTranscript(text);
    setOrbState('processing');
    setError(null);

    setMessages((prev) => [...prev, { role: 'user', text }]);

    setTimeout(() => {
      processQuery(text, tasksRef.current, ctxRef.current)
        .then((result) => {
          ctxRef.current = { ...ctxRef.current, ...result.contextUpdate };
          setMessages((prev) => [...prev, { role: 'nexa', text: result.text }]);
          setOrbState('speaking');
          speak(result.text, () => {
            setOrbState('idle');
          });
        })
        .catch(() => {
          setError('I had trouble processing that. Please try again.');
          setOrbState('idle');
        });
    }, 400);
  }, [speak]);

  const { listening, start, stop, supported } = useSpeechRecognition(handleResult, (err) => {
    setError(err);
    setOrbState('idle');
  });

  useEffect(() => {
    if (listening) setOrbState('listening');
    else if (orbState === 'listening') setOrbState('idle');
  }, [listening]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleMicTap = useCallback(() => {
    if (orbState === 'speaking') {
      stopSpeaking();
      setOrbState('idle');
    }
    if (listening) {
      stop();
      return;
    }
    setError(null);
    start();
  }, [orbState, listening, start, stop, stopSpeaking]);

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setOrbState('idle');
  }, [stopSpeaking]);

  const showStopButton = orbState === 'speaking';
  const showMicButton = orbState === 'idle' || orbState === 'listening';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex-shrink-0 pt-6 pb-2 px-4 text-center">
        <h1 className="text-3xl font-bold tracking-[0.4em] text-glow text-cyan-200">NEXA</h1>
        <div className="flex items-center justify-center gap-2 mt-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
          </span>
          <span className="text-[10px] tracking-[0.25em] text-green-400/80 font-medium">SYSTEM ONLINE</span>
        </div>
      </div>

      {/* Orb area */}
      <div className="flex-shrink-0 flex items-center justify-center py-4 bg-radial-glow">
        <AIOrb state={orbState} />
      </div>

      {/* Error */}
      {error && (
        <div className="flex-shrink-0 mx-4 mb-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-xs animate-fade-in">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Conversation */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide px-4 pb-2">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 text-sm px-6">
            <p className="leading-relaxed">
              Tap the microphone and ask me about your work tasks, progress, deadlines, or what needs your attention.
            </p>
          </div>
        ) : (
          <div className="space-y-3 pb-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}
              >
                <div
                  className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-cyan-500/10 border border-cyan-500/20 text-cyan-100 rounded-br-sm'
                      : 'bg-slate-800/40 border border-slate-700/50 text-slate-200 rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'nexa' && (
                    <span className="text-[10px] tracking-widest text-cyan-400/60 font-semibold block mb-1">NEXA</span>
                  )}
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex-shrink-0 pb-6 pt-3 px-4">
        {showStopButton ? (
          <button
            onClick={handleStopSpeaking}
            className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-300 font-semibold tracking-wide active:scale-[0.98] transition-transform animate-fade-in"
          >
            <Square className="w-5 h-5 fill-current" />
            <span>STOP SPEAKING</span>
          </button>
        ) : showMicButton ? (
          <button
            onClick={handleMicTap}
            disabled={!supported}
            className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-semibold tracking-wide transition-all active:scale-[0.98] ${
              listening
                ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 animate-pulse-glow'
                : 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/15'
            } ${!supported ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <Mic className={`w-6 h-6 ${listening ? 'animate-pulse' : ''}`} />
            <span>{listening ? 'LISTENING…' : 'TAP TO SPEAK'}</span>
          </button>
        ) : (
          <div className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-slate-800/30 border border-slate-700/40 text-slate-500 font-medium tracking-wide">
            <span className="text-sm">{orbState === 'processing' ? 'PROCESSING…' : ''}</span>
          </div>
        )}
        {!supported && (
          <p className="text-center text-[10px] text-slate-600 mt-2">
            Voice input not supported in this browser. Try Chrome.
          </p>
        )}
      </div>
    </div>
  );
}
