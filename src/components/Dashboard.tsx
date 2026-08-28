import { useState, useMemo } from 'react';
import {
  Plus, Search, X, Trash2, Pencil, ChevronRight, Filter,
} from 'lucide-react';
import { Task, TaskInput } from '@/lib/supabase';
import { createTask, updateTask, deleteTask } from '@/lib/tasks';

interface DashboardProps {
  tasks: Task[];
  onTasksChanged: () => void;
}

const STATUSES = ['Not Started', 'In Progress', 'Waiting', 'Blocked', 'Pending Review', 'Completed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const ORGS = ['Aspire Systems', 'Venus'];

const statusColors: Record<string, string> = {
  'Not Started': 'text-slate-400 bg-slate-500/10 border-slate-500/30',
  'In Progress': 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
  'Waiting': 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  'Blocked': 'text-red-300 bg-red-500/10 border-red-500/30',
  'Pending Review': 'text-purple-300 bg-purple-500/10 border-purple-500/30',
  'Completed': 'text-green-300 bg-green-500/10 border-green-500/30',
};

const priorityColors: Record<string, string> = {
  'Low': 'text-slate-400',
  'Medium': 'text-blue-300',
  'High': 'text-orange-300',
  'Critical': 'text-red-400',
};

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export default function Dashboard({ tasks, onTasksChanged }: DashboardProps) {
  const [filterOrg, setFilterOrg] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filterOrg !== 'All' && t.organization !== filterOrg) return false;
      if (filterStatus !== 'All' && t.status !== filterStatus) return false;
      if (filterPriority !== 'All' && t.priority !== filterPriority) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          t.task_item.toLowerCase().includes(q) ||
          t.client_product.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, filterOrg, filterStatus, filterPriority, search]);

  const summary = useMemo(() => {
    const total = tasks.length;
    const byStatus = STATUSES.reduce((acc, s) => {
      acc[s] = tasks.filter((t) => t.status === s).length;
      return acc;
    }, {} as Record<string, number>);
    const avgProgress = total > 0 ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / total) : 0;
    return { total, byStatus, avgProgress };
  }, [tasks]);

  const hasActiveFilters = filterOrg !== 'All' || filterStatus !== 'All' || filterPriority !== 'All';

  const clearFilters = () => {
    setFilterOrg('All');
    setFilterStatus('All');
    setFilterPriority('All');
    setSearch('');
  };

  const handleSave = async (input: TaskInput, id?: string) => {
    if (id) {
      await updateTask(id, input);
    } else {
      await createTask(input);
    }
    setEditingTask(null);
    setIsAdding(false);
    setSelectedTask(null);
    onTasksChanged();
  };

  const handleDelete = async (id: string) => {
    await deleteTask(id);
    setSelectedTask(null);
    onTasksChanged();
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex-shrink-0 px-4 pt-5 pb-3">
        <h2 className="text-xl font-bold text-slate-100 tracking-wide">Work Dashboard</h2>
        <p className="text-xs text-slate-500 mt-0.5">{summary.total} tasks · {summary.avgProgress}% overall progress</p>
      </div>

      {/* Summary cards */}
      <div className="flex-shrink-0 px-4 pb-3">
        <div className="grid grid-cols-3 gap-2">
          <SummaryCard label="Total" value={summary.total} color="text-slate-200" />
          <SummaryCard label="In Progress" value={summary.byStatus['In Progress']} color="text-cyan-300" />
          <SummaryCard label="Blocked" value={summary.byStatus['Blocked']} color="text-red-300" />
          <SummaryCard label="Not Started" value={summary.byStatus['Not Started']} color="text-slate-400" />
          <SummaryCard label="Waiting" value={summary.byStatus['Waiting']} color="text-amber-300" />
          <SummaryCard label="Pending Review" value={summary.byStatus['Pending Review']} color="text-purple-300" />
        </div>

        {/* Overall progress bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] tracking-widest text-slate-500 font-semibold">OVERALL PROGRESS</span>
            <span className="text-xs text-cyan-300 font-bold">{summary.avgProgress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
              style={{ width: `${summary.avgProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Search + filter toggle */}
      <div className="flex-shrink-0 px-4 pb-2 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks…"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800/40 border border-slate-700/50 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>
        <button
          onClick={() => setShowFilters((v) => !v)}
          className={`flex items-center justify-center w-10 h-10 rounded-xl border transition-colors ${
            showFilters || hasActiveFilters
              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
              : 'bg-slate-800/40 border-slate-700/50 text-slate-400'
          }`}
        >
          <Filter className="w-4 h-4" />
        </button>
        <button
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="flex-shrink-0 px-4 pb-3 animate-slide-up">
          <div className="space-y-3 p-3 rounded-xl bg-slate-800/30 border border-slate-700/40">
            <FilterRow label="Organization" value={filterOrg} options={['All', ...ORGS]} onChange={setFilterOrg} />
            <FilterRow label="Status" value={filterStatus} options={['All', ...STATUSES]} onChange={setFilterStatus} />
            <FilterRow label="Priority" value={filterPriority} options={['All', ...PRIORITIES]} onChange={setFilterPriority} />
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
              >
                <X className="w-3 h-3" /> Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Task list */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide px-4 pb-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 text-sm">
            <p>No tasks found.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((task) => {
              const d = daysUntil(task.deadline);
              return (
                <button
                  key={task.id}
                  onClick={() => setSelectedTask(task)}
                  className="w-full text-left p-3 rounded-xl bg-slate-800/30 border border-slate-700/40 hover:border-cyan-500/30 hover:bg-slate-800/50 transition-colors active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-100 truncate">{task.task_item}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{task.organization} · {task.client_product}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 flex-shrink-0 mt-1" />
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${statusColors[task.status] || 'text-slate-400 bg-slate-500/10 border-slate-500/30'}`}>
                      {task.status}
                    </span>
                    <span className={`text-[10px] font-semibold ${priorityColors[task.priority] || 'text-slate-400'}`}>
                      {task.priority}
                    </span>
                    <span className={`text-[10px] ${d === null ? 'text-slate-600' : d < 0 ? 'text-red-400' : d <= 7 ? 'text-amber-400' : 'text-slate-500'}`}>
                      {formatDate(task.deadline)}
                    </span>
                  </div>
                  {/* Mini progress bar */}
                  <div className="mt-2 h-1 rounded-full bg-slate-700/40 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500/70 to-blue-500/70"
                      style={{ width: `${task.progress}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Task detail modal */}
      {selectedTask && !editingTask && !isAdding && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onEdit={() => setEditingTask(selectedTask)}
          onDelete={() => handleDelete(selectedTask.id)}
        />
      )}

      {/* Edit modal */}
      {editingTask && !isAdding && (
        <TaskFormModal
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={(input) => handleSave(input, editingTask.id)}
        />
      )}

      {/* Add modal */}
      {isAdding && (
        <TaskFormModal
          onClose={() => setIsAdding(false)}
          onSave={(input) => handleSave(input)}
        />
      )}
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="p-2.5 rounded-xl bg-slate-800/30 border border-slate-700/40 text-center">
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-[9px] tracking-wide text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}

function FilterRow({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1.5">{label.toUpperCase()}</p>
      <div className="flex gap-1.5 flex-wrap">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
              value === opt
                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                : 'bg-slate-800/30 border-slate-700/40 text-slate-400'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function TaskDetailModal({ task, onClose, onEdit, onDelete }: {
  task: Task;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const d = daysUntil(task.deadline);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div
        className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto scrollbar-hide rounded-t-2xl sm:rounded-2xl bg-nexa-panel border border-nexa-border p-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-100 pr-4">{task.task_item}</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <DetailRow label="Organization" value={task.organization} />
          <DetailRow label="Category" value={task.category} />
          <DetailRow label="Client / Product" value={task.client_product} />
          <div className="flex gap-3">
            <div className="flex-1">
              <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">STATUS</p>
              <span className={`inline-block text-xs px-2.5 py-1 rounded-full border ${statusColors[task.status]}`}>
                {task.status}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">PRIORITY</p>
              <span className={`text-sm font-semibold ${priorityColors[task.priority]}`}>{task.priority}</span>
            </div>
          </div>
          <div>
            <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">DEADLINE</p>
            <p className="text-sm text-slate-200">
              {formatDate(task.deadline)}
              {d !== null && (
                <span className={`ml-2 text-xs ${d < 0 ? 'text-red-400' : d <= 7 ? 'text-amber-400' : 'text-slate-500'}`}>
                  {d < 0 ? `${Math.abs(d)} days overdue` : d === 0 ? 'due today' : `in ${d} days`}
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">PROGRESS</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-slate-700/40 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500" style={{ width: `${task.progress}%` }} />
              </div>
              <span className="text-sm font-bold text-cyan-300">{task.progress}%</span>
            </div>
          </div>
          {task.notes && (
            <div>
              <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">NOTES</p>
              <p className="text-sm text-slate-300 leading-relaxed">{task.notes}</p>
            </div>
          )}
          <DetailRow label="Last Updated" value={new Date(task.last_updated).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })} />
        </div>

        <div className="flex gap-2 mt-5">
          <button
            onClick={onEdit}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-sm font-medium active:scale-95 transition-transform"
          >
            <Pencil className="w-4 h-4" /> Edit
          </button>
          <button
            onClick={onDelete}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm font-medium active:scale-95 transition-transform"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">{label.toUpperCase()}</p>
      <p className="text-sm text-slate-200">{value || '—'}</p>
    </div>
  );
}

function TaskFormModal({ task, onClose, onSave }: {
  task?: Task;
  onClose: () => void;
  onSave: (input: TaskInput) => void;
}) {
  const [form, setForm] = useState<TaskInput>({
    organization: task?.organization || 'Aspire Systems',
    category: task?.category || '',
    task_item: task?.task_item || '',
    client_product: task?.client_product || '',
    status: task?.status || 'Not Started',
    priority: task?.priority || 'Medium',
    deadline: task?.deadline || '',
    progress: task?.progress ?? 0,
    notes: task?.notes || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.task_item.trim()) return;
    onSave({
      ...form,
      deadline: form.deadline || null,
      progress: Number(form.progress),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md max-h-[85vh] overflow-y-auto scrollbar-hide rounded-t-2xl sm:rounded-2xl bg-nexa-panel border border-nexa-border p-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-100">{task ? 'Edit Task' : 'New Task'}</h3>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <FormField label="Task / Work Item" required>
            <input
              value={form.task_item}
              onChange={(e) => setForm({ ...form, task_item: e.target.value })}
              className="form-input"
              placeholder="Enter task name"
              required
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Organization">
              <select value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="form-input">
                {ORGS.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </FormField>
            <FormField label="Category">
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="form-input" placeholder="Category" />
            </FormField>
          </div>

          <FormField label="Client / Product">
            <input value={form.client_product} onChange={(e) => setForm({ ...form, client_product: e.target.value })} className="form-input" placeholder="Client or product" />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="form-input">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Priority">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="form-input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Deadline">
              <input type="date" value={form.deadline || ''} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="form-input" />
            </FormField>
            <FormField label={`Progress: ${form.progress}%`}>
              <input
                type="range"
                min="0"
                max="100"
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
                className="w-full accent-cyan-500 mt-2"
              />
            </FormField>
          </div>

          <FormField label="Notes">
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="form-input min-h-[80px] resize-none"
              placeholder="Add notes…"
            />
          </FormField>
        </div>

        <div className="flex gap-2 mt-5">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700/50 text-slate-300 text-sm font-medium">
            Cancel
          </button>
          <button type="submit" className="flex-1 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/50 text-cyan-200 text-sm font-semibold active:scale-95 transition-transform">
            {task ? 'Save Changes' : 'Add Task'}
          </button>
        </div>

        <style>{`
          .form-input {
            width: 100%;
            padding: 0.5rem 0.75rem;
            border-radius: 0.75rem;
            background: rgba(15, 23, 42, 0.4);
            border: 1px solid rgba(51, 65, 85, 0.5);
            color: #e2e8f0;
            font-size: 0.875rem;
            outline: none;
          }
          .form-input:focus {
            border-color: rgba(0, 212, 255, 0.5);
          }
          .form-input::placeholder {
            color: #64748b;
          }
        `}</style>
      </form>
    </div>
  );
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] tracking-widest text-slate-500 font-semibold mb-1">
        {label.toUpperCase()}{required && <span className="text-red-400"> *</span>}
      </p>
      {children}
    </div>
  );
}
