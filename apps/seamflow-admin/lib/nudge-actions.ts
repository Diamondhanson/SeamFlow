'use server';

// ============================================================================
// The reminder switches, sent to the API as the signed-in staff member. The API
// re-checks the staff table, refuses the verification reminder while
// verification is hidden, and audits every flip; this only forwards.
// ============================================================================

import { revalidatePath } from 'next/cache';
import { requireStaff } from './auth';

const API_URL = (process.env.SEAMFLOW_API_URL || 'https://seamflow-api.onrender.com').replace(/\/$/, '');

export interface NudgeState {
  switches: Record<string, boolean>;
  verificationVisible: boolean;
}

export async function getNudgeState(): Promise<NudgeState> {
  const staff = await requireStaff();
  const res = await fetch(`${API_URL}/admin/nudges`, {
    headers: { Authorization: `Bearer ${staff.accessToken}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()) as NudgeState;
}

export async function setNudge(key: string, on: boolean): Promise<NudgeState> {
  const staff = await requireStaff();
  const res = await fetch(`${API_URL}/admin/nudges`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staff.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, on }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    let message = text;
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? text;
    } catch {
      /* not JSON */
    }
    throw new Error(message);
  }
  revalidatePath('/reminders');
  return (await res.json()) as NudgeState;
}
