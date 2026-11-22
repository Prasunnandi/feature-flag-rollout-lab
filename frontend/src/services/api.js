// Feature Flag Rollout Lab API Service
const API_BASE = 'http://localhost:8000';

export async function fetchFlags() {
  try {
    const res = await fetch(`${API_BASE}/api/flags`);
    if (!res.ok) throw new Error('Flags fetch failed');
    return await res.json();
  } catch (e) {
    return null;
  }
}

export async function updateRollout(flagKey, percentage) {
  try {
    const res = await fetch(`${API_BASE}/api/flags/${flagKey}/rollout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ percentage })
    });
    if (!res.ok) throw new Error('Rollout update failed');
    return await res.json();
  } catch (e) {
    return null;
  }
}

export async function triggerKillswitch(flagKey) {
  try {
    const res = await fetch(`${API_BASE}/api/flags/${flagKey}/killswitch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!res.ok) throw new Error('Killswitch failed');
    return await res.json();
  } catch (e) {
    return null;
  }
}
