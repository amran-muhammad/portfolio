// Builds a form from a module's fields, and reads it back as a database row.
import { checkFile, client, explain, fileRules, fileUrl, h, run, toast, upload } from './core.js';

export const slugify = (text) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120).replace(/-+$/, '');

const pad = (number) => String(number).padStart(2, '0');
function toLocalInput(iso) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
const splitText = (text, separator) => text.split(separator).map((part) => part.trim()).filter(Boolean);

/** Returns { node, read } for one input. read() gives the value to save. */
function buildInput(field, value, isNew, common) {
  const text = (props = {}) => h('input', { ...common, type: 'text', maxlength: field.max, value: value ?? '', ...props });
  const plain = (node) => ({ node, read: () => node.value.trim() || null });

  switch (field.type) {
    case 'textarea':
    case 'markdown':
      return plain(h('textarea', { ...common, rows: field.rows || (field.type === 'markdown' ? 14 : 4), maxlength: field.max, value: value ?? '' }));
    case 'list':
    case 'lines': {
      const lines = field.type === 'lines';
      const joined = (value || []).join(lines ? '\n' : ', ');
      const node = lines ? h('textarea', { ...common, rows: 5, value: joined }) : text({ value: joined });
      return {
        node,
        read: () => {
          const parts = splitText(node.value, lines ? '\n' : ',');
          return parts.length || !field.optionalList ? parts : null;
        },
      };
    }
    case 'checkbox': {
      const node = h('input', { ...common, type: 'checkbox' });
      node.checked = Boolean(value);
      return { node, read: () => node.checked };
    }
    case 'number': {
      const node = text({ type: 'number', step: 1, min: field.min ?? -100000, max: field.max ?? 100000, maxlength: null, value: value ?? (field.name === 'sort_order' ? 0 : '') });
      return { node, read: () => (node.value === '' ? (field.name === 'sort_order' ? 0 : null) : Number(node.value)) };
    }
    case 'date':
      return plain(text({ type: 'date' }));
    case 'datetime': {
      const node = text({ type: 'datetime-local', value: value ? toLocalInput(value) : '' });
      return { node, read: () => (node.value ? new Date(node.value).toISOString() : null) };
    }
    case 'email':
    case 'tel':
      return plain(text({ type: field.type, pattern: field.pattern, title: field.help }));
    case 'url':
      return plain(text({ type: 'url', maxlength: 2000, pattern: 'https?://.+', placeholder: 'https://', title: 'Start with https://' }));
    case 'slug':
      return plain(text({ maxlength: 120, pattern: '[a-z0-9]+(-[a-z0-9]+)*', title: 'Small letters, numbers and single dashes', 'data-auto': isNew }));
    case 'select':
    case 'relation': {
      const node = h('select', common, field.options.map(([key, label]) => h('option', { value: key }, label)));
      node.value = value ?? '';
      return plain(node);
    }
    default:
      return plain(text());
  }
}

function buildFile(field, current, common) {
  const rules = fileRules(field.bucket);
  const preview = h('div', { class: 'file__preview' });
  const input = h('input', { ...common, type: 'file', accept: rules.types.join(',') });
  const remove = h('button', { type: 'button', class: 'button button--small' }, 'Remove file');
  let path = current ?? null;
  let blobUrl = null;

  function show() {
    const chosen = input.files[0];
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = chosen ? URL.createObjectURL(chosen) : null;
    const url = blobUrl || (path && fileUrl(field.bucket, path));
    remove.hidden = !url;
    if (!url) preview.replaceChildren(h('span', { class: 'muted' }, 'No file yet'));
    else if (field.bucket === 'images') preview.replaceChildren(h('img', { src: url, alt: `${field.label} preview` }));
    else preview.replaceChildren(h('a', { href: url, target: '_blank', rel: 'noopener' }, chosen ? chosen.name : 'Open the current file'));
  }
  input.addEventListener('change', () => {
    const problem = input.files[0] ? checkFile(field.bucket, input.files[0]) : '';
    if (problem) {
      toast(problem, 'error');
      input.value = '';
    }
    show();
  });
  remove.addEventListener('click', () => {
    if (input.files.length) input.value = '';
    else path = null;
    show();
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  show();
  return {
    node: h('div', { class: 'file' }, preview, h('div', {}, input, remove)),
    help: `${rules.text}.`,
    file: { field, current: current ?? null, chosen: () => input.files[0], path: () => path },
  };
}

/** Uploads an image and adds it to the text at the cursor. */
function imageButton(field, area) {
  const input = h('input', { type: 'file', accept: fileRules('images').types.join(','), hidden: true, tabindex: -1, 'aria-label': `Image for ${field.label}` });
  const button = h('button', { type: 'button', class: 'button button--small', onclick: () => input.click() }, 'Insert image');
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const problem = checkFile('images', file);
    if (problem) {
      toast(problem, 'error');
    } else {
      button.disabled = true;
      try {
        const path = await upload('images', field.folder, file);
        area.setRangeText(`\n![Describe this image](${fileUrl('images', path)})\n`, area.selectionStart, area.selectionEnd, 'end');
        area.dispatchEvent(new Event('input', { bubbles: true }));
        toast('Image added. Replace "Describe this image" with a short description.');
      } catch (error) {
        toast(explain(error), 'error');
      }
      button.disabled = false;
    }
    input.value = '';
  });
  return [input, button];
}

export async function loadRelations(fields) {
  return Promise.all(fields.map(async (field) => {
    if (field.type !== 'relation') return field;
    const { data } = await run(client.from(field.table).select('id, name').order('sort_order'));
    return { ...field, options: [['', 'Choose one'], ...data.map((item) => [item.id, item.name])] };
  }));
}

/** Returns { nodes, read, files } for all fields. Call loadRelations first. */
export function buildFields(fields, row, isNew, prefix = 'field') {
  const readers = {};
  const files = [];
  const inputs = {};

  function add(field) {
    const id = `${prefix}-${field.name}`;
    const helpText = field.help || (field.type === 'markdown' ? 'Markdown: ## heading, **bold**, *italic*, - list, `code`, [link](https://...).' : field.type === 'list' ? 'Separate with commas.' : '');
    const common = { id, name: field.name, required: field.required && field.type !== 'checkbox', 'aria-describedby': helpText || field.type === 'file' ? `${id}-help` : null };
    const built = field.type === 'file' ? buildFile(field, row[field.name], common) : buildInput(field, row[field.name], isNew, common);
    if (built.file) files.push(built.file);
    else {
      readers[field.name] = built.read;
      inputs[field.name] = built.node;
    }
    const label = h('label', { for: id }, field.label, common.required ? h('span', { class: 'required', 'aria-hidden': 'true' }, ' *') : null);
    const help = built.help || helpText ? h('p', { class: 'help', id: `${id}-help` }, built.help || helpText) : null;
    if (field.type === 'checkbox') return h('div', { class: 'field field--check' }, built.node, label, help);
    return h('div', { class: 'field' }, label, built.node, field.type === 'markdown' ? imageButton(field, built.node) : null, help);
  }

  const nodes = fields.map(add);
  const bangla = fields.filter((field) => field.bn).map((field) => add({ ...field, name: `${field.name}_bn`, label: `${field.label} (Bangla)`, required: false, optionalList: true, help: undefined }));
  if (bangla.length) {
    nodes.push(h('details', { class: 'bangla' }, h('summary', {}, 'Bangla text (optional)'),
      h('p', { class: 'help' }, 'The website shows the English text when a Bangla field is empty.'), bangla));
  }

  // New items get their address from the title until someone types one.
  for (const field of fields.filter((item) => item.type === 'slug' && isNew)) {
    const slug = inputs[field.name];
    let typed = false;
    slug.addEventListener('input', () => { typed = true; });
    inputs[field.from].addEventListener('input', () => { if (!typed) slug.value = slugify(inputs[field.from].value); });
  }

  return {
    nodes,
    files,
    read: () => Object.fromEntries(Object.entries(readers).map(([name, read]) => [name, read()])),
  };
}

/** Uploads newly chosen files. "created" is what to remove if saving fails, "replaced" if it succeeds. */
export async function saveFiles(files, values) {
  const created = [];
  const replaced = [];
  for (const file of files) {
    const { bucket, folder, name } = file.field;
    values[name] = file.path();
    if (file.chosen()) {
      values[name] = await upload(bucket, folder, file.chosen()).catch((error) => { throw Object.assign(error, { created }); });
      created.push([bucket, values[name]]);
    }
    if (file.current && file.current !== values[name]) replaced.push([bucket, file.current]);
  }
  return { created, replaced };
}
