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
  const [orgId, setOrgId] = useState('demo-org-id');
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [error, setError] = useState<string | null>(null);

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
      <p style={{ color: '#9ca3af', marginBottom: 24 }}>
        Human-in-the-loop: আপনার Approval ছাড়া কোনো কোড Merge বা Deploy হবে না।
      </p>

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
