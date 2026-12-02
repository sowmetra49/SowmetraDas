import { useState } from 'react';
import { formatDate, contentSize } from '../format.js';

export default function BlogList({ posts, onRead, onEdit, onDelete, onNew, busy }) {
  const [query, setQuery] = useState('');
  const filtered = posts.filter(p => `${p.title} ${p.content}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section>
      <div className="heading"><h1>Index of /blog</h1>
        <button onClick={onNew} disabled={busy}>+ New post</button></div>
      <p className="muted">my thoughts, memories and everything in between.</p>
      <label htmlFor="search">Search articles</label>
      <input id="search" type="search" placeholder="Search..." value={query} onChange={e => setQuery(e.target.value)} />
      <div className="table-wrap"><table>
        <thead><tr><th>Title</th><th>Size</th><th>Published</th><th>Updated</th><th>Actions</th></tr></thead>
        <tbody>{filtered.map(post => <tr key={post.id}>
          <td><button className="text-link" onClick={() => onRead(post)} disabled={busy}>{post.title}</button></td>
          <td>{contentSize(post.content)}</td><td>{formatDate(post.created_at)}</td><td>{formatDate(post.updated_at)}</td>
          <td className="actions"><button onClick={() => onEdit(post)} disabled={busy}>Edit</button>{' '}
            <button onClick={() => onDelete(post.id)} disabled={busy}>Delete</button></td>
        </tr>)}</tbody>
      </table></div>
      {!filtered.length && <p>{posts.length ? 'No matching posts.' : 'No posts yet. Click + New post to begin.'}</p>}
      <p className="muted">{filtered.length} of {posts.length} entries</p>
    </section>
  );
}
