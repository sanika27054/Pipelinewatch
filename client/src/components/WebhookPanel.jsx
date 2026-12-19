import { useState } from 'react';
import { api } from '../api/client';
import useFetch from '../hooks/useFetch';

export default function WebhookPanel({ pipelineId }) {
  const { data, error, loading } = useFetch(() => api.getWebhookInfo(pipelineId), [pipelineId]);
  const [secret, setSecret] = useState('');
  const [rotateError, setRotateError] = useState('');
  const [rotating, setRotating] = useState(false);

  if (loading && !data) return <p className="muted">Loading webhook details...</p>;
  if (error) return <p className="error-text">{error.message}</p>;

  async function rotateSecret() {
    setRotating(true);
    setRotateError('');
    try {
      const result = await api.rotateWebhookSecret(pipelineId);
      setSecret(result.secret);
    } catch (err) {
      setRotateError(err.message);
    } finally {
      setRotating(false);
    }
  }

  const commandSecret = secret || 'REPLACE_WITH_GENERATED_SECRET';
  const sample = [
    `BODY='{"status":"success","branch":"main","commit":"a1b2c3d","durationSeconds":84}'`,
    `SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "${commandSecret}" | sed 's/^.* //')`,
    `curl -X POST ${data.url} \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "${data.signatureHeader}: sha256=$SIG" \\`,
    `  -d "$BODY"`,
  ].join('\n');

  return (
    <section className="panel">
      <h2>Webhook setup</h2>
      <p className="muted">
        Sign each raw JSON body with the secret using HMAC SHA-256 and put the result in the signature header. A secret
        is shown only once; rotate it if you lose it.
      </p>
      <dl className="kv">
        <dt>Endpoint</dt>
        <dd className="code">{data.url}</dd>
        <dt>Secret</dt>
        <dd className="code">
          {secret || 'Not shown'}
        </dd>
      </dl>
      <button className="btn" onClick={rotateSecret} disabled={rotating}>
        {rotating ? 'Rotating...' : secret ? 'Rotate secret again' : 'Generate webhook secret'}
      </button>
      {secret && <p className="muted secret-notice">Copy this secret now. It cannot be retrieved after leaving this page.</p>}
      {rotateError && <p className="error-text">{rotateError}</p>}
      <pre className="codeblock">{sample}</pre>
    </section>
  );
}
