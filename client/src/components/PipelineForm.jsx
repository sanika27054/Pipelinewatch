import { useState } from 'react';

function validate(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (values.repoUrl.trim()) {
    try {
      new URL(values.repoUrl.trim());
    } catch {
      errors.repoUrl = 'Enter a full URL, for example https://github.com/team/repo';
    }
  }
  return errors;
}

export default function PipelineForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    name: initial?.name || '',
    repoUrl: initial?.repoUrl || '',
    description: initial?.description || '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err.details) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      } else {
        setFormError(err.message);
      }
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" value={values.name} onChange={change('name')} placeholder="api-gateway" autoFocus />
        {errors.name && <span className="error-text">{errors.name}</span>}
      </div>
      <div className="field">
        <label htmlFor="repoUrl">Repository URL</label>
        <input id="repoUrl" value={values.repoUrl} onChange={change('repoUrl')} placeholder="https://github.com/team/api-gateway" />
        {errors.repoUrl && <span className="error-text">{errors.repoUrl}</span>}
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" rows={3} value={values.description} onChange={change('description')} />
        {errors.description && <span className="error-text">{errors.description}</span>}
      </div>
      {formError && <p className="error-text">{formError}</p>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
