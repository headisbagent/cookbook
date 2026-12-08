import { formatQuantity } from '../lib/scaling';
import { formatYield } from '../lib/formatting';
import type { Recipe } from '../lib/types';
import type { Quantity } from '../lib/types';

const recipe = document.querySelector<HTMLElement>('.recipe-document');
if (recipe) {
  const find = <T extends HTMLElement>(selector: string) => recipe.querySelector<T>(selector)!;
  const announce = (message: string) => { find('#recipe-announcement').textContent = message; };
  const originalServings = Number(recipe.dataset.originalServings);
  const servingsInput = find<HTMLInputElement>('#servings');
  let servings = originalServings;
  const yieldUnit = (recipe.dataset.yieldUnit || 'serving') as Recipe['yieldUnit'];

  function updateServings(next: number) {
    if (!Number.isFinite(next) || !Number.isInteger(next)) next = servings;
    servings = Math.min(1000, Math.max(1, next));
    servingsInput.value = String(servings);
    recipe!.querySelectorAll<HTMLElement>('[data-quantity]').forEach((quantity) => {
      if (!quantity.dataset.quantity) return;
      const amount = JSON.parse(quantity.dataset.quantity) as Quantity;
      quantity.textContent = formatQuantity(amount, quantity.dataset.scalable === 'true' ? servings / originalServings : 1);
    });
    find<HTMLButtonElement>('#servings-decrease').disabled = servings <= 1;
    find<HTMLButtonElement>('#servings-increase').disabled = servings >= 1000;
    announce(`Ingredients adjusted for ${formatYield(servings, yieldUnit)}. Cooking times and temperatures have not changed.`);
  }
  find('#servings-decrease').addEventListener('click', () => updateServings(servings - 1));
  find('#servings-increase').addEventListener('click', () => updateServings(servings + 1));
  servingsInput.addEventListener('change', () => updateServings(Number(servingsInput.value)));
  find<HTMLButtonElement>('#servings-decrease').disabled = servings <= 1;
  find<HTMLButtonElement>('#servings-increase').disabled = servings >= 1000;

  const ingredientChecks = Array.from(recipe.querySelectorAll<HTMLInputElement>('[data-ingredient-id]'));
  const storageKey = `cookbook:checklist:v1:${recipe.dataset.recipeId}`;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) ingredientChecks.forEach((input) => { input.checked = saved.includes(input.dataset.ingredientId); });
  } catch { /* A private browser or older saved value should never block cooking. */ }
  function saveChecks() {
    try { localStorage.setItem(storageKey, JSON.stringify(ingredientChecks.filter((input) => input.checked).map((input) => input.dataset.ingredientId))); } catch { /* Storage is optional. */ }
  }
  ingredientChecks.forEach((input) => input.addEventListener('change', saveChecks));
  find('#reset-ingredients').addEventListener('click', () => {
    ingredientChecks.forEach((input) => { input.checked = false; });
    saveChecks();
    announce('Ingredient checks cleared.');
  });
  find('#print-recipe').addEventListener('click', () => window.print());

  const steps = Array.from(recipe.querySelectorAll<HTMLElement>('[data-step-index]'));
  let currentStep = 0;
  let cooking = false;
  let wakeLock: { release: () => Promise<void> } | null = null;
  const wakeNavigator = navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } };
  async function requestWakeLock() {
    if (cooking && document.visibilityState === 'visible' && wakeNavigator.wakeLock) {
      try { wakeLock = await wakeNavigator.wakeLock.request('screen'); } catch { /* Browser permission and battery policy may deny this enhancement. */ }
    }
  }
  function renderStep(focus = true) {
    steps.forEach((step, index) => { step.classList.toggle('is-current', index === currentStep); });
    find('#cooking-progress-label').textContent = `Step ${currentStep + 1} of ${steps.length}`;
    find<HTMLProgressElement>('#cooking-progress').value = currentStep + 1;
    find('#step-count').textContent = `${currentStep + 1} / ${steps.length}`;
    find<HTMLButtonElement>('#previous-step').disabled = currentStep === 0;
    find('#next-step').textContent = currentStep === steps.length - 1 ? 'Finish cooking' : 'Next step';
    if (focus && cooking) steps[currentStep]?.focus({ preventScroll: false });
  }
  function exitCooking() {
    cooking = false;
    document.body.classList.remove('is-cooking-mode');
    if (wakeLock) { void wakeLock.release().catch(() => {}); wakeLock = null; }
    find('#enter-cooking').focus();
    announce('Cooking mode closed. Your ingredient checks are unchanged.');
  }
  find('#enter-cooking').addEventListener('click', () => {
    cooking = true;
    document.body.classList.add('is-cooking-mode');
    renderStep();
    void requestWakeLock();
    announce(`Cooking mode. Step ${currentStep + 1} of ${steps.length}.`);
  });
  find('#exit-cooking').addEventListener('click', exitCooking);
  find('#previous-step').addEventListener('click', () => { if (currentStep > 0) { currentStep--; renderStep(); } });
  find('#next-step').addEventListener('click', () => {
    if (currentStep < steps.length - 1) { currentStep++; renderStep(); }
    else { exitCooking(); announce('Cooking mode finished.'); }
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && cooking) exitCooking(); });
  document.addEventListener('visibilitychange', () => { void requestWakeLock(); });
  renderStep(false);

  const formatTimer = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const completedTimers = new Map<HTMLElement, string>();
  const timerAlert = find('#timer-alert');
  function renderTimerAlert() {
    timerAlert.hidden = completedTimers.size === 0;
    // Update the live region only when a timer finishes, resets, or is dismissed.
    find('#timer-alert-message').textContent = completedTimers.size
      ? `${completedTimers.size === 1 ? 'Timer finished' : 'Timers finished'}: ${[...completedTimers.values()].join('; ')}. Check your food before continuing.`
      : '';
  }
  find('#dismiss-timer-alert').addEventListener('click', () => {
    const lastTimer = [...completedTimers.keys()].at(-1);
    completedTimers.clear();
    renderTimerAlert();
    if (cooking) steps[currentStep]?.focus({ preventScroll: true });
    else lastTimer?.querySelector<HTMLButtonElement>('.timer-toggle')?.focus({ preventScroll: true });
  });
  recipe.querySelectorAll<HTMLElement>('[data-timer-seconds]').forEach((timer) => {
    const duration = Number(timer.dataset.timerSeconds);
    const label = timer.dataset.timerLabel || 'Recipe timer';
    const toggle = timer.querySelector<HTMLButtonElement>('.timer-toggle')!;
    const action = timer.querySelector<HTMLElement>('.timer-action')!;
    const display = timer.querySelector<HTMLElement>('.timer-display')!;
    let remaining = duration;
    let deadline: number | null = null;
    let interval: ReturnType<typeof setInterval> | undefined;
    function render() {
      display.textContent = formatTimer(remaining);
      action.textContent = deadline ? 'Pause timer' : remaining === 0 ? 'Start again' : remaining < duration ? 'Resume timer' : 'Start timer';
      toggle.setAttribute('aria-label', `${action.textContent}: ${label}, ${formatTimer(remaining)} remaining`);
      timer.classList.toggle('timer-running', deadline !== null);
      timer.classList.toggle('timer-complete', remaining === 0);
    }
    function tick() {
      if (!deadline) return;
      remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (remaining === 0) {
        clearInterval(interval);
        deadline = null;
        completedTimers.set(timer, label);
        renderTimerAlert();
      }
      render();
    }
    toggle.addEventListener('click', () => {
      if (deadline) {
        remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        deadline = null;
        clearInterval(interval);
      } else {
        if (completedTimers.delete(timer)) renderTimerAlert();
        if (remaining === 0) remaining = duration;
        deadline = Date.now() + remaining * 1000;
        interval = setInterval(tick, 250);
      }
      render();
    });
    timer.querySelector('.timer-reset')!.addEventListener('click', () => {
      clearInterval(interval);
      deadline = null;
      remaining = duration;
      if (completedTimers.delete(timer)) renderTimerAlert();
      render();
    });
  });
}
