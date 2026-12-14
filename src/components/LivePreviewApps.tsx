import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Edit3,
  Eye,
  RefreshCw,
  CheckSquare,
  Square,
  LogOut,
  ShoppingCart,
  BookOpen,
  X,
  Send,
  Bot,
  Upload,
  Download,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';

export interface SandboxRequestFn {
  (
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
    headers?: Record<string, string>
  ): Promise<{
    status: number;
    data: unknown;
    latencyMs: number;
    contentType?: string;
    blobUrl?: string;
    textPreview?: string;
    headers?: Record<string, string>;
    sizeBytes?: number;
  }>;
}

interface PreviewAppProps {
  serverRunning: boolean;
  onStartServer: () => void;
  sendRequest: SandboxRequestFn;
}

function OfflineBanner({
  serverRunning,
  onStartServer,
}: {
  serverRunning: boolean;
  onStartServer: () => void;
}) {
  if (serverRunning) return null;
  return (
    <div
      className="p-3 rounded-lg border flex items-center justify-between gap-3 text-xs"
      style={{
        backgroundColor: 'var(--warning-soft)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      <div>
        <div className="font-semibold">Backend server offline (:8080)</div>
        <div style={{ color: 'var(--text-secondary)' }}>
          Start your Spring Boot backend so this UI can send real HTTP requests.
        </div>
      </div>
      <button
        type="button"
        onClick={onStartServer}
        className="px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
      >
        Start Backend
      </button>
    </div>
  );
}

// ==================== 1. STUDENT MANAGEMENT APP ====================
interface StudentRecord {
  id: number;
  name: string;
  email: string;
  major: string;
  gpa?: number;
}

export const StudentManagementApp: React.FC<PreviewAppProps> = ({
  serverRunning,
  onStartServer,
  sendRequest,
}) => {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [major, setMajor] = useState('');
  const [gpa, setGpa] = useState('3.8');
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [selected, setSelected] = useState<StudentRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStudents = useCallback(
    async (q = search) => {
      if (!serverRunning) return;
      setLoading(true);
      setErrorMsg(null);
      const url = q.trim()
        ? `/api/students?q=${encodeURIComponent(q.trim())}`
        : '/api/students';
      const res = await sendRequest('GET', url);
      setLoading(false);
      if (res.status >= 200 && res.status < 300 && Array.isArray(res.data)) {
        setStudents(res.data as StudentRecord[]);
      } else {
        setErrorMsg(`GET ${url} returned HTTP ${res.status}`);
      }
    },
    [serverRunning, search, sendRequest]
  );

  useEffect(() => {
    if (serverRunning) {
      fetchStudents('');
    }
  }, [serverRunning]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await sendRequest('POST', '/api/students', {
      name,
      email,
      major,
      gpa: parseFloat(gpa) || 3.5,
    });
    if (res.status >= 200 && res.status < 300) {
      setName('');
      setEmail('');
      setMajor('');
      await fetchStudents();
    } else {
      const errObj = res.data as { message?: string; errors?: string[]; error?: string };
      setErrorMsg(
        errObj?.errors?.join(', ') ||
          errObj?.message ||
          errObj?.error ||
          `POST /api/students failed (${res.status})`
      );
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErrorMsg(null);
    const res = await sendRequest('PUT', `/api/students/${editing.id}`, editing);
    if (res.status >= 200 && res.status < 300) {
      setEditing(null);
      await fetchStudents();
    } else {
      setErrorMsg(`PUT /api/students/${editing.id} returned HTTP ${res.status}`);
    }
  };

  const handleDelete = async (id: number) => {
    setErrorMsg(null);
    const res = await sendRequest('DELETE', `/api/students/${id}`);
    if (res.status >= 200 && res.status < 300) {
      if (selected?.id === id) setSelected(null);
      await fetchStudents();
    } else {
      setErrorMsg(`DELETE /api/students/${id} returned HTTP ${res.status}`);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />

      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">Campus Student Directory</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            Live frontend connected to <span className="font-mono">/api/students</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchStudents()}
          disabled={!serverRunning || loading}
          className="px-2.5 py-1.5 rounded-md border flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {errorMsg && (
        <div
          className="p-2.5 rounded-lg border font-mono text-[11.5px]"
          style={{
            backgroundColor: 'var(--error-soft)',
            borderColor: 'var(--error)',
            color: 'var(--error)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Registration Form */}
      <form
        onSubmit={handleRegister}
        className="p-3 rounded-lg border space-y-2.5"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="font-semibold">Register Student</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="px-2.5 py-1.5 rounded-md border outline-none text-xs"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="px-2.5 py-1.5 rounded-md border outline-none text-xs"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
          <input
            type="text"
            placeholder="Major (e.g. Computer Science)"
            value={major}
            onChange={(e) => setMajor(e.target.value)}
            required
            className="px-2.5 py-1.5 rounded-md border outline-none text-xs"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
          <input
            type="number"
            step="0.01"
            min="0"
            max="4"
            placeholder="GPA"
            value={gpa}
            onChange={(e) => setGpa(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border outline-none text-xs font-mono"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
        <button
          type="submit"
          className="px-3 py-1.5 rounded-md font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register Student</span>
        </button>
      </form>

      {/* Search Bar */}
      <div className="flex gap-2">
        <div
          className="flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-md border"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <Search className="w-3.5 h-3.5 opacity-60" />
          <input
            type="text"
            placeholder="Search students via GET /api/students?q=..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent outline-none text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => fetchStudents(search)}
          disabled={!serverRunning}
          className="px-3 py-1.5 rounded-md border font-medium cursor-pointer disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          Search
        </button>
      </div>

      {/* Edit Form if active */}
      {editing && (
        <form
          onSubmit={handleUpdate}
          className="p-3 rounded-lg border space-y-2"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
          }}
        >
          <div className="flex items-center justify-between font-semibold">
            <span>Edit Student #{editing.id}</span>
            <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="px-2 py-1 rounded border text-xs"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
              }}
            />
            <input
              type="email"
              value={editing.email}
              onChange={(e) => setEditing({ ...editing, email: e.target.value })}
              className="px-2 py-1 rounded border text-xs"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
              }}
            />
            <input
              type="text"
              value={editing.major}
              onChange={(e) => setEditing({ ...editing, major: e.target.value })}
              className="px-2 py-1 rounded border text-xs"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-color)',
              }}
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1 rounded text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            Save Update (PUT)
          </button>
        </form>
      )}

      {/* Student List */}
      <div
        className="rounded-lg border divide-y overflow-hidden"
        style={{ borderColor: 'var(--border-color)' }}
      >
        {students.length === 0 ? (
          <div className="p-5 text-center" style={{ color: 'var(--text-secondary)' }}>
            {serverRunning
              ? 'No students returned by GET /api/students yet.'
              : 'Start your backend to load student records.'}
          </div>
        ) : (
          students.map((st) => (
            <div
              key={st.id}
              className="px-3 py-2.5 flex items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{st.name}</div>
                <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  <span className="font-mono">#{st.id}</span> · {st.email} · {st.major}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="View Details"
                  onClick={() => setSelected(st)}
                  className="p-1.5 rounded hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Edit Student"
                  onClick={() => setEditing(st)}
                  className="p-1.5 rounded hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete Student"
                  onClick={() => handleDelete(st.id)}
                  className="p-1.5 rounded hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--error)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detail Card */}
      {selected && (
        <div
          className="p-3 rounded-lg border space-y-1"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold">Student Detail View</span>
            <button type="button" onClick={() => setSelected(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div>Name: {selected.name}</div>
          <div>Email: {selected.email}</div>
          <div>Major: {selected.major}</div>
          {selected.gpa !== undefined && <div className="font-mono">GPA: {selected.gpa}</div>}
        </div>
      )}
    </div>
  );
};

// ==================== 2. TO-DO APP ====================
export const TodoApp: React.FC<PreviewAppProps> = ({
  serverRunning,
  onStartServer,
  sendRequest,
}) => {
  interface TodoItem {
    id: number;
    title: string;
    completed: boolean;
    priority: string;
  }
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!serverRunning) return;
    const res = await sendRequest('GET', '/api/todos');
    if (res.status === 200 && Array.isArray(res.data)) setTodos(res.data as TodoItem[]);
  }, [serverRunning, sendRequest]);

  useEffect(() => {
    if (serverRunning) load();
  }, [serverRunning]);

  const addTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = await sendRequest('POST', '/api/todos', { title, completed: false, priority });
    if (res.status >= 200 && res.status < 300) {
      setTitle('');
      await load();
    } else {
      setErr(`POST /api/todos returned HTTP ${res.status}`);
    }
  };

  const toggleTodo = async (t: TodoItem) => {
    setErr(null);
    const res = await sendRequest('PUT', `/api/todos/${t.id}`, {
      ...t,
      completed: !t.completed,
    });
    if (res.status >= 200 && res.status < 300) await load();
    else setErr(`PUT /api/todos/${t.id} returned HTTP ${res.status}`);
  };

  const deleteTodo = async (id: number) => {
    setErr(null);
    const res = await sendRequest('DELETE', `/api/todos/${id}`);
    if (res.status >= 200 && res.status < 300) await load();
    else setErr(`DELETE /api/todos/${id} returned HTTP ${res.status}`);
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold">Sprint Task Board</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Connected to /api/todos</p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={!serverRunning}
          className="px-2.5 py-1 rounded border cursor-pointer disabled:opacity-40"
          style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}
        >
          Refresh
        </button>
      </div>
      {err && (
        <div className="p-2 rounded border font-mono" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>
          {err}
        </div>
      )}
      <form onSubmit={addTodo} className="flex gap-2">
        <input
          type="text"
          placeholder="New task title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="flex-1 px-2.5 py-1.5 rounded-md border outline-none"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="px-2 py-1.5 rounded-md border outline-none"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
        >
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>
        <button
          type="submit"
          className="px-3 py-1.5 rounded-md font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          Add
        </button>
      </form>
      <div className="rounded-lg border divide-y" style={{ borderColor: 'var(--border-color)' }}>
        {todos.map((t) => (
          <div key={t.id} className="px-3 py-2 flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)' }}>
            <button type="button" onClick={() => toggleTodo(t)} className="flex items-center gap-2 text-left cursor-pointer">
              {t.completed ? (
                <CheckSquare className="w-4 h-4 shrink-0" style={{ color: 'var(--success)' }} />
              ) : (
                <Square className="w-4 h-4 shrink-0 opacity-60" />
              )}
              <span className={t.completed ? 'line-through opacity-60' : ''}>{t.title}</span>
              <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                {t.priority}
              </span>
            </button>
            <button type="button" onClick={() => deleteTodo(t.id)} className="p-1 cursor-pointer" style={{ color: 'var(--error)' }}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 3. EMPLOYEE MANAGEMENT APP ====================
export const EmployeeApp: React.FC<PreviewAppProps> = ({ serverRunning, onStartServer, sendRequest }) => {
  interface Emp {
    id: number;
    name: string;
    role: string;
    department: string;
    salary: number;
  }
  const [list, setList] = useState<Emp[]>([]);
  const [dept, setDept] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [salary, setSalary] = useState('120000');
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(
    async (d = dept) => {
      if (!serverRunning) return;
      const url = d ? `/api/employees?department=${encodeURIComponent(d)}` : '/api/employees';
      const res = await sendRequest('GET', url);
      if (res.status === 200 && Array.isArray(res.data)) setList(res.data as Emp[]);
    },
    [serverRunning, dept, sendRequest]
  );

  useEffect(() => {
    if (serverRunning) load('');
  }, [serverRunning]);

  const hire = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = await sendRequest('POST', '/api/employees', {
      name,
      role,
      department,
      salary: Number(salary),
    });
    if (res.status >= 200 && res.status < 300) {
      setName('');
      setRole('');
      await load();
    } else {
      setErr(`POST /api/employees returned HTTP ${res.status}`);
    }
  };

  const remove = async (id: number) => {
    const res = await sendRequest('DELETE', `/api/employees/${id}`);
    if (res.status >= 200 && res.status < 300) await load();
    else setErr(`DELETE /api/employees/${id} returned HTTP ${res.status}`);
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Employee Directory</h3>
        <select
          value={dept}
          onChange={(e) => {
            setDept(e.target.value);
            load(e.target.value);
          }}
          className="px-2 py-1 rounded border"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
        >
          <option value="">All Departments</option>
          <option value="Engineering">Engineering</option>
          <option value="Design">Design</option>
          <option value="Operations">Operations</option>
        </select>
      </div>
      {err && <div className="p-2 rounded border font-mono" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>{err}</div>}
      <form onSubmit={hire} className="grid grid-cols-2 gap-2 p-3 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required className="px-2 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <input placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} required className="px-2 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <input placeholder="Department" value={department} onChange={(e) => setDepartment(e.target.value)} required className="px-2 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <input type="number" placeholder="Salary" value={salary} onChange={(e) => setSalary(e.target.value)} required className="px-2 py-1.5 rounded border font-mono" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <button type="submit" className="col-span-2 py-1.5 rounded font-semibold cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}>
          Add Employee
        </button>
      </form>
      <div className="rounded-lg border divide-y" style={{ borderColor: 'var(--border-color)' }}>
        {list.map((emp) => (
          <div key={emp.id} className="px-3 py-2 flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
            <div>
              <div className="font-semibold">{emp.name} · {emp.role}</div>
              <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {emp.department} · ${Number(emp.salary).toLocaleString()}
              </div>
            </div>
            <button type="button" onClick={() => remove(emp.id)} className="p-1 cursor-pointer" style={{ color: 'var(--error)' }}>
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 4. EXPENSE TRACKER APP ====================
export const ExpenseApp: React.FC<PreviewAppProps> = ({ serverRunning, onStartServer, sendRequest }) => {
  interface Exp {
    id: number;
    title: string;
    category: string;
    amount: number;
    date: string;
  }
  const [expenses, setExpenses] = useState<Exp[]>([]);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Infrastructure');
  const [amount, setAmount] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!serverRunning) return;
    const [listRes, sumRes] = await Promise.all([
      sendRequest('GET', '/api/expenses'),
      sendRequest('GET', '/api/expenses/summary'),
    ]);
    if (listRes.status === 200 && Array.isArray(listRes.data)) setExpenses(listRes.data as Exp[]);
    if (sumRes.status === 200 && sumRes.data && typeof sumRes.data === 'object') {
      setTotalAmount(Number((sumRes.data as { totalAmount?: number }).totalAmount ?? 0));
    }
  }, [serverRunning, sendRequest]);

  useEffect(() => {
    if (serverRunning) load();
  }, [serverRunning]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = await sendRequest('POST', '/api/expenses', {
      title,
      category,
      amount: parseFloat(amount),
      date: new Date().toISOString().slice(0, 10),
    });
    if (res.status >= 200 && res.status < 300) {
      setTitle('');
      setAmount('');
      await load();
    } else setErr(`POST /api/expenses returned HTTP ${res.status}`);
  };

  const remove = async (id: number) => {
    const res = await sendRequest('DELETE', `/api/expenses/${id}`);
    if (res.status >= 200 && res.status < 300) await load();
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div className="p-3 rounded-lg border flex items-center justify-between" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <span style={{ color: 'var(--text-secondary)' }}>Total Spend (/api/expenses/summary)</span>
        <span className="text-base font-bold font-mono tabular-nums">${totalAmount.toFixed(2)}</span>
      </div>
      {err && <div className="p-2 rounded border font-mono" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>{err}</div>}
      <form onSubmit={add} className="grid grid-cols-3 gap-2">
        <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required className="px-2 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} required className="px-2 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <input type="number" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required className="px-2 py-1.5 rounded border font-mono" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <button type="submit" className="col-span-3 py-1.5 rounded font-semibold cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}>
          Log Expense
        </button>
      </form>
      <div className="rounded-lg border divide-y" style={{ borderColor: 'var(--border-color)' }}>
        {expenses.map((ex) => (
          <div key={ex.id} className="px-3 py-2 flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
            <div>
              <div className="font-semibold">{ex.title}</div>
              <div style={{ color: 'var(--text-secondary)' }}>{ex.category} · {ex.date}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold">${Number(ex.amount).toFixed(2)}</span>
              <button type="button" onClick={() => remove(ex.id)} className="cursor-pointer" style={{ color: 'var(--error)' }}>
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 5. AUTHENTICATION APP ====================
export const AuthApp: React.FC<PreviewAppProps> = ({ serverRunning, onStartServer, sendRequest }) => {
  const [tab, setTab] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('Ava Patel');
  const [email, setEmail] = useState('ava@javalab.dev');
  const [password, setPassword] = useState('Secret123!');
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<unknown>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await sendRequest('POST', '/api/auth/register', { name, email, password });
    setStatusMsg(`POST /api/auth/register -> HTTP ${res.status}: ${JSON.stringify(res.data)}`);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await sendRequest('POST', '/api/auth/login', { email, password });
    setStatusMsg(`POST /api/auth/login -> HTTP ${res.status}`);
    const data = res.data as { token?: string };
    if (res.status === 200 && data?.token) {
      setToken(data.token);
    }
  };

  const fetchMe = async () => {
    if (!token) return;
    const res = await sendRequest('GET', '/api/auth/me', undefined, {
      Authorization: `Bearer ${token}`,
    });
    setProfile(res.data);
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div className="flex gap-1 p-1 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        <button type="button" onClick={() => setTab('register')} className="flex-1 py-1.5 rounded font-medium cursor-pointer" style={{ backgroundColor: tab === 'register' ? 'var(--bg-panel)' : 'transparent' }}>
          Register
        </button>
        <button type="button" onClick={() => setTab('login')} className="flex-1 py-1.5 rounded font-medium cursor-pointer" style={{ backgroundColor: tab === 'login' ? 'var(--bg-panel)' : 'transparent' }}>
          Login
        </button>
      </div>
      <form onSubmit={tab === 'register' ? handleRegister : handleLogin} className="space-y-2.5 p-3 rounded-lg border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
        {tab === 'register' && (
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-2.5 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        )}
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-2.5 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-2.5 py-1.5 rounded border" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }} />
        <button type="submit" className="w-full py-1.5 rounded font-semibold cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}>
          {tab === 'register' ? 'Create Account' : 'Sign In & Issue JWT'}
        </button>
      </form>
      {statusMsg && <div className="p-2.5 rounded border font-mono text-[11px] break-all" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>{statusMsg}</div>}
      {token && (
        <div className="p-3 rounded-lg border space-y-2" style={{ borderColor: 'var(--success)', backgroundColor: 'var(--success-soft)' }}>
          <div className="flex items-center justify-between font-semibold">
            <span>Authenticated JWT Session</span>
            <button type="button" onClick={() => { setToken(null); setProfile(null); }} className="inline-flex items-center gap-1 cursor-pointer">
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
          <div className="font-mono text-[10.5px] break-all opacity-80">{token}</div>
          <button type="button" onClick={fetchMe} className="px-3 py-1 rounded font-semibold cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}>
            Call Protected GET /api/auth/me
          </button>
          {profile !== null && (
            <pre className="p-2 rounded border font-mono text-[11px]" style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}>
              {JSON.stringify(profile, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

// ==================== 6. E-COMMERCE APP ====================
export const EcommerceApp: React.FC<PreviewAppProps> = ({ serverRunning, onStartServer, sendRequest }) => {
  interface Prod {
    id: number;
    name: string;
    price: number;
    stock: number;
  }
  const [products, setProducts] = useState<Prod[]>([]);
  const [orders, setOrders] = useState<unknown[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!serverRunning) return;
    const [pRes, oRes] = await Promise.all([
      sendRequest('GET', '/api/products'),
      sendRequest('GET', '/api/orders'),
    ]);
    if (pRes.status === 200 && Array.isArray(pRes.data)) setProducts(pRes.data as Prod[]);
    if (oRes.status === 200 && Array.isArray(oRes.data)) setOrders(oRes.data);
  }, [serverRunning, sendRequest]);

  useEffect(() => {
    if (serverRunning) load();
  }, [serverRunning]);

  const orderOne = async (productId: number) => {
    const res = await sendRequest('POST', '/api/orders', { productId, quantity: 1 });
    if (res.status >= 200 && res.status < 300) {
      setMsg('Order placed!');
      await load();
    } else {
      setMsg(`Order failed (HTTP ${res.status}): ${JSON.stringify(res.data)}`);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <ShoppingCart className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span>Hardware Storefront</span>
        </h3>
        <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>Orders: {orders.length}</span>
      </div>
      {msg && <div className="p-2 rounded border font-mono text-[11px]" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>{msg}</div>}
      <div className="space-y-2">
        {products.map((p) => (
          <div key={p.id} className="p-3 rounded-lg border flex items-center justify-between" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
            <div>
              <div className="font-semibold">{p.name}</div>
              <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                ${p.price} · Stock: {p.stock}
              </div>
            </div>
            <button type="button" onClick={() => orderOne(p.id)} className="px-3 py-1.5 rounded font-semibold cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}>
              Order 1
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 7. LIBRARY MANAGEMENT APP ====================
export const LibraryApp: React.FC<PreviewAppProps> = ({ serverRunning, onStartServer, sendRequest }) => {
  interface Book {
    id: number;
    title: string;
    author: string;
    available: boolean;
    borrower: string | null;
  }
  const [books, setBooks] = useState<Book[]>([]);
  const [borrower, setBorrower] = useState('Elena');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!serverRunning) return;
    const res = await sendRequest('GET', '/api/books');
    if (res.status === 200 && Array.isArray(res.data)) setBooks(res.data as Book[]);
  }, [serverRunning, sendRequest]);

  useEffect(() => {
    if (serverRunning) load();
  }, [serverRunning]);

  const borrow = async (id: number) => {
    const res = await sendRequest('PUT', `/api/books/${id}/borrow`, { borrower });
    if (res.status === 200) { setMsg(null); await load(); }
    else setMsg(`PUT /api/books/${id}/borrow returned HTTP ${res.status}`);
  };

  const ret = async (id: number) => {
    const res = await sendRequest('PUT', `/api/books/${id}/return`);
    if (res.status === 200) { setMsg(null); await load(); }
    else setMsg(`PUT /api/books/${id}/return returned HTTP ${res.status}`);
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span>Library Catalog</span>
        </h3>
        <input
          value={borrower}
          onChange={(e) => setBorrower(e.target.value)}
          placeholder="Borrower name"
          className="px-2 py-1 rounded border w-28"
          style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
        />
      </div>
      {msg && <div className="p-2 rounded border font-mono text-[11px]" style={{ color: 'var(--error)', borderColor: 'var(--error)' }}>{msg}</div>}
      <div className="space-y-2">
        {books.map((b) => (
          <div key={b.id} className="p-3 rounded-lg border flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
            <div>
              <div className="font-semibold">{b.title}</div>
              <div style={{ color: 'var(--text-secondary)' }}>
                {b.author} · {b.available ? 'Available' : `Borrowed by ${b.borrower || 'Reader'}`}
              </div>
            </div>
            {b.available ? (
              <button type="button" onClick={() => borrow(b.id)} className="px-2.5 py-1 rounded font-semibold cursor-pointer" style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}>
                Borrow
              </button>
            ) : (
              <button type="button" onClick={() => ret(b.id)} className="px-2.5 py-1 rounded border font-semibold cursor-pointer" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-panel)' }}>
                Return
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== 8. SPRING BOOT AI ASSISTANT APP ====================
export const AiAssistantApp: React.FC<PreviewAppProps> = ({ serverRunning, onStartServer, sendRequest }) => {
  const [prompt, setPrompt] = useState('Explain what super() does in Java in 2 simple sentences.');
  const [answer, setAnswer] = useState<string | null>(null);
  const [modelName, setModelName] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const askBackendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await sendRequest('POST', '/api/ai/ask', { prompt });
      const data = res.data as { answer?: string; model?: string; error?: string; errors?: string[] };
      if (res.status >= 200 && res.status < 300 && data?.answer) {
        setAnswer(data.answer);
        setModelName(data.model || 'gemini-4-hydrogen');
      } else {
        setErr(data?.error || data?.errors?.join(', ') || `HTTP ${res.status} error from Spring Boot backend`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />
      <div>
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <Bot className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span>Java AI Helper Frontend</span>
        </h3>
        <p style={{ color: 'var(--text-secondary)' }}>
          Sends POST /api/ai/ask to your Spring Boot AiController, which calls Gemini on the server.
        </p>
      </div>

      <form onSubmit={askBackendAi} className="space-y-2">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask any Java or Spring Boot question..."
          className="w-full p-2.5 rounded-lg border outline-none"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          disabled={!serverRunning || loading}
          className="w-full py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{loading ? 'Asking Spring Boot AI...' : 'Ask via Spring Boot Backend'}</span>
        </button>
      </form>

      {err && (
        <div
          className="p-3 rounded-lg border font-mono text-[11.5px]"
          style={{
            backgroundColor: 'var(--error-soft)',
            borderColor: 'var(--error)',
            color: 'var(--error)',
          }}
        >
          {err}
        </div>
      )}

      {answer && (
        <div
          className="p-3 rounded-lg border space-y-2"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <span className="font-semibold" style={{ color: 'var(--accent)' }}>
              Spring Boot Response
            </span>
            {modelName && <span className="font-mono">{modelName}</span>}
          </div>
          <p className="leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-primary)' }}>
            {answer}
          </p>
        </div>
      )}
    </div>
  );
};

// ==================== 9. MULTIPART FILE STORAGE & RETRIEVAL APP ====================
export const MultipartFilesApp: React.FC<PreviewAppProps> = ({
  serverRunning,
  onStartServer,
  sendRequest,
}) => {
  interface StoredFileMeta {
    id: number;
    filename: string;
    contentType: string;
    size: number;
    description?: string;
  }

  const [files, setFiles] = useState<StoredFileMeta[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState('Lecture notes attachment');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewFile, setPreviewFile] = useState<{
    filename: string;
    contentType: string;
    text?: string;
    blobUrl?: string;
  } | null>(null);

  const loadFiles = useCallback(async () => {
    if (!serverRunning) return;
    const res = await sendRequest('GET', '/api/files');
    if (res.status >= 200 && res.status < 300 && Array.isArray(res.data)) {
      setFiles(res.data as StoredFileMeta[]);
    }
  }, [serverRunning, sendRequest]);

  useEffect(() => {
    if (serverRunning) {
      loadFiles();
    }
  }, [serverRunning, loadFiles]);

  const attachSampleText = () => {
    const sample = new File(
      [
        `Spring Boot Multipart Demo\nTimestamp: ${new Date().toISOString()}\nStatus: Stored via FormData -> MultipartFile`,
      ],
      'spring-notes.txt',
      { type: 'text/plain' }
    );
    setSelectedFile(sample);
    setDescription('Sample text file');
    setErrorMsg(null);
  };

  const attachSampleSvg = () => {
    const svgContent =
      '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="80" viewBox="0 0 220 80"><rect width="220" height="80" rx="10" fill="#1E3A8A"/><text x="20" y="47" font-family="monospace" font-size="16" fill="#7DD3FC">JAVA LAB SVG</text></svg>';
    const sample = new File([svgContent], 'javalab-badge.svg', { type: 'image/svg+xml' });
    setSelectedFile(sample);
    setDescription('Sample vector image');
    setErrorMsg(null);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Choose a file or click a sample preset first.');
      return;
    }
    setUploading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('description', description);
      const res = await sendRequest('POST', '/api/files/upload', formData);
      if (res.status >= 200 && res.status < 300) {
        const resObj = res.data as Record<string, unknown>;
        if (resObj?.status === 'todo') {
          setErrorMsg('Complete TODO in FileController.upload() to save MultipartFile bytes.');
        } else {
          setStatusMsg(`Uploaded ${selectedFile.name} (${selectedFile.size} bytes)`);
          setSelectedFile(null);
          await loadFiles();
        }
      } else {
        const errObj = res.data as { message?: string; error?: string };
        setErrorMsg(errObj?.message || errObj?.error || `Upload failed (HTTP ${res.status})`);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleFetchFile = async (f: StoredFileMeta, downloadOnly: boolean) => {
    setErrorMsg(null);
    const res = await sendRequest('GET', `/api/files/${f.id}/download`);
    if (res.status >= 200 && res.status < 300) {
      if (downloadOnly && res.blobUrl) {
        const a = document.createElement('a');
        a.href = res.blobUrl;
        a.download = f.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
      setPreviewFile({
        filename: f.filename,
        contentType: res.contentType || f.contentType,
        text: res.textPreview,
        blobUrl: res.blobUrl,
      });
    } else {
      setErrorMsg(`GET /api/files/${f.id}/download returned HTTP ${res.status}`);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <OfflineBanner serverRunning={serverRunning} onStartServer={onStartServer} />

      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-1.5">
            <Upload className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span>Multipart File Vault</span>
          </h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            Sends real <span className="font-mono">multipart/form-data</span> &amp; retrieves bytes
          </p>
        </div>
        <button
          type="button"
          onClick={loadFiles}
          disabled={!serverRunning}
          className="px-2.5 py-1.5 rounded-md border flex items-center gap-1 cursor-pointer disabled:opacity-40"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync</span>
        </button>
      </div>

      {errorMsg && (
        <div
          className="p-2.5 rounded-lg border font-mono text-[11px]"
          style={{ backgroundColor: 'var(--error-soft)', borderColor: 'var(--error)', color: 'var(--error)' }}
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          className="p-2.5 rounded-lg border font-mono text-[11px]"
          style={{ backgroundColor: 'var(--success-soft)', borderColor: 'var(--success)', color: 'var(--success)' }}
        >
          {statusMsg}
        </div>
      )}

      <form
        onSubmit={handleUpload}
        className="p-3 rounded-lg border space-y-2.5"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-semibold">Upload File (FormData)</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={attachSampleText}
              className="px-2 py-0.5 rounded border text-[11px] font-mono cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)', color: 'var(--accent)' }}
            >
              + Sample .txt
            </button>
            <button
              type="button"
              onClick={attachSampleSvg}
              className="px-2 py-0.5 rounded border text-[11px] font-mono cursor-pointer hover:opacity-80"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)', color: 'var(--accent)' }}
            >
              + Sample .svg
            </button>
          </div>
        </div>

        <input
          type="file"
          onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          className="w-full text-[11px] file:mr-2.5 file:py-1 file:px-2.5 file:rounded file:border file:text-xs file:font-medium file:cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
        />

        {selectedFile && (
          <div
            className="px-2.5 py-1.5 rounded border font-mono text-[11px] flex items-center justify-between"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
          >
            <span className="truncate">{selectedFile.name}</span>
            <span style={{ color: 'var(--text-secondary)' }}>{selectedFile.size} B</span>
          </div>
        )}

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (@RequestParam)"
          className="w-full px-2.5 py-1.5 rounded-md border outline-none text-xs"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        />

        <button
          type="submit"
          disabled={!serverRunning || uploading}
          className="w-full py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading...' : 'POST /api/files/upload'}</span>
        </button>
      </form>

      {/* Uploaded Files List */}
      <div className="space-y-2">
        <div className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
          Stored Files ({files.length})
        </div>
        {files.length === 0 ? (
          <div
            className="p-3 rounded-lg border text-center"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
          >
            No files uploaded yet. Pick a file or click a sample preset above.
          </div>
        ) : (
          files.map((f) => (
            <div
              key={f.id}
              className="p-2.5 rounded-lg border flex items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
              <div className="min-w-0">
                <div className="font-semibold flex items-center gap-1.5 truncate">
                  {f.contentType?.startsWith('image/') ? (
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  ) : (
                    <FileText className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  )}
                  <span className="truncate">{f.filename}</span>
                </div>
                <div className="font-mono text-[10.5px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  #{f.id} · {f.contentType} · {f.size} B{f.description ? ` · ${f.description}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleFetchFile(f, false)}
                  title="Fetch & Preview from GET /api/files/{id}/download"
                  className="px-2 py-1 rounded border text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
                >
                  <Eye className="w-3 h-3" />
                  <span>Fetch</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFetchFile(f, true)}
                  title="Download file"
                  className="p-1.5 rounded border cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)', color: 'var(--accent)' }}
                >
                  <Download className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Retrieved Binary/Text File Preview */}
      {previewFile && (
        <div
          className="p-3 rounded-lg border space-y-2"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold font-mono truncate">
              Retrieved: {previewFile.filename}
            </span>
            <button
              type="button"
              onClick={() => setPreviewFile(null)}
              className="p-0.5 rounded cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {previewFile.contentType.startsWith('image/') && previewFile.blobUrl ? (
            <img
              src={previewFile.blobUrl}
              alt={previewFile.filename}
              className="max-h-36 rounded border"
              style={{ borderColor: 'var(--border-color)' }}
            />
          ) : (
            <pre
              className="p-2.5 rounded border font-mono text-[11px] overflow-x-auto max-h-40 whitespace-pre-wrap"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-color)' }}
            >
              {previewFile.text ?? '(Binary stream)'}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};


