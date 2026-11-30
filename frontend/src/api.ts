export async function api<T = unknown>(path: string, body?: Record<string, unknown>): Promise<T> {
  const request: RequestInit = body === undefined
    ? { cache: 'no-store' }
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  let response: Response;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  try {
    response = await fetch('/api/' + path, { ...request, signal: controller.signal });
  } catch {
    throw Error('אין חיבור למחשב המשפחתי. מנסה להתחבר מחדש');
  } finally { clearTimeout(timer); }
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}

export interface HomeState {
  user: { id: number; role: 'adult' | 'child'; name: string } | null;
}

let current: HomeState = { user: null };
let snapshot = '';
export const home = {
  get current() { return current; },
  async load(force = false) {
    const previous = current;
    const fresh = await api<HomeState>('home');
    const serialized = JSON.stringify(fresh);
    if (current !== previous || (!force && serialized === snapshot)) return null;
    current = fresh;
    snapshot = serialized;
    return { previous, fresh };
  }
};
