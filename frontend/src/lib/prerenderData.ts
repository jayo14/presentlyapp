type PrerenderData = Record<string, unknown>;

let data: PrerenderData | null = null;

export function setPrerenderData(next: PrerenderData) {
  data = next;
}

export function getPrerenderData<T>(key: string): T | undefined {
  if (!data) {
    const source = typeof document === 'undefined' ? null : document.getElementById('prerender-data')?.textContent;
    try {
      data = source ? JSON.parse(source) : {};
    } catch {
      data = {};
    }
  }
  return data?.[key] as T | undefined;
}
