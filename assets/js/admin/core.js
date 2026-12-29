// Shared by every admin page: the Supabase client, safe DOM building, messages and files.

const config = window.SUPABASE_CONFIG || {};
export const isConfigured = Boolean(config.url && config.publishableKey);
export const client = isConfigured ? window.supabase.createClient(config.url, config.publishableKey) : null;
export const NOT_CONFIGURED = 'Supabase is not connected yet. Add your project URL and publishable key to assets/js/supabase-config.js.';

/** Builds an element. Text always goes in as text, never as HTML, so stored content cannot run scripts. */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key === 'class') element.className = value;
    else if (key === 'value') element.value = value;
    else element.setAttribute(key, value === true ? '' : value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

/** Turns database and network errors into something the admin can act on. */
export function explain(error) {
  const known = {
    23505: 'An item with the same name, address or platform already exists.',
    23503: 'This is still used by other items. Move or delete those first.',
    23502: 'A required field is empty.',
    23514: 'One of the values is not allowed. Check the lengths, web addresses and dates.',
    42501: 'You do not have permission to do this. Try logging in again.',
    PGRST116: 'This item no longer exists, or you do not have permission to change it.',
    PGRST301: 'Your session has ended. Please log in again.',
  };
  if (known[error.code]) return known[error.code];
  if (/fetch|network/i.test(error.message || '')) return 'Could not reach the server. Check your internet connection and try again.';
  return error.message || 'Something went wrong. Please try again.';
}

/** Awaits a Supabase call and throws its error, so callers need only one try/catch. */
export async function run(query) {
  const result = await query;
  if (result.error) throw result.error;
  return result;
}

export async function isAdmin() {
  const { data } = await run(client.from('admin_users').select('user_id'));
  return data.length === 1;
}

export function toast(message, type = 'success') {
  const item = h('div', { class: `toast toast--${type}` },
    h('span', {}, `${type === 'error' ? '✕' : '✓'} ${message}`),
    h('button', { type: 'button', 'aria-label': 'Dismiss', onclick: () => item.remove() }, '×'));
  document.getElementById('toasts').append(item);
  setTimeout(() => item.remove(), type === 'error' ? 10000 : 4000);
}

/** Asks a question in a dialog. Resolves to true only when the action button is pressed. */
export function ask(title, text, action) {
  return new Promise((resolve) => {
    const dialog = h('dialog', { class: 'dialog', 'aria-labelledby': 'dialogTitle' },
      h('h2', { id: 'dialogTitle' }, title),
      h('p', {}, text),
      h('form', { method: 'dialog', class: 'actions' },
        h('button', { class: 'button', value: 'no' }, 'Cancel'),
        h('button', { class: 'button button--danger', value: 'yes' }, action)));
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'yes');
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

// ---------------------------------------------------------------- Files

const FILES = {
  images: { types: ['image/jpeg', 'image/png', 'image/webp'], size: 5, text: 'JPG, PNG or WebP, up to 5 MB' },
  documents: { types: ['application/pdf'], size: 10, text: 'PDF, up to 10 MB' },
};
export const fileRules = (bucket) => FILES[bucket];

/** Files are uploads ("projects/a.webp"), part of the website ("assets/...") or full addresses. */
const isUpload = (path) => Boolean(path) && !/^(https:|assets\/)/i.test(path);

export function fileUrl(bucket, path) {
  if (isUpload(path)) return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  return path.startsWith('assets/') ? `../${path}` : path;
}

export function checkFile(bucket, file) {
  const rules = FILES[bucket];
  return rules.types.includes(file.type) && file.size <= rules.size * 1024 * 1024 ? '' : `Choose a ${rules.text} file.`;
}

/** Large photos are resized and saved as WebP. The original is kept when that would not make it smaller. */
async function optimise(file) {
  if (!file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This image could not be read. It may be damaged.'); });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = h('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const smaller = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/webp', 0.85); });
  return smaller && smaller.size < file.size ? smaller : file;
}

export async function upload(bucket, folder, original) {
  const file = await optimise(original);
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[file.type];
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  await run(client.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: '31536000' }));
  return path;
}

/** Removes uploads that are no longer used. A failure only leaves an unused file behind, so it is not shown. */
export async function removeFiles(bucket, paths) {
  const uploads = paths.filter(isUpload);
  if (uploads.length) await client.storage.from(bucket).remove(uploads);
}
