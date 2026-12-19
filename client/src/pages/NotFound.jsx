import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="empty-block">
      <h2>Page not found</h2>
      <p>That address does not match anything here.</p>
      <p><Link to="/">Back to overview</Link></p>
    </div>
  );
}
