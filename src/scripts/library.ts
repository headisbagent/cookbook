import { compareCatalogEntries, type CatalogEntry, type CatalogCollection } from '../lib/catalog';

const payload = document.querySelector('#library-data')?.textContent;
if (payload) {
  const { recipes, collections } = JSON.parse(payload) as { recipes: CatalogEntry[]; collections: CatalogCollection[] };
  const search = document.querySelector<HTMLInputElement>('#search')!;
  const form = document.querySelector<HTMLFormElement>('#recipe-filters')!;
  const sort = document.querySelector<HTMLSelectElement>('#sort')!;
  const grid = document.querySelector<HTMLElement>('#recipe-grid')!;
  const count = document.querySelector<HTMLElement>('#result-count')!;
  const empty = document.querySelector<HTMLElement>('#empty-results')!;
  const collectionSelect = document.querySelector<HTMLSelectElement>('#filter-collection')!;
  const facets = ['cuisines', 'categories', 'tags', 'equipment', 'type'] as const;
  const selects = facets.map(key => document.querySelector<HTMLSelectElement>(`#filter-${key}`)!);
  const panel = document.querySelector<HTMLDetailsElement>('#filter-panel')!;
  const mobile = matchMedia('(max-width: 700px)');
  panel.open = !mobile.matches;
  mobile.addEventListener('change', event => { panel.open = !event.matches; });
  const revealCollection = () => { if (location.hash === '#collections') panel.open = true; };
  window.addEventListener('hashchange', revealCollection);
  document.querySelectorAll<HTMLAnchorElement>('a[href$="#collections"]').forEach(link => {
    link.addEventListener('click', () => { panel.open = true; });
  });
  revealCollection();
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  sort.value = ['title', 'time', 'newest'].includes(params.get('sort') || '') ? params.get('sort')! : 'title';
  selects.forEach((select, index) => { const requested = params.get(facets[index]); const value = facets[index] === 'type' && requested === 'all' ? '' : requested ?? select.value; if ([...select.options].some(option => option.value === value)) select.value = value; });
  collectionSelect.value = collections.find(item => item.id === params.get('collection'))?.id || '';
  const rows = new Map([...grid.querySelectorAll<HTMLElement>('[data-recipe-id]')].map(row => [row.dataset.recipeId!, row]));
  const normalize = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function update(syncUrl = true) {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    const values = selects.map(select => select.value);
    const chosenCollection = collections.find(item => item.id === collectionSelect.value);
    const sorted = [...recipes].sort((a, b) => compareCatalogEntries(a, b, sort.value));
    let visible = 0;
    for (const recipe of sorted) {
      const haystack = normalize([recipe.title, ...recipe.cuisines, ...recipe.categories, ...recipe.tags, ...recipe.equipment, ...recipe.ingredients].join(' '));
      const matches = words.every(word => haystack.includes(word)) && facets.every((key, index) => !values[index] || (key === 'type' ? values[index] === 'demo' ? recipe.isDemo : !recipe.isDemo : recipe[key].includes(values[index]))) && (!chosenCollection || chosenCollection.recipeIds.includes(recipe.id));
      const row = rows.get(recipe.id)!;
      row.hidden = !matches;
      grid.append(row);
      if (matches) visible++;
    }
    count.textContent = `${visible} ${visible === 1 ? 'recipe' : 'recipes'}${chosenCollection ? ` · ${chosenCollection.title}` : ''}`;
    empty.hidden = visible !== 0;
    const activeCount = values.filter(Boolean).length + Number(Boolean(chosenCollection));
    document.querySelector('#active-filter-count')!.textContent = activeCount ? ` (${activeCount})` : '';
    document.querySelector<HTMLElement>('#empty-message')!.textContent = values[4] === 'personal' && !recipes.some(recipe => !recipe.isDemo) ? 'No personal recipes.' : 'No matching recipes.';
    if (syncUrl) {
      const next = new URLSearchParams();
      if (search.value.trim()) next.set('q', search.value.trim());
      selects.forEach((select,index) => { if (select.value) next.set(facets[index], select.value); });
      if (!selects[4].value) next.set('type', 'all');
      if (sort.value !== 'title') next.set('sort', sort.value);
      if (collectionSelect.value) next.set('collection', collectionSelect.value);
      const query = next.toString();
      history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
    }
  }
  function reset() { form.reset(); update(); }
  form.addEventListener('submit', event => { event.preventDefault(); update(); });
  search.addEventListener('input', () => update());
  sort.addEventListener('change', () => update());
  selects.forEach(select => select.addEventListener('change', () => update()));
  collectionSelect.addEventListener('change', () => update());
  document.querySelector('#clear-filters')!.addEventListener('click', reset);
  document.querySelector('#empty-reset')!.addEventListener('click', reset);
  document.addEventListener('keydown', event => { if (event.key === '/' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement || (event.target instanceof HTMLElement && event.target.isContentEditable))) { event.preventDefault(); search.focus(); } });
  update(false);
}
