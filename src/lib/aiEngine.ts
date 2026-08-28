import { Task } from './supabase';

export interface AIContext {
  lastTopicTask?: Task;
  lastTopicOrg?: string;
}

export interface AIResult {
  text: string;
  contextUpdate: Partial<AIContext>;
}

const STATUS_SYNONYMS: Record<string, string[]> = {
  'In Progress': ['in progress', 'progress', 'ongoing', 'working', 'active'],
  'Not Started': ['not started', 'not begun', 'unstarted', 'haven\'t started', 'yet to start'],
  'Waiting': ['waiting', 'wait', 'on hold', 'paused'],
  'Blocked': ['blocked', 'stuck', 'blocked', 'halted', 'can\'t proceed', 'impeded'],
  'Pending Review': ['pending review', 'review', 'under review', 'awaiting review'],
  'Completed': ['completed', 'done', 'finished', 'complete'],
};

const PRIORITY_SYNONYMS: Record<string, string[]> = {
  'Critical': ['critical', 'urgent', 'emergency', 'highest'],
  'High': ['high', 'important'],
  'Medium': ['medium', 'moderate', 'normal'],
  'Low': ['low', 'minor'],
};

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

function containsAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w));
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'No deadline set';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function overallProgress(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  return Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length);
}

function findTaskByName(tasks: Task[], query: string): Task | undefined {
  const q = normalize(query);
  return tasks.find(
    (t) =>
      normalize(t.task_item).includes(q) ||
      normalize(t.client_product).includes(q) ||
      normalize(t.category).includes(q),
  );
}

export function isDBQuery(text: string): boolean {
  const q = normalize(text);
  const dbKeywords = [
    'task', 'work', 'progress', 'status', 'priority', 'deadline', 'due',
    'blocked', 'stuck', 'waiting', 'review', 'started', 'completed',
    'aspire', 'venus', 'client', 'product', 'overview', 'attention',
    'urgent', 'focus', 'prioritize', 'organization', 'category',
    'in progress', 'not started', 'pending', 'next', 'today',
  ];
  return dbKeywords.some((kw) => q.includes(kw));
}

export async function processQuery(
  rawInput: string,
  tasks: Task[],
  ctx: AIContext,
): Promise<AIResult> {
  const q = normalize(rawInput);

  // ---- Greeting / small talk ----
  if (/^(hi|hello|hey|yo|sup|good morning|good evening|good afternoon)\b/.test(q)) {
    return { text: 'Hello. How can I help you with your work today?', contextUpdate: {} };
  }
  if (q.includes('what can you do') || q.includes('help me') || q.includes('who are you') || q.includes('what are you')) {
    return {
      text: 'I\'m NEXA, your AI work assistant. I can answer questions about your tasks, track progress, flag blocked work, help you prioritize, and manage your work database. You can also use the dashboard to view and edit tasks directly. Just ask me anything.',
      contextUpdate: {},
    };
  }
  if (q.includes('bored') || q.includes('how are you')) {
    return { text: 'I\'m operating at full capacity and ready to help. Want me to check on your work tasks?', contextUpdate: {} };
  }

  // ---- Calculations ----
  const calcMatch = q.match(/(\d+(?:\.\d+)?)\s*(plus|minus|times|multiplied by|x|divided by|over|\+|-|\*|\/)\s*(\d+(?:\.\d+)?)/);
  if (calcMatch) {
    const a = parseFloat(calcMatch[1]);
    const b = parseFloat(calcMatch[3]);
    let result: number;
    const op = calcMatch[2];
    if (op === 'plus' || op === '+') result = a + b;
    else if (op === 'minus' || op === '-') result = a - b;
    else if (op === 'times' || op === 'multiplied by' || op === 'x' || op === '*') result = a * b;
    else result = b !== 0 ? a / b : NaN;
    if (Number.isNaN(result)) return { text: 'I can\'t divide by zero.', contextUpdate: {} };
    const opWord = op === 'plus' ? '+' : op === 'minus' ? '-' : op === 'times' || op === 'multiplied by' || op === 'x' || op === '*' ? '×' : '÷';
    return { text: `${a} ${opWord} ${b} = ${result}`, contextUpdate: {} };
  }

  // ---- Follow-up: "it" / "that" referring to last task ----
  const isFollowUp = /\b(it|that|this|the task|the one)\b/.test(q);
  const pronounTask = isFollowUp ? ctx.lastTopicTask : undefined;

  // ---- Follow-up: progress of last task ----
  if (pronounTask && (q.includes('progress') || q.includes('how far') || q.includes('how much'))) {
    return {
      text: `${pronounTask.task_item} is at ${pronounTask.progress}% progress. ${pronounTask.notes}`.trim(),
      contextUpdate: {},
    };
  }

  // ---- Follow-up: deadline of last task ----
  if (pronounTask && (q.includes('due') || q.includes('deadline') || q.includes('when'))) {
    return {
      text: `${pronounTask.task_item} is due on ${formatDate(pronounTask.deadline)}.`,
      contextUpdate: {},
    };
  }

  // ---- Follow-up: status of last task ----
  if (pronounTask && q.includes('status')) {
    return {
      text: `${pronounTask.task_item} is currently ${pronounTask.status} with ${pronounTask.progress}% progress.`,
      contextUpdate: {},
    };
  }

  // ---- Follow-up: why is it blocked ----
  if (pronounTask && (q.includes('why') || q.includes('reason') || q.includes('blocked'))) {
    if (pronounTask.status === 'Blocked') {
      return { text: `${pronounTask.task_item} is blocked. ${pronounTask.notes}`, contextUpdate: {} };
    }
    return { text: `${pronounTask.task_item} is not blocked — it\'s currently ${pronounTask.status}.`, contextUpdate: {} };
  }

  // ---- Specific task name search ----
  const namedTask = findTaskByName(tasks, rawInput);
  if (namedTask && (q.includes('status') || q.includes('progress') || q.includes('how') || q.includes('about') || q.includes('tell me') || q.includes('what'))) {
    return {
      text: `${namedTask.task_item} for ${namedTask.organization} (${namedTask.client_product}) is ${namedTask.status}, at ${namedTask.progress}% progress. Priority: ${namedTask.priority}. Due ${formatDate(namedTask.deadline)}. ${namedTask.notes}`.trim(),
      contextUpdate: { lastTopicTask: namedTask, lastTopicOrg: namedTask.organization },
    };
  }

  // ---- Overall overview / progress ----
  if (q.includes('overview') || q.includes('summary') || (q.includes('how') && q.includes('work') && q.includes('going')) || q.includes('overall progress') || q.includes('how is my work')) {
    const total = tasks.length;
    const byStatus = groupByStatus(tasks);
    const avg = overallProgress(tasks);
    const lines = [`You have ${total} tasks across ${new Set(tasks.map((t) => t.organization)).size} organizations. Overall progress is ${avg}%.`];
    for (const [status, items] of Object.entries(byStatus)) {
      lines.push(`${status}: ${items.length}`);
    }
    return { text: lines.join(' '), contextUpdate: {} };
  }

  // ---- What needs attention / focus / prioritize ----
  if (q.includes('attention') || q.includes('focus') || q.includes('prioritize') || q.includes('what should i') || q.includes('next') || q.includes('today') || q.includes('what should i do')) {
    const blocked = tasks.filter((t) => t.status === 'Blocked');
    const critical = tasks.filter((t) => t.priority === 'Critical' && t.status !== 'Completed');
    const highNotStarted = tasks.filter((t) => t.priority === 'High' && t.status === 'Not Started');
    const soon = tasks
      .filter((t) => t.status !== 'Completed')
      .map((t) => ({ t, d: daysUntil(t.deadline) }))
      .filter((x) => x.d !== null && x.d <= 7)
      .sort((a, b) => (a.d! - b.d!));

    const lines: string[] = [];
    if (critical.length > 0) lines.push(`Critical priority: ${critical.map((t) => t.task_item).join(', ')}.`);
    if (blocked.length > 0) lines.push(`Blocked and needing attention: ${blocked.map((t) => t.task_item).join(', ')}.`);
    if (highNotStarted.length > 0) lines.push(`High priority not yet started: ${highNotStarted.map((t) => t.task_item).join(', ')}.`);
    if (soon.length > 0) lines.push(`Due soon: ${soon.map((x) => `${x.t.task_item} (${x.d === 0 ? 'today' : x.d! < 0 ? `${Math.abs(x.d!)} days overdue` : `in ${x.d} days`})`).join(', ')}.`);
    if (lines.length === 0) lines.push('Everything is on track. No urgent items right now.');
    return { text: lines.join(' '), contextUpdate: {} };
  }

  // ---- Status-based queries ----
  for (const [status, synonyms] of Object.entries(STATUS_SYNONYMS)) {
    if (containsAny(q, synonyms)) {
      const filtered = tasks.filter((t) => t.status === status);
      if (filtered.length === 0) return { text: `You have no tasks that are ${status.toLowerCase()}.`, contextUpdate: {} };
      const lines = filtered.map((t) => `${t.task_item} (${t.organization}, ${t.progress}%${t.priority !== 'Medium' ? `, ${t.priority}` : ''})`);
      const task = filtered[0];
      return {
        text: `${filtered.length} task${filtered.length > 1 ? 's' : ''} ${status.toLowerCase()}: ${lines.join('; ')}.`,
        contextUpdate: { lastTopicTask: task, lastTopicOrg: task.organization },
      };
    }
  }

  // ---- Priority-based queries ----
  for (const [priority, synonyms] of Object.entries(PRIORITY_SYNONYMS)) {
    if (containsAny(q, synonyms)) {
      const filtered = tasks.filter((t) => t.priority === priority && t.status !== 'Completed');
      if (filtered.length === 0) return { text: `You have no active ${priority.toLowerCase()} priority tasks.`, contextUpdate: {} };
      const lines = filtered.map((t) => `${t.task_item} (${t.organization}, ${t.status}, ${t.progress}%)`);
      const task = filtered[0];
      return {
        text: `${filtered.length} ${priority.toLowerCase()} priority task${filtered.length > 1 ? 's' : ''}: ${lines.join('; ')}.`,
        contextUpdate: { lastTopicTask: task, lastTopicOrg: task.organization },
      };
    }
  }

  // ---- Deadlines / due next ----
  if (q.includes('deadline') || q.includes('due next') || q.includes('what\'s due') || q.includes('upcoming')) {
    const upcoming = tasks
      .filter((t) => t.status !== 'Completed' && t.deadline)
      .map((t) => ({ t, d: daysUntil(t.deadline) }))
      .sort((a, b) => (a.d! - b.d!))
      .slice(0, 5);
    if (upcoming.length === 0) return { text: 'No upcoming deadlines.', contextUpdate: {} };
    const lines = upcoming.map((x) => `${x.t.task_item} — ${x.d === 0 ? 'today' : x.d! < 0 ? `${Math.abs(x.d!)} days overdue` : `in ${x.d} days (${formatDate(x.t.deadline)})`}`);
    return { text: `Upcoming deadlines: ${lines.join('; ')}.`, contextUpdate: { lastTopicTask: upcoming[0].t } };
  }

  // ---- Organization-specific ----
  let orgMatch: string | undefined;
  if (q.includes('aspire')) orgMatch = 'Aspire Systems';
  else if (q.includes('venus')) orgMatch = 'Venus';

  if (orgMatch) {
    const orgTasks = tasks.filter((t) => t.organization === orgMatch);
    if (orgTasks.length === 0) return { text: `No tasks found for ${orgMatch}.`, contextUpdate: { lastTopicOrg: orgMatch } };
    const avg = overallProgress(orgTasks);
    const byStatus = groupByStatus(orgTasks);
    const statusLines = Object.entries(byStatus).map(([s, items]) => `${s}: ${items.length}`).join(', ');
    const taskList = orgTasks.map((t) => `${t.task_item} (${t.status}, ${t.progress}%)`).join('; ');
    return {
      text: `${orgMatch} has ${orgTasks.length} tasks, averaging ${avg}% progress. ${statusLines}. Tasks: ${taskList}.`,
      contextUpdate: { lastTopicOrg: orgMatch },
    };
  }

  // ---- Which org needs more attention ----
  if (q.includes('which organization') || q.includes('needs more attention') || q.includes('workload')) {
    const orgs = [...new Set(tasks.map((t) => t.organization))];
    const stats = orgs.map((org) => {
      const ot = tasks.filter((t) => t.organization === org);
      const blocked = ot.filter((t) => t.status === 'Blocked').length;
      const notStarted = ot.filter((t) => t.status === 'Not Started').length;
      const avg = overallProgress(ot);
      return { org, blocked, notStarted, avg, count: ot.length };
    });
    stats.sort((a, b) => b.blocked - a.blocked || b.notStarted - a.notStarted || a.avg - b.avg);
    const top = stats[0];
    return {
      text: `${top.org} needs the most attention with ${top.blocked} blocked and ${top.notStarted} not started out of ${top.count} tasks, averaging ${top.avg}% progress.`,
      contextUpdate: { lastTopicOrg: top.org },
    };
  }

  // ---- How many tasks in progress ----
  if (q.includes('how many') && (q.includes('progress') || q.includes('task'))) {
    const inProg = tasks.filter((t) => t.status === 'In Progress').length;
    return { text: `You have ${inProg} task${inProg !== 1 ? 's' : ''} in progress, out of ${tasks.length} total.`, contextUpdate: {} };
  }

  // ---- Notes / risks ----
  if (q.includes('notes') || q.includes('risk') || q.includes('detail')) {
    const lines = tasks.filter((t) => t.notes).map((t) => `${t.task_item}: ${t.notes}`);
    return { text: lines.join(' ') || 'No notes available.', contextUpdate: {} };
  }

  // ---- List all tasks ----
  if (q.includes('all task') || q.includes('list all') || q.includes('everything')) {
    const lines = tasks.map((t) => `${t.task_item} (${t.organization}, ${t.status}, ${t.progress}%)`);
    return { text: `Here are all ${tasks.length} tasks: ${lines.join('; ')}.`, contextUpdate: {} };
  }

  // ---- Fallback: if it looked like a DB query, give a smart summary ----
  if (isDBQuery(rawInput)) {
    const avg = overallProgress(tasks);
    return {
      text: `You have ${tasks.length} tasks with an overall progress of ${avg}%. You can ask me about specific tasks, statuses, priorities, deadlines, or organizations like Aspire Systems or Venus.`,
      contextUpdate: {},
    };
  }

  // ---- General fallback ----
  return {
    text: 'I can help you with your work tasks. Try asking about your progress, blocked items, priorities, deadlines, or what needs your attention.',
    contextUpdate: {},
  };
}

function groupByStatus(tasks: Task[]): Record<string, Task[]> {
  return tasks.reduce((acc, t) => {
    (acc[t.status] = acc[t.status] || []).push(t);
    return acc;
  }, {} as Record<string, Task[]>);
}
