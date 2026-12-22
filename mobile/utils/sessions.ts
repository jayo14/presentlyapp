export function isLive(s: { is_active?: boolean; start_time: string; end_time: string }, now = new Date()) {
  return !!s.is_active && new Date(s.start_time) <= now && now <= new Date(s.end_time);
}

export function timeOf(value: string) {
  return new Date(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
