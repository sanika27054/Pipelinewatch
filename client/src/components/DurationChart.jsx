import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDuration } from '../utils/format';

const colors = { success: '#1f9d8a', failed: '#e2483d', running: '#e0a100' };

function ChartTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const build = payload[0].payload;
  return (
    <div className="chart-tip">
      <strong>Build #{build.buildNumber}</strong>
      <span>{formatDuration(build.durationSeconds)}</span>
      <span>{build.status}</span>
    </div>
  );
}

export default function DurationChart({ trend }) {
  if (!trend.length) {
    return <p className="empty">Finished builds will appear here as a duration chart.</p>;
  }

  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#d5dfe4" />
          <XAxis dataKey="buildNumber" tickFormatter={(n) => `#${n}`} tickLine={false} axisLine={false} fontSize={12} />
          <YAxis tickFormatter={formatDuration} tickLine={false} axisLine={false} fontSize={12} width={56} />
          <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(18,48,61,0.06)' }} />
          <Bar dataKey="durationSeconds" radius={[3, 3, 0, 0]}>
            {trend.map((b) => (
              <Cell key={b.buildNumber} fill={colors[b.status]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
