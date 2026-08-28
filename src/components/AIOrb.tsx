export type OrbState = 'idle' | 'listening' | 'processing' | 'speaking';

interface AIOrbProps {
  state: OrbState;
}

const stateConfig: Record<OrbState, { label: string; color: string; ringColor: string; animClass: string }> = {
  idle: {
    label: 'READY',
    color: 'from-cyan-500/30 to-blue-600/20',
    ringColor: 'border-cyan-400/40',
    animClass: 'animate-orb-idle',
  },
  listening: {
    label: 'LISTENING',
    color: 'from-cyan-400/50 to-blue-500/40',
    ringColor: 'border-cyan-300/70',
    animClass: 'animate-orb-listening',
  },
  processing: {
    label: 'PROCESSING',
    color: 'from-blue-500/50 to-indigo-500/40',
    ringColor: 'border-blue-400/70',
    animClass: 'animate-orb-processing',
  },
  speaking: {
    label: 'SPEAKING',
    color: 'from-cyan-300/50 to-teal-400/40',
    ringColor: 'border-teal-300/70',
    animClass: 'animate-orb-speaking',
  },
};

export default function AIOrb({ state }: AIOrbProps) {
  const config = stateConfig[state];

  return (
    <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72">
      {/* Outer rotating ring */}
      <div
        className={`absolute inset-0 rounded-full border-2 ${config.ringColor} ${state === 'processing' ? 'animate-spin-slow' : 'animate-spin-very-slow'}`}
        style={{ borderTopColor: 'transparent', borderBottomColor: 'transparent' }}
      />

      {/* Middle ring */}
      <div
        className={`absolute inset-6 rounded-full border ${config.ringColor} ${state === 'listening' || state === 'speaking' ? 'animate-spin-reverse-slow' : ''}`}
        style={{ borderLeftColor: 'transparent', borderRightColor: 'transparent' }}
      />

      {/* Inner glow ring */}
      <div className={`absolute inset-12 rounded-full border ${config.ringColor} opacity-60`} />

      {/* Core orb */}
      <div className={`relative w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br ${config.color} ${config.animClass} backdrop-blur-sm`}>
        {/* Inner core */}
        <div className="absolute inset-4 rounded-full bg-gradient-to-br from-cyan-300/20 to-blue-500/10 animate-orb-pulse">
          <div className="absolute inset-8 rounded-full bg-gradient-to-br from-white/10 to-cyan-200/5" />
        </div>

        {/* Highlight */}
        <div className="absolute top-6 left-8 w-12 h-12 rounded-full bg-white/20 blur-xl" />
      </div>

      {/* State label */}
      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
        <span className={`text-xs font-semibold tracking-[0.3em] ${state === 'idle' ? 'text-cyan-300/80' : 'text-cyan-300'}`}>
          {config.label}
        </span>
      </div>
    </div>
  );
}
