import type { Recipe, Collection } from '../lib/types';

const payload = document.querySelector('#library-data')?.textContent;
if (payload) {
  const { recipes, collections } = JSON.parse(payload) as { recipes: Recipe[]; collections: Collection[] };
  const search = document.querySelector<HTMLInputElement>('#search')!;
  const form = document.querySelector<HTMLFormElement>('#recipe-filters')!;
  const sort = document.querySelector<HTMLSelectElement>('#sort')!;
  const grid = document.querySelector<HTMLElement>('#recipe-grid')!;
  const count = document.querySelector<HTMLElement>('#result-count')!;
  const empty = document.querySelector<HTMLElement>('#empty-results')!;
  const facets = ['cuisines', 'categories', 'tags', 'equipment', 'type'] as const;
  const selects = facets.map(key => document.querySelector<HTMLSelectElement>(`#filter-${key}`)!);
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  sort.value = ['title', 'time', 'newest'].includes(params.get('sort') || '') ? params.get('sort')! : 'title';
  selects.forEach((select, index) => { const value = params.get(facets[index]) || ''; if ([...select.options].some(option => option.value === value)) select.value = value; });
  let collection = collections.find(item => item.id === params.get('collection'))?.id || '';
  const cards = new Map([...grid.querySelectorAll<HTMLElement>('[data-recipe-id]')].map(card => [card.dataset.recipeId!, card]));
  const normalize = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function update(syncUrl = true) {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    const values = selects.map(select => select.value);
    const chosenCollection = collections.find(item => item.id === collection);
    const sorted = [...recipes].sort((a, b) => sort.value === 'time' ? a.timing.totalMinutes - b.timing.totalMinutes : sort.value === 'newest' ? (b.revisions.at(-1)?.date || '').localeCompare(a.revisions.at(-1)?.date || '') : a.title.localeCompare(b.title));
    let visible = 0;
    for (const recipe of sorted) {
      const haystack = normalize([recipe.title, recipe.description, ...recipe.cuisines, ...recipe.categories, ...recipe.tags, ...recipe.equipment, ...recipe.ingredientGroups.flatMap(group => group.ingredients.map(ingredient => ingredient.name))].join(' '));
      const matches = words.every(word => haystack.includes(word)) && facets.every((key, index) => !values[index] || (key === 'type' ? values[index] === 'demo' ? recipe.isDemo : !recipe.isDemo : recipe[key].includes(values[index]))) && (!chosenCollection || chosenCollection.recipeIds.includes(recipe.id));
      const card = cards.get(recipe.id)!;
      card.hidden = !matches;
      grid.append(card);
      if (matches) visible++;
    }
    count.textContent = `${visible} ${visible === 1 ? 'recipe' : 'recipes'}${chosenCollection ? ` in ${chosenCollection.title}` : ' to explore'}`;
    empty.hidden = visible !== 0;
    document.querySelector<HTMLElement>('#empty-message')!.textContent = values[4] === 'personal' ? 'Your personal collection is ready for its first recipe. Add a recipe JSON file using the import guide.' : 'Try another ingredient or clear a filter to explore more recipes.';
    document.querySelectorAll<HTMLElement>('[data-collection-id]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.collectionId === collection)));
    if (syncUrl) {
      const next = new URLSearchParams();
      if (search.value.trim()) next.set('q', search.value.trim());
      selects.forEach((select,index) => { if (select.value) next.set(facets[index], select.value); });
      if (sort.value !== 'title') next.set('sort', sort.value);
      if (collection) next.set('collection', collection);
      const query = next.toString();
      history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
    }
  }
  function reset() { form.reset(); selects.forEach(select => select.value = ''); collection = ''; update(); }
  form.addEventListener('submit', event => { event.preventDefault(); update(); });
  search.addEventListener('input', () => update());
  sort.addEventListener('change', () => update());
  selects.forEach(select => select.addEventListener('change', () => update()));
  document.querySelector('#clear-filters')!.addEventListener('click', reset);
  document.querySelector('#empty-reset')!.addEventListener('click', reset);
  document.querySelectorAll<HTMLElement>('[data-collection-id]').forEach(button => {
    button.addEventListener('click', () => { collection = collection === button.dataset.collectionId ? '' : button.dataset.collectionId!; update(); document.querySelector('#recipes')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); });
  });
  document.addEventListener('keydown', event => { if (event.key === '/' && !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement || (event.target instanceof HTMLElement && event.target.isContentEditable))) { event.preventDefault(); search.focus(); } });
  update(false);
}
