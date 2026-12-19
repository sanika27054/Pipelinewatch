export default function StatusBadge({ status }) {
  if (!status) return <span className="badge badge-none">no builds</span>;
  return <span className={`badge badge-${status}`}>{status}</span>;
}
