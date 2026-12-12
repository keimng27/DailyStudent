// Thay 2 giá trị dưới đây bằng Project URL và anon key từ Supabase (Project Settings -> API)
const SUPABASE_URL = 'https://ahnvjxuwojqqxzqciabn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_0LyFDNFvXHtc2WaOuuW-bA_Rf6X8BxM';

const isConfigured = () =>
  SUPABASE_URL.startsWith('https://') &&
  !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
  !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY');

const headers = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

export async function pushCloudBackup(syncKey, payload) {
  const cleanKey = (syncKey || '').trim();
  if (!cleanKey || !isConfigured()) return { ok: false, reason: 'not_configured' };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/user_backups`, {
    method: 'POST',
    headers: {
      ...headers,
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      sync_key: cleanKey,
      data: payload,
      updated_at: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  return { ok: true };
}

export async function pullCloudBackup(syncKey) {
  const cleanKey = (syncKey || '').trim();
  if (!cleanKey || !isConfigured()) return null;

  const url = `${SUPABASE_URL}/rest/v1/user_backups?sync_key=eq.${encodeURIComponent(
    cleanKey
  )}&select=data,updated_at`;

  const res = await fetch(url, { method: 'GET', headers });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  const rows = await res.json();
  return rows && rows.length > 0 ? rows[0] : null;
}
