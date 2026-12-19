import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { usePipelines } from '../context/PipelinesContext';
import { useAuth } from '../context/AuthContext';
import { formatRate } from '../utils/format';
import Modal from './Modal';
import PipelineForm from './PipelineForm';

export default function Sidebar() {
  const { data: pipelines, error, reload } = usePipelines();
  const { user, logout } = useAuth();
  const [creating, setCreating] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();

  async function handleCreate(values) {
    const created = await api.createPipeline(values);
    reload();
    setCreating(false);
    navigate(`/pipelines/${created._id}`);
  }

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setLogoutError(err.message);
    }
  }

  const linkClass = ({ isActive }) => (isActive ? 'side-link active' : 'side-link');

  return (
    <aside className="sidebar">
      <Link to="/" className="wordmark">
        <span className="glyph"><i /><i /><i /><i /></span>
        pipelinewatch
      </Link>

      <nav className="side-nav" aria-label="Pipelines">
        <NavLink to="/" end className={linkClass}>Overview</NavLink>
        <p className="side-heading">Pipelines</p>
        {error && <p className="side-note">Could not load pipelines.</p>}
        {pipelines && pipelines.length === 0 && <p className="side-note">No pipelines yet.</p>}
        {pipelines?.map((p) => (
          <NavLink key={p._id} to={`/pipelines/${p._id}`} className={linkClass}>
            <span className={`dot dot-${p.summary.lastStatus || 'none'}`} />
            <span className="side-name">{p.name}</span>
            <span className="side-rate">{formatRate(p.summary.successRate)}</span>
          </NavLink>
        ))}
      </nav>

      <button className="btn btn-light" onClick={() => setCreating(true)}>New pipeline</button>
      <div className="account">
        <span className="account-email">{user?.email}</span>
        {logoutError && <p className="error-text">{logoutError}</p>}
        <button className="link-btn account-logout" onClick={handleLogout}>Sign out</button>
      </div>

      {creating && (
        <Modal title="New pipeline" onClose={() => setCreating(false)}>
          <PipelineForm submitLabel="Create pipeline" onSubmit={handleCreate} onCancel={() => setCreating(false)} />
        </Modal>
      )}
    </aside>
  );
}
