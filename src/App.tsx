import { useState, useEffect, useCallback } from 'react';
import { Mic, LayoutDashboard } from 'lucide-react';
import NEXAAssistant from '@/components/NEXAAssistant';
import Dashboard from '@/components/Dashboard';
import { Task } from '@/lib/supabase';
import { fetchTasks } from '@/lib/tasks';

type View = 'nexa' | 'dashboard';

export default function App() {
  const [view, setView] = useState<View>('nexa');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    try {
      const data = await fetchTasks();
      setTasks(data);
      setError(null);
    } catch (err) {
      setError('Failed to load tasks. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  return (
    <div className="fixed inset-0 flex flex-col bg-nexa-bg overflow-hidden">
      {/* Ambient glow background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-cyan-500/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[300px] bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      {/* Content */}
      <div className="relative flex-1 min-h-0 z-10">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full border-2 border-cyan-500/30 border-t-cyan-400 animate-spin" />
              <p className="text-sm text-slate-500 tracking-wide">Initializing NEXA…</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full px-6">
            <div className="text-center">
              <p className="text-red-300 text-sm mb-3">{error}</p>
              <button
                onClick={loadTasks}
                className="px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-sm font-medium"
              >
                Retry
              </button>
            </div>
          </div>
        ) : view === 'nexa' ? (
          <NEXAAssistant tasks={tasks} />
        ) : (
          <Dashboard tasks={tasks} onTasksChanged={loadTasks} />
        )}
      </div>

      {/* View switcher */}
      {!loading && !error && (
        <div className="relative z-20 flex-shrink-0 pb-3 pt-1 px-4">
          <div className="flex gap-1 p-1 rounded-2xl bg-slate-800/40 border border-slate-700/40 backdrop-blur-sm">
            <button
              onClick={() => setView('nexa')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                view === 'nexa'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-500'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>NEXA</span>
            </button>
            <button
              onClick={() => setView('dashboard')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
                view === 'dashboard'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-500'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
