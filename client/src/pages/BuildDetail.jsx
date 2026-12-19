import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import useFetch from '../hooks/useFetch';
import { formatDateTime, formatDuration } from '../utils/format';

export default function BuildDetail() {
  const { id } = useParams();
  const { data: build, error, loading } = useFetch(() => api.getBuild(id), [id]);

  if (loading && !build) return <p className="muted">Loading...</p>;
  if (error) {
    return (
      <div className="empty-block">
        <h2>{error.status === 404 ? 'Build not found' : 'Could not load this build'}</h2>
        <p><Link to="/">Back to overview</Link></p>
      </div>
    );
  }

  return (
    <>
      <header className="page-head">
        <h1>Build #{build.buildNumber}</h1>
        <p className="lede">
          <Link to={`/pipelines/${build.pipeline._id}`}>{build.pipeline.name}</Link>
        </p>
      </header>

      <section className="panel">
        <dl className="kv wide">
          <dt>Status</dt>
          <dd><StatusBadge status={build.status} /></dd>
          <dt>Branch</dt>
          <dd>{build.branch}</dd>
          <dt>Commit</dt>
          <dd className="code">{build.commit}</dd>
          <dt>Duration</dt>
          <dd>{formatDuration(build.durationSeconds)}</dd>
          <dt>Started</dt>
          <dd>{formatDateTime(build.startedAt)}</dd>
          <dt>Recorded</dt>
          <dd>{formatDateTime(build.createdAt)}</dd>
        </dl>
      </section>
    </>
  );
}
