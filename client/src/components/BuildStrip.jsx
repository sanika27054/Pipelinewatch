export default function BuildStrip({ statuses = [], size = 30 }) {
  const padding = Array(Math.max(0, size - statuses.length)).fill('empty');
  return (
    <div className="cells" role="img" aria-label={`Last ${statuses.length} builds`}>
      {[...padding, ...statuses].map((status, i) => (
        <span key={i} className={`cell cell-${status}`} title={status === 'empty' ? '' : status} />
      ))}
    </div>
  );
}
