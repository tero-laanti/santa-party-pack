// Santa's Census on the phone (kind 'census'): an anonymous yes or no, and a
// guess of how many said yes.
'use strict';

VIEWS.census = (view) => {
  let yes = null;
  let guess = null;
  const problem = el('p', { class: 'error' });
  const button = el('button', { class: 'btn green send', text: 'Send' });
  const clock = el('div', { class: 'clock' });
  const yesBtn = el('button', { class: 'btn paper yn', text: 'YES' });
  const noBtn = el('button', { class: 'btn paper yn', text: 'NO' });
  const nums = Array.from({ length: view.n + 1 }, (_, k) => el('button', { class: 'n', text: String(k) }));
  const mark = () => {
    yesBtn.classList.toggle('on', yes === true);
    noBtn.classList.toggle('on', yes === false);
    nums.forEach((b, k) => b.classList.toggle('on', k === guess));
    problem.textContent = '';
  };
  yesBtn.addEventListener('click', () => { yes = true; mark(); });
  noBtn.addEventListener('click', () => { yes = false; mark(); });
  nums.forEach((b, k) => b.addEventListener('click', () => { guess = k; mark(); }));
  const submit = (quiet) => {
    if (button.disabled) return;
    if (yes === null || guess === null) {
      // Out of time: send whatever half is done.
      if (quiet && (yes !== null || guess !== null)) answer(view.id, { yes, guess });
      else if (!quiet) {
        problem.textContent = yes === null ? 'Tap YES or NO first.' : 'Now guess how many said yes.';
        // The line sits just above Send: on a short phone, scroll down to it.
        const main = $('#main');
        main.scrollTop = main.scrollHeight;
      }
      return;
    }
    button.disabled = true;
    button.textContent = 'Sending…';
    answer(view.id, { yes, guess });
    unstick(view.id, button, 'Send again');
  };
  button.addEventListener('click', () => submit(false));
  screen(
    el('div', { class: 'card prompt' }, el('span', { text: view.prompt }), clock),
    el('div', { class: 'yesno' }, yesBtn, noBtn),
    el('p', { class: 'hint', text: 'Nobody sees your answer, only the count.' }),
    el('p', { class: 'hint strong', text: `How many of the ${view.n} of you said yes?` }),
    el('div', { class: view.n > 11 ? 'nums many' : 'nums' }, ...nums),
    problem,
    button);
  countdown(view, (s) => { clock.textContent = `${s} s`; }, () => submit(true));
};
