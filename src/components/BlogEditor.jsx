import { useState } from 'react';

export default function BlogEditor({ post, onSave, onCancel, busy }) {
  const [title, setTitle] = useState(post?.title || '');
  const [content, setContent] = useState(post?.content || '');
  function submit(event) {
    event.preventDefault();
    if (title.trim() && content.trim()) onSave({ title: title.trim(), content: content.trim() });
  }
  function cancel() {
    const changed = title !== (post?.title || '') || content !== (post?.content || '');
    if (!changed || window.confirm('Discard your unsaved changes?')) onCancel();
  }
  return (
    <section><h1>{post ? 'Edit post' : 'New post'}</h1>
      <form onSubmit={submit}>
        <label htmlFor="title">Title</label>
        <input id="title" value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required disabled={busy} />
        <label htmlFor="content">Content</label>
        <textarea id="content" rows={16} value={content} onChange={e => setContent(e.target.value)} required disabled={busy} />
        <p className="muted">{content.trim() ? content.trim().split(/\s+/).length : 0} words · dates recorded automatically</p>
        <div className="toolbar"><button disabled={busy || !title.trim() || !content.trim()}>{busy ? 'Saving...' : post ? 'Save changes' : 'Publish privately'}</button>
          <button type="button" onClick={cancel} disabled={busy}>Cancel</button></div>
      </form>
    </section>
  );
}
