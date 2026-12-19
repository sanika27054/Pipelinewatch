export function formatDuration(seconds) {
  if (seconds == null) return '-';
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return minutes > 0 ? `${minutes}m ${String(rest).padStart(2, '0')}s` : `${rest}s`;
}

export function formatRate(rate) {
  return rate == null ? '-' : `${rate}%`;
}

export function timeAgo(value) {
  if (!value) return 'never';
  const diff = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diff < 60) return 'just now';
  const units = [
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
  ];
  for (const [label, size] of units) {
    if (diff >= size) return `${Math.floor(diff / size)}${label} ago`;
  }
}

export function formatDateTime(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
