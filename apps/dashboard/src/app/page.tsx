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

const cardStyle: React.CSSProperties = {
  padding: 20,
  borderRadius: 12,
  border: '1px solid #222228',
  background: '#111114',
  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.35)',
};

const inputStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #27272A',
  background: '#09090B',
  color: '#F4F4F5',
  fontSize: 14,
  outline: 'none',
};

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
    setTaskStatus('AI Agent কাজ শুরু করেছে...');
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
    <>
      <img
        src="/logo.jpg"
        alt=""
        aria-hidden="true"
        style={{
          position: 'fixed',
          right: -40,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 420,
          height: 420,
          objectFit: 'cover',
          opacity: 0.1,
          filter: 'blur(2px)',
          pointerEvents: 'none',
          userSelect: 'none',
          borderRadius: '50%',
          zIndex: 0,
        }}
      />
      <main style={{ maxWidth: 820, margin: '0 auto', position: 'relative', zIndex: 1 }}>
      <header style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 16 }}>
        <img
          src="/logo.jpg"
          alt="DevMind AI Logo"
          style={{ width: 56, height: 56, borderRadius: 12, border: '1px solid #222228', objectFit: 'cover' }}
        />
        <div>
          <div style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 999, background: '#1E1B4B', border: '1px solid #312E81', color: '#A5B4FC', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
            DevMind AI • Multi-Agent Studio
          </div>
          <h1 style={{ margin: '0 0 4px', fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em' }}>
            Engineering Workspace
          </h1>
          <p style={{ color: '#A1A1AA', margin: 0, fontSize: 14 }}>
            Human-in-the-loop: আপনার Approval ছাড়া কোনো কোড Merge বা Deploy হবে না।
          </p>
        </div>
      </header>

      <section style={{ ...cardStyle, marginBottom: 20, padding: 14, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {authUser ? (
          <span style={{ color: '#84CC8B', fontSize: 14 }}>Signed in as <strong>{authUser}</strong></span>
        ) : (
          <>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={{ ...inputStyle, flex: 1, minWidth: 150 }} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={{ ...inputStyle, flex: 1, minWidth: 130 }} />
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Org Name (Register)" style={{ ...inputStyle, flex: 1, minWidth: 140 }} />
            <button onClick={() => void handleAuth('login')} style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#6366F1', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
              Login
            </button>
            <button onClick={() => void handleAuth('register')} style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid #27272A', background: 'transparent', color: '#F4F4F5', cursor: 'pointer' }}>
              Register
            </button>
          </>
        )}
      </section>

      {error && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: '#331D1D', border: '1px solid #5C2B2B', color: '#F5A3A3', marginBottom: 16, fontSize: 14 }}>
          {error}
        </div>
      )}
      {taskStatus && (
        <div style={{ padding: '10px 14px', borderRadius: 10, background: '#1D2E22', border: '1px solid #2D4D36', color: '#9AE6A8', marginBottom: 16, fontSize: 14 }}>
          {taskStatus}
        </div>
      )}

      <form onSubmit={(e) => void createTask(e)} style={{ ...cardStyle, marginBottom: 28, display: 'grid', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>New Task</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title (e.g. Add greet helper)"
          required
          style={inputStyle}
        />
        <textarea
          value={requirement}
          onChange={(e) => setRequirement(e.target.value)}
          placeholder="কী তৈরি করতে চান তা বিস্তারিত লিখুন..."
          required
          minLength={10}
          rows={3}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#8A847A' }}>Org: {orgId.slice(0, 8)}...</span>
          <button
            type="submit"
            style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: '#6366F1', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            Run AI Agent
          </button>
        </div>
      </form>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Pending Approvals</h2>
        <button
          onClick={() => void loadApprovals()}
          style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #38342F', background: '#211F1C', color: '#ECE8E1', fontSize: 13, cursor: 'pointer' }}
        >
          Refresh
        </button>
      </div>

      {approvals.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: 'center', color: '#8A847A', padding: 32 }}>
          কোনো Pending Approval নেই।
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {approvals.map((item) => (
            <div key={item.id} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 600, color: '#E08B67' }}>{item.type.toUpperCase()}</span>
                <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 999, background: '#2B2520', color: '#D6CFC4' }}>
                  Risk: {item.riskScore}
                </span>
              </div>
              <p style={{ color: '#D6CFC4', margin: '0 0 14px', fontSize: 14 }}>{item.explanation}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => void decide(item.id, 'approved')}
                  style={{ padding: '7px 16px', borderRadius: 8, border: 'none', background: '#2E7D4F', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                >
                  Approve
                </button>
                <button
                  onClick={() => void decide(item.id, 'rejected')}
                  style={{ padding: '7px 16px', borderRadius: 8, border: '1px solid #5C2B2B', background: '#331D1D', color: '#F5A3A3', cursor: 'pointer' }}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      </main>
    </>
  );
}
