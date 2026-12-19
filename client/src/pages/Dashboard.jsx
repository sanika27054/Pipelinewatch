import { Link } from 'react-router-dom';
import { api } from '../api/client';
import BuildStrip from '../components/BuildStrip';
import BuildTable from '../components/BuildTable';
import { usePipelines } from '../context/PipelinesContext';
import useFetch from '../hooks/useFetch';
import { formatRate } from '../utils/format';

function summarise(pipelines) {
  const totals = pipelines.reduce(
    (acc, p) => ({
      builds: acc.builds + p.summary.total,
      success: acc.success + p.summary.success,
      failed: acc.failed + p.summary.failed,
    }),
    { builds: 0, success: 0, failed: 0 }
  );
  const done = totals.success + totals.failed;
  const rate = done ? Math.round((totals.success / done) * 1000) / 10 : null;
  const failing = pipelines.filter((p) => p.summary.lastStatus === 'failed').map((p) => p.name);
  return { ...totals, rate, failing };
}

function Lede({ pipelines }) {
  const { builds, rate, failing } = summarise(pipelines);
  const count = `${pipelines.length} ${pipelines.length === 1 ? 'pipeline' : 'pipelines'}`;

  if (builds === 0) {
    return (
      <p className="lede">
        {count} set up, no builds yet. Send a webhook or press Simulate build on a pipeline to see history appear.
      </p>
    );
  }
  return (
    <p className="lede">
      {count}, {builds} builds recorded, {formatRate(rate)} of finished builds passing.{' '}
      {failing.length
        ? `Latest build failed on ${failing.join(', ')}.`
        : 'Every pipeline passed its latest build.'}
    </p>
  );
}

export default function Dashboard() {
  const { data: pipelines, error, loading } = usePipelines();
  const latest = useFetch(() => api.listBuilds({ limit: 8 }), []);

  if (loading && !pipelines) return <p className="muted">Loading...</p>;
  if (error) return <p className="error-text">Could not reach the API: {error.message}</p>;

  return (
    <>
      <header className="page-head">
        <h1>Build health</h1>
        {pipelines.length > 0 && <Lede pipelines={pipelines} />}
      </header>

      {pipelines.length === 0 ? (
        <div className="empty-block">
          <h2>No pipelines yet</h2>
          <p>
            Create a pipeline, then generate a one-time webhook secret. Your CI system posts build results there, and this page
            turns them into history, success rates and timing.
          </p>
          <p className="muted">Use New pipeline in the sidebar to start.</p>
        </div>
      ) : (
        <>
          <section className="panel">
            <div className="panel-head">
              <h2>Build matrix</h2>
              <p className="muted">Last 30 builds for each pipeline, oldest on the left.</p>
            </div>
            {pipelines.map((p) => (
              <Link key={p._id} to={`/pipelines/${p._id}`} className="matrix-row">
                <span className="matrix-name">{p.name}</span>
                <BuildStrip statuses={p.summary.recent} />
                <span className="matrix-rate">{formatRate(p.summary.successRate)}</span>
              </Link>
            ))}
            <div className="legend">
              <span><i className="cell cell-success" /> passed</span>
              <span><i className="cell cell-failed" /> failed</span>
              <span><i className="cell cell-running" /> running</span>
              <span><i className="cell cell-empty" /> no build</span>
            </div>
          </section>

          <section className="section">
            <h2>Latest builds</h2>
            {latest.data ? <BuildTable builds={latest.data.data} showPipeline /> : <p className="muted">Loading...</p>}
          </section>
        </>
      )}
    </>
  );
}
