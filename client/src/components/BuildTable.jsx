import { Link } from 'react-router-dom';
import { formatDuration, timeAgo } from '../utils/format';
import StatusBadge from './StatusBadge';

export default function BuildTable({ builds, showPipeline = false }) {
  if (!builds.length) {
    return <p className="empty">No builds match these filters.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Build</th>
            {showPipeline && <th>Pipeline</th>}
            <th>Status</th>
            <th>Branch</th>
            <th>Commit</th>
            <th>Duration</th>
            <th>Started</th>
          </tr>
        </thead>
        <tbody>
          {builds.map((b) => (
            <tr key={b._id}>
              <td><Link to={`/builds/${b._id}`}>#{b.buildNumber}</Link></td>
              {showPipeline && (
                <td>{b.pipeline ? <Link to={`/pipelines/${b.pipeline._id}`}>{b.pipeline.name}</Link> : '-'}</td>
              )}
              <td><StatusBadge status={b.status} /></td>
              <td>{b.branch}</td>
              <td className="code">{b.commit.slice(0, 7)}</td>
              <td>{formatDuration(b.durationSeconds)}</td>
              <td className="muted">{timeAgo(b.startedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
