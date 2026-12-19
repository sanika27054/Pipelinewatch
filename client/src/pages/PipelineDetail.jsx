import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import BuildTable from '../components/BuildTable';
import DurationChart from '../components/DurationChart';
import Modal from '../components/Modal';
import PipelineForm from '../components/PipelineForm';
import WebhookPanel from '../components/WebhookPanel';
import { usePipelines } from '../context/PipelinesContext';
import useFetch from '../hooks/useFetch';
import { formatDuration, formatRate } from '../utils/format';

const PAGE_SIZE = 10;

function DeleteDialog({ name, onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={`Delete ${name}?`} onClose={onCancel}>
      <p>This removes the pipeline and every build recorded for it. It cannot be undone.</p>
      {error && <p className="error-text">{error}</p>}
      <div className="form-actions">
        <button className="btn" onClick={onCancel}>Keep pipeline</button>
        <button className="btn btn-danger" onClick={confirm} disabled={busy}>
          {busy ? 'Deleting...' : 'Delete pipeline'}
        </button>
      </div>
    </Modal>
  );
}

export default function PipelineDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const sidebar = usePipelines();

  const pipelineQ = useFetch(() => api.getPipeline(id), [id]);
  const statsQ = useFetch(() => api.getStats(id), [id]);

  const [filters, setFilters] = useState({ status: '', branch: '', page: 1 });
  const [branchInput, setBranchInput] = useState('');
  const buildsQ = useFetch(
    () => api.listBuilds({ pipeline: id, ...filters, limit: PAGE_SIZE }),
    [id, filters.status, filters.branch, filters.page]
  );

  const [modal, setModal] = useState(null);
  const [showWebhook, setShowWebhook] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [actionError, setActionError] = useState('');

  if (pipelineQ.error) {
    return (
      <div className="empty-block">
        <h2>{pipelineQ.error.status === 404 ? 'Pipeline not found' : 'Could not load this pipeline'}</h2>
        <p><Link to="/">Back to overview</Link></p>
      </div>
    );
  }
  if (!pipelineQ.data) return <p className="muted">Loading...</p>;

  const pipeline = pipelineQ.data;
  const stats = statsQ.data;
  const pagination = buildsQ.data?.pagination;

  async function handleSimulate() {
    setSimulating(true);
    setActionError('');
    try {
      await api.simulateBuild(id);
      statsQ.reload();
      buildsQ.reload();
      sidebar.reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSimulating(false);
    }
  }

  async function handleUpdate(values) {
    await api.updatePipeline(id, values);
    pipelineQ.reload();
    sidebar.reload();
    setModal(null);
  }

  async function handleDelete() {
    await api.deletePipeline(id);
    sidebar.reload();
    navigate('/');
  }

  function applyBranch(e) {
    e.preventDefault();
    setFilters((f) => ({ ...f, branch: branchInput.trim(), page: 1 }));
  }

  return (
    <>
      <header className="page-head split">
        <div>
          <h1>{pipeline.name}</h1>
          {pipeline.repoUrl && (
            <a className="repo-link code" href={pipeline.repoUrl} target="_blank" rel="noreferrer">
              {pipeline.repoUrl}
            </a>
          )}
          {pipeline.description && <p className="lede">{pipeline.description}</p>}
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={handleSimulate} disabled={simulating}>
            {simulating ? 'Sending...' : 'Simulate build'}
          </button>
          <button className="btn" onClick={() => setShowWebhook((s) => !s)}>Webhook</button>
          <button className="btn" onClick={() => setModal('edit')}>Edit</button>
          <button className="btn btn-danger-quiet" onClick={() => setModal('delete')}>Delete</button>
        </div>
      </header>

      {actionError && <p className="error-text">{actionError}</p>}
      {showWebhook && <WebhookPanel pipelineId={id} />}

      <dl className="figures">
        <div>
          <dd>{stats ? formatRate(stats.successRate) : '-'}</dd>
          <dt>of finished builds passed</dt>
        </div>
        <div>
          <dd>{stats ? formatDuration(stats.avgDurationSeconds) : '-'}</dd>
          <dt>average build time</dt>
        </div>
        <div>
          <dd>{stats ? stats.totalBuilds : '-'}</dd>
          <dt>builds recorded</dt>
        </div>
        <div>
          <dd>{stats ? stats.failed : '-'}</dd>
          <dt>failed builds</dt>
        </div>
      </dl>

      <section className="section">
        <h2>Build duration</h2>
        <p className="muted">The last 20 finished builds. Red bars are failures.</p>
        {stats ? <DurationChart trend={stats.trend} /> : <p className="muted">Loading...</p>}
      </section>

      <section className="section">
        <h2>Builds</h2>
        <form className="filters" onSubmit={applyBranch}>
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          >
            <option value="">All statuses</option>
            <option value="success">Passed</option>
            <option value="failed">Failed</option>
            <option value="running">Running</option>
          </select>
          <input
            aria-label="Filter by branch"
            placeholder="Branch name"
            value={branchInput}
            onChange={(e) => setBranchInput(e.target.value)}
          />
          <button type="submit" className="btn">Apply</button>
        </form>

        {buildsQ.error && <p className="error-text">{buildsQ.error.message}</p>}
        {buildsQ.data && <BuildTable builds={buildsQ.data.data} />}

        {pagination && pagination.pages > 1 && (
          <div className="pager">
            <button
              className="btn"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              Previous
            </button>
            <span className="muted">Page {pagination.page} of {pagination.pages}</span>
            <button
              className="btn"
              disabled={pagination.page >= pagination.pages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              Next
            </button>
          </div>
        )}
      </section>

      {modal === 'edit' && (
        <Modal title="Edit pipeline" onClose={() => setModal(null)}>
          <PipelineForm initial={pipeline} submitLabel="Save changes" onSubmit={handleUpdate} onCancel={() => setModal(null)} />
        </Modal>
      )}
      {modal === 'delete' && (
        <DeleteDialog name={pipeline.name} onConfirm={handleDelete} onCancel={() => setModal(null)} />
      )}
    </>
  );
}
