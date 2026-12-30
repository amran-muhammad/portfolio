// The admin dashboard: access check, navigation, lists and forms.
import { ask, client, explain, h, isAdmin, isConfigured, removeFiles, run, toast } from './core.js';
import { buildFields, loadRelations, saveFiles } from './form.js';
import { gallery } from './gallery.js';
import { modules } from './modules.js';

const PAGE_SIZE = 20;
const main = document.getElementById('main');
const sidebar = document.getElementById('sidebar');
const formatDate = (value) => new Date(`${value}T00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
const formatTime = (value) => new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const link = (href, text, className) => h('a', { href, class: className }, text);

let route = '';
let dirty = false;
let visit = 0; // Stops a slow page from replacing one opened after it.

// ---------------------------------------------------------------- Overview

async function overview() {
  const counted = modules.filter((module) => module.count);
  const count = async (query) => (await run(query)).count;
  const head = (table) => client.from(table).select('id', { count: 'exact', head: true });
  const [recent, unread, ...totals] = await Promise.all([
    run(client.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(5)),
    count(head('contact_messages').eq('is_read', false)),
    ...counted.map((module) => count(head(module.table))),
  ]);
  return [
    h('h1', {}, 'Overview'),
    h('div', { class: 'tiles' }, counted.map((module, index) => h('a', { class: 'tile', href: `#/${module.id}` },
      h('span', {}, module.title), h('strong', {}, String(totals[index])), module.messages ? h('small', {}, `${unread} unread`) : null))),
    h('section', { class: 'card', 'aria-labelledby': 'recentTitle' }, h('h2', { id: 'recentTitle' }, 'Recent messages'),
      recent.data.length
        ? h('ul', { class: 'recent' }, recent.data.map((message) => h('li', {}, link(`#/messages/${message.id}`, message.subject),
          h('span', { class: 'muted' }, `${message.name}, ${formatTime(message.created_at)}`), message.is_read ? null : badge('Unread', 'draft'))))
        : h('p', { class: 'empty' }, 'No messages yet.')),
  ];
}

// ---------------------------------------------------------------- Lists

const badge = (text, type) => h('span', { class: `badge badge--${type}` }, text);

function status(row) {
  if (!row.is_published) return badge('Draft', 'draft');
  return row.published_at && new Date(row.published_at) > new Date() ? badge('Scheduled', 'draft') : badge('Published', 'live');
}

async function removeItem(module, row) {
  if (!await ask(`Delete this ${module.one}?`, `"${row[module.name]}" will be deleted for good.`, 'Delete')) return false;
  try {
    // Gallery rows go with their project, so note their files first.
    const images = module.gallery ? (await run(client.from('project_images').select('image_path').eq('project_id', row.id))).data.map((image) => image.image_path) : [];
    await run(client.from(module.table).delete().eq('id', row.id).select().single());
    for (const field of module.fields.filter((item) => item.type === 'file')) await removeFiles(field.bucket, [row[field.name]]);
    await removeFiles('images', images);
    toast(`The ${module.one} was deleted.`);
    return true;
  } catch (error) {
    toast(explain(error), 'error');
    return false;
  }
}

async function list(module) {
  const columns = module.columns || [];
  const fields = await loadRelations(module.fields.filter((field) => ['relation', 'select'].includes(field.type)));
  const names = Object.fromEntries(fields.map((field) => [field.name, Object.fromEntries(field.options)]));
  const hasStatus = module.fields.some((field) => field.name === 'is_published');
  const body = h('tbody');
  const pager = h('div', { class: 'pager' });
  const search = h('input', { type: 'search', placeholder: 'Search', 'aria-label': `Search ${module.title.toLowerCase()}` });
  const unread = h('input', { type: 'checkbox', id: 'unreadOnly' });
  const width = columns.length + 2 + Number(hasStatus);
  let page = 0;
  let request = 0;

  function cell(row, name) {
    const value = row[name];
    if (name === 'is_read') return value ? badge('Read', 'live') : badge('Unread', 'draft');
    if (name === 'end_date' && !value) return 'Present';
    if (value === null || value === '') return '–';
    if (names[name]) return names[name][value];
    if (name.endsWith('_date')) return formatDate(value);
    if (name.endsWith('_at')) return formatTime(value);
    return String(value);
  }

  async function load() {
    const current = ++request;
    body.replaceChildren(...[1, 2, 3].map(() => h('tr', { class: 'skeleton', 'aria-hidden': 'true' }, h('td', { colspan: width }, h('span')))));
    try {
      let query = client.from(module.table).select(module.select || '*', { count: 'exact' });
      const term = search.value.trim();
      if (term) query = query.ilike(module.name, `%${term.replace(/[\\%_]/g, '\\$&')}%`);
      if (module.messages && unread.checked) query = query.eq('is_read', false);
      for (const [column, ascending] of module.order) query = query.order(column, { ascending });
      const { data, count } = await run(query.order('id').range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1));
      if (current !== request) return;
      if (!data.length && page) {
        page -= 1;
        await load();
        return;
      }
      body.replaceChildren(...data.map((row) => h('tr', {},
        h('td', {}, link(`#/${module.id}/${row.id}`, names[module.name] ? names[module.name][row[module.name]] : row[module.name])),
        columns.map(([name, label]) => h('td', { 'data-label': label }, cell(row, name))),
        hasStatus ? h('td', { 'data-label': 'Status' }, status(row)) : null,
        h('td', { class: 'row-actions' }, hasStatus ? publishButton(row) : null,
          h('button', { type: 'button', class: 'button button--small button--danger', 'aria-label': `Delete ${row[module.name]}`, onclick: async () => { if (await removeItem(module, row)) load(); } }, 'Delete')))));
      if (!data.length) body.append(h('tr', {}, h('td', { colspan: width, class: 'empty' }, term || unread.checked ? 'Nothing matches.' : `No ${module.title.toLowerCase()} yet.`)));
      const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
      const turn = (step, text) => h('button', { type: 'button', class: 'button button--small', disabled: page + step < 0 || page + step >= pages, onclick: () => { page += step; load(); } }, text);
      pager.replaceChildren(h('span', { class: 'muted' }, `${count} in total`), ...(pages > 1 ? [turn(-1, 'Previous'), `Page ${page + 1} of ${pages}`, turn(1, 'Next')] : []));
    } catch (error) {
      if (current !== request) return;
      body.replaceChildren(h('tr', {}, h('td', { colspan: width, class: 'form-error' }, explain(error), ' ',
        h('button', { type: 'button', class: 'button button--small', onclick: load }, 'Try again'))));
    }
  }

  function publishButton(row) {
    const button = h('button', {
      type: 'button', class: 'button button--small', 'aria-label': `${row.is_published ? 'Unpublish' : 'Publish'} ${row[module.name]}`,
      onclick: async () => {
        button.disabled = true;
        try {
          await run(client.from(module.table).update({ is_published: !row.is_published }).eq('id', row.id).select().single());
          toast(row.is_published ? 'Hidden from the website.' : 'Published.');
          await load();
        } catch (error) {
          toast(explain(error), 'error');
          button.disabled = false;
        }
      },
    }, row.is_published ? 'Unpublish' : 'Publish');
    return button;
  }

  let timer;
  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { page = 0; load(); }, 250);
  });
  unread.addEventListener('change', () => { page = 0; load(); });
  load();

  const nameField = module.fields.find((field) => field.name === module.name);
  return [
    h('div', { class: 'heading' }, h('h1', {}, module.title), module.messages ? null : link(`#/${module.id}/new`, `Add ${module.one}`, 'button button--primary')),
    h('div', { class: 'filters' }, search, module.messages ? h('label', { for: 'unreadOnly' }, unread, ' Unread only') : null),
    h('div', { class: 'card card--table' }, h('table', {}, h('thead', {}, h('tr', {},
      h('th', { scope: 'col' }, nameField ? nameField.label : 'Subject'), columns.map(([, label]) => h('th', { scope: 'col' }, label)),
      hasStatus ? h('th', { scope: 'col' }, 'Status') : null, h('th', { scope: 'col' }, h('span', { class: 'visually-hidden' }, 'Actions')))), body)),
    pager,
  ];
}

// ---------------------------------------------------------------- Forms

async function edit(module, id) {
  const isNew = id === 'new';
  const [fields, row] = await Promise.all([
    loadRelations(module.fields),
    isNew ? {} : run(client.from(module.table).select('*').eq('id', id).single()).then((result) => result.data),
  ]);
  const built = buildFields(fields, row, isNew);
  const save = h('button', { class: 'button button--primary' }, 'Save');
  const problem = h('p', { class: 'form-error', role: 'alert' });


  const form = h('form', { class: 'card', oninput: () => { dirty = true; } }, built.nodes, problem,
    h('div', { class: 'actions' }, save, module.single ? null : link(`#/${module.id}`, 'Cancel', 'button'),
      isNew || module.single ? null : h('button', {
        type: 'button', class: 'button button--danger actions__end',
        onclick: async () => {
          if (!await removeItem(module, row)) return;
          dirty = false;
          location.hash = `#/${module.id}`;
        },
      }, 'Delete')));
  // Browsers cannot focus an invalid field inside closed details, so open them.
  form.addEventListener('invalid', (event) => { event.target.closest('details')?.setAttribute('open', ''); }, true);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    problem.textContent = '';
    const values = built.read();
    const missing = fields.find((field) => field.required && (values[field.name] === null || values[field.name] === undefined));
    if (missing) {
      problem.textContent = `${missing.label} cannot be empty.`;
      return;
    }
    if (values.end_date && values.end_date < values.start_date) {
      problem.textContent = 'The end date must be after the start date.';
      return;
    }
    save.disabled = true;
    save.textContent = 'Saving...';
    let created = [];
    try {
      const files = await saveFiles(built.files, values);
      created = files.created;
      const query = isNew ? client.from(module.table).insert(values) : client.from(module.table).update(values).eq('id', id);
      const { data } = await run(query.select().single());
      created = [];
      for (const [bucket, path] of files.replaced) await removeFiles(bucket, [path]);
      dirty = false;
      toast('Saved.');
      const next = module.single ? `#/${module.id}` : isNew && module.gallery ? `#/${module.id}/${data.id}` : `#/${module.id}`;
      if (location.hash === next) show();
      else location.hash = next;
    } catch (error) {
      for (const [bucket, path] of error.created || created) await removeFiles(bucket, [path]);
      problem.textContent = explain(error);
      save.disabled = false;
      save.textContent = 'Save';
    }
  });

  return [
    h('h1', {}, module.single ? module.title : `${isNew ? 'Add' : 'Edit'} ${module.one}`),
    form,
    module.gallery ? (isNew ? h('p', { class: 'help' }, 'Save the project first. Then you can add gallery images.') : gallery(id)) : null,
  ];
}

// ---------------------------------------------------------------- One message

async function message(module, id) {
  const { data: row } = await run(client.from(module.table).select('*').eq('id', id).single());
  const setRead = (value) => run(client.from(module.table).update({ is_read: value }).eq('id', id).select().single());
  if (!row.is_read) await setRead(true);
  const reply = `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(`Re: ${row.subject}`)}`;
  return [
    h('h1', {}, row.subject),
    h('article', { class: 'card' },
      h('p', {}, h('strong', {}, row.name), ` (${row.email})`),
      h('p', { class: 'muted' }, formatTime(row.created_at)),
      h('p', { class: 'message' }, row.message),
      h('div', { class: 'actions' }, link(reply, 'Reply by email', 'button button--primary'),
        h('button', {
          type: 'button', class: 'button',
          onclick: async () => {
            try {
              await setRead(false);
              toast('Marked as unread.');
              location.hash = '#/messages';
            } catch (error) {
              toast(explain(error), 'error');
            }
          },
        }, 'Mark as unread'),
        link('#/messages', 'Back to messages', 'button'),
        h('button', { type: 'button', class: 'button button--danger actions__end', onclick: async () => { if (await removeItem(module, row)) location.hash = '#/messages'; } }, 'Delete'))),
  ];
}

// ---------------------------------------------------------------- Navigation

async function show() {
  const current = ++visit;
  route = location.hash;
  dirty = false;
  const [id, item] = route.replace(/^#\//, '').split('/');
  const module = modules.find((entry) => entry.id === id);
  for (const entry of sidebar.querySelectorAll('a')) {
    if (entry.getAttribute('href') === `#/${module ? id : ''}`) entry.setAttribute('aria-current', 'page');
    else entry.removeAttribute('aria-current');
  }
  setMenu(false);
  main.replaceChildren(h('p', { class: 'muted', role: 'status' }, 'Loading...'));
  try {
    let nodes;
    if (!module) nodes = await overview();
    else if (module.single) nodes = await edit(module, 1);
    else if (!item) nodes = await list(module);
    else if (module.messages) nodes = await message(module, item);
    else nodes = await edit(module, item);
    if (current !== visit) return;
    main.replaceChildren(...nodes.filter(Boolean));
    document.title = `${main.querySelector('h1').textContent} | Portfolio admin`;
    main.focus();
  } catch (error) {
    if (current !== visit) return;
    main.replaceChildren(h('h1', {}, 'This page could not be loaded'), h('p', { class: 'form-error', role: 'alert' }, explain(error)),
      h('button', { type: 'button', class: 'button', onclick: show }, 'Try again'));
  }
}

const menuButton = document.getElementById('menuButton');
function setMenu(open) {
  sidebar.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

let returning = false;
window.addEventListener('hashchange', async () => {
  if (returning) {
    returning = false;
    return;
  }
  if (dirty && location.hash !== route) {
    const target = location.hash;
    returning = true;
    location.hash = route;
    if (!await ask('Leave without saving?', 'Your changes on this page will be lost.', 'Leave page')) return;
    dirty = false;
    location.hash = target;
    return;
  }
  show();
});
window.addEventListener('beforeunload', (event) => { if (dirty) event.preventDefault(); });

// ---------------------------------------------------------------- Start

function goToLogin() {
  dirty = false;
  location.replace('login.html');
}

const themeButton = document.getElementById('themeButton');
function labelTheme() {
  themeButton.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
}

async function start() {
  // This only decides what to show. The database rules are what protect the data.
  if (!isConfigured) return goToLogin();
  const { data } = await client.auth.getSession();
  if (!data.session) return goToLogin();
  if (!await isAdmin()) {
    await client.auth.signOut();
    return goToLogin();
  }
  client.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') goToLogin(); });

  sidebar.append(link('#/', 'Overview'), ...modules.map((module) => link(`#/${module.id}`, module.title)));
  menuButton.addEventListener('click', () => setMenu(!sidebar.classList.contains('is-open')));
  labelTheme();
  themeButton.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
    labelTheme();
  });
  document.getElementById('logoutButton').addEventListener('click', async () => {
    if (dirty && !await ask('Log out without saving?', 'Your changes on this page will be lost.', 'Log out')) return;
    dirty = false;
    await client.auth.signOut();
    goToLogin();
  });
  document.getElementById('boot').remove();
  document.getElementById('layout').hidden = false;
  return show();
}

start().catch((error) => { document.getElementById('boot').textContent = explain(error); });
