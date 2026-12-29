// The gallery images of one project.
import { ask, checkFile, client, explain, fileRules, fileUrl, h, removeFiles, run, toast, upload } from './core.js';

export function gallery(projectId) {
  const list = h('ul', { class: 'gallery' });
  const section = h('section', { class: 'card', 'aria-labelledby': 'galleryTitle' },
    h('h2', { id: 'galleryTitle' }, 'Gallery images'), h('p', { class: 'help' }, 'Changes here are saved separately from the form above.'), list, addForm());

  const input = (props) => h('input', { type: 'text', maxlength: 300, ...props });

  async function guard(button, action, done) {
    button.disabled = true;
    try {
      await action();
      toast(done);
    } catch (error) {
      toast(explain(error), 'error');
    }
    button.disabled = false;
  }

  function item(image) {
    const alt = input({ value: image.alt, 'aria-label': 'Description', required: true });
    const altBn = input({ value: image.alt_bn ?? '', 'aria-label': 'Description (Bangla)', placeholder: 'Bangla (optional)' });
    const position = h('input', { type: 'number', step: 1, value: image.sort_order, 'aria-label': 'Position' });
    const save = h('button', { class: 'button button--small' }, 'Save image');
    const remove = h('button', {
      type: 'button', class: 'button button--small button--danger',
      onclick: async () => {
        if (!await ask('Delete this image?', 'It will be removed from the gallery for good.', 'Delete image')) return;
        guard(remove, async () => {
          await run(client.from('project_images').delete().eq('id', image.id).select().single());
          await removeFiles('images', [image.image_path]);
          await load();
        }, 'Image deleted.');
      },
    }, 'Delete image');
    return h('li', {}, h('img', { src: fileUrl('images', image.image_path), alt: image.alt, loading: 'lazy' }),
      h('form', {
        onsubmit: (event) => {
          event.preventDefault();
          guard(save, async () => {
            await run(client.from('project_images').update({ alt: alt.value.trim(), alt_bn: altBn.value.trim() || null, sort_order: Number(position.value) || 0 }).eq('id', image.id).select().single());
            await load();
          }, 'Image saved.');
        },
      }, alt, altBn, position, h('div', { class: 'actions' }, save, remove)));
  }

  async function load() {
    const { data } = await run(client.from('project_images').select('*').eq('project_id', projectId).order('sort_order').order('created_at'));
    list.replaceChildren(...(data.length ? data.map(item) : [h('li', { class: 'empty' }, 'No gallery images yet.')]));
    list.dataset.next = data.length ? Math.max(...data.map((image) => image.sort_order)) + 10 : 10;
  }

  function addForm() {
    const file = h('input', { type: 'file', id: 'galleryFile', accept: fileRules('images').types.join(','), required: true });
    const alt = h('input', { type: 'text', id: 'galleryAlt', maxlength: 300, required: true });
    const button = h('button', { class: 'button' }, 'Add image');
    const form = h('form', {
      class: 'gallery__add',
      onsubmit: (event) => {
        event.preventDefault();
        const problem = checkFile('images', file.files[0]);
        if (problem) {
          toast(problem, 'error');
          return;
        }
        guard(button, async () => {
          const path = await upload('images', 'projects', file.files[0]);
          try {
            await run(client.from('project_images').insert({ project_id: projectId, image_path: path, alt: alt.value.trim(), sort_order: Number(list.dataset.next) }));
          } catch (error) {
            await removeFiles('images', [path]);
            throw error;
          }
          form.reset();
          await load();
        }, 'Image added.');
      },
    }, h('div', { class: 'field' }, h('label', { for: 'galleryFile' }, 'New image'), file, h('p', { class: 'help' }, `${fileRules('images').text}.`)),
    h('div', { class: 'field' }, h('label', { for: 'galleryAlt' }, 'Description'), alt), button);
    return form;
  }

  load().catch((error) => list.replaceChildren(h('li', { class: 'form-error' }, explain(error))));
  return section;
}
