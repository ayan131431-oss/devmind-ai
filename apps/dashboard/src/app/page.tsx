'use client';

import { useEffect, useState } from 'react';

interface Approval {
  id: string;
  workflowId: string;
  type: string;
  riskScore: string;
  explanation: string;
  status: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/v1';

export default function DashboardPage() {
  const [orgId, setOrgId] = useState('00000000-0000-0000-0000-000000000000');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [authUser, setAuthUser] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [requirement, setRequirement] = useState('');
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleAuth(mode: 'login' | 'register') {
    setError(null);
    try {
      const body = mode === 'register' ? { email, password, orgName } : { email, password };
      const res = await fetch(`${API_BASE}/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        user?: { email: string; organizationId: string };
        error?: { message: string };
      };
      if (!res.ok || !data.user) throw new Error(data.error?.message ?? 'Auth failed');
      setOrgId(data.user.organizationId);
      setAuthUser(data.user.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auth failed');
    }
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setTaskStatus('Starting AI Agent...');
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': orgId,
        },
        body: JSON.stringify({
          projectId: orgId,
          title,
          requirement,
        }),
      });
      const data = (await res.json()) as { workflowId?: string; error?: { message: string } };
      if (!res.ok) throw new Error(data.error?.message ?? `API error: ${res.status}`);
      setTaskStatus(`Task started! Workflow ID: ${data.workflowId}`);
      setTitle('');
      setRequirement('');
      await loadApprovals();
    } catch (err) {
      setTaskStatus(null);
      setError(err instanceof Error ? err.message : 'Failed to create task');
    }
  }

  async function loadApprovals() {
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/approvals/pending`, {
        headers: { 'x-organization-id': orgId },
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = (await res.json()) as { approvals: Approval[] };
      setApprovals(data.approvals ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approvals');
    }
  }

  async function decide(id: string, decision: 'approved' | 'rejected') {
    await fetch(`${API_BASE}/approvals/${id}/decide`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-organization-id': orgId,
      },
      body: JSON.stringify({ decision }),
    });
    await loadApprovals();
  }

  useEffect(() => {
    void loadApprovals();
  }, []);

  return (
    <main style={{ maxWidth: 880, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 8 }}>DevMind AI — Approval Dashboard</h1>
      <p style={{ color: '#9ca3af', marginBottom: 16 }}>
        Human-in-the-loop: আপনার Approval ছাড়া কোনো কোড Merge বা Deploy হবে না।
      </p>

      <div style={{ padding: 12, borderRadius: 8, border: '1px solid #1f2937', background: '#111827', marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {authUser ? (
          <span style={{ color: '#34d399' }}>Logged in as {authUser} (Org: {orgId})</span>
        ) : (
          <>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #374151', background: '#0b0f17', color: '#fff' }} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #374151', background: '#0b0f17', color: '#fff' }} />
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Org Name (for Register)" style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #374151', background: '#0b0f17', color: '#fff' }} />
            <button onClick={() => void handleAuth('login')} style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', cursor: 'pointer' }}>Login</button>
            <button onClick={() => void handleAuth('register')} style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#4b5563', color: '#fff', cursor: 'pointer' }}>Register</button>
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <input
          value={orgId}
          onChange={(e) => setOrgId(e.target.value)}
          placeholder="Organization ID"
          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #374151', background: '#111827', color: '#fff', flex: 1 }}
        />
        <button
          onClick={() => void loadApprovals()}
          style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#2563eb', color: '#fff', cursor: 'pointer' }}
        >
          Refresh
        </button>
      </div>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}
      {taskStatus && <p style={{ color: '#34d399' }}>{taskStatus}</p>}

      <form
        onSubmit={(e) => void createTask(e)}
        style={{ padding: 16, borderRadius: 8, border: '1px solid #1f2937', background: '#111827', marginBottom: 24, display: 'grid', gap: 12 }}
      >
        <h2 style={{ margin: 0, fontSize: 18 }}>New Task (Run AI Agent)</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task Title (e.g. Add greet helper)"
          required
          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #374151', background: '#0b0f17', color: '#fff' }}
        />
        <textarea
          value={requirement}
          onChange={(e) => setRequirement(e.target.value)}
          placeholder="Requirement লিখুন (কমপক্ষে ১০ অক্ষর)..."
          required
          minLength={10}
          rows={3}
          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #374151', background: '#0b0f17', color: '#fff' }}
        />
        <button
          type="submit"
          style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', cursor: 'pointer', justifySelf: 'start' }}
        >
          Run AI Agent
        </button>
      </form>

      {approvals.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>কোনো Pending Approval নেই।</p>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {approvals.map((item) => (
            <div key={item.id} style={{ padding: 16, borderRadius: 8, border: '1px solid #1f2937', background: '#111827' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>Type: {item.type.toUpperCase()}</strong>
                <span>Risk: {item.riskScore}</span>
              </div>
              <p style={{ color: '#d1d5db', marginBottom: 12 }}>{item.explanation}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => void decide(item.id, 'approved')}
                  style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', cursor: 'pointer' }}
                >
                  Approve
                </button>
                <button
                  onClick={() => void decide(item.id, 'rejected')}
                  style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#dc2626', color: '#fff', cursor: 'pointer' }}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
