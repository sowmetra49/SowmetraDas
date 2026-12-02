import { formatDate } from '../format.js';

export default function BlogReader({ post, onBack, onEdit }) {
  return (
    <article>
      <button className="text-link" onClick={onBack}>../ back to blog</button>
      <h1>{post.title}</h1>
      <p className="muted">Published: {formatDate(post.created_at)}<br />Last updated: {formatDate(post.updated_at)}</p>
      <hr />
      <div className="article-content">{post.content}</div>
      <hr /><button onClick={() => onEdit(post)}>Edit post</button>
    </article>
  );
}
