export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}
export function contentSize(content) {
  return (new Blob([content]).size / 1024).toFixed(2) + ' KiB';
}
