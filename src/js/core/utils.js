import dayjs from 'dayjs';

export function formatDate(dateString, template = 'MMM D, YYYY') {
  if (!dateString) {
    return '';
  }
  const parsed = dayjs(dateString);
  return parsed.isValid() ? parsed.format(template) : String(dateString);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, delay = 300) {
  let timerId = null;

  return (...args) => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
    }
    timerId = window.setTimeout(() => {
      fn(...args);
    }, delay);
  };
}