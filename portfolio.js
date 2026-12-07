'use strict';

const controls = document.querySelector('.example-controls');
if (controls) {
  const buttons = Array.from(controls.querySelectorAll('button[data-example]'));
  function choose(selected) {
    for (const button of buttons) {
      const current = button === selected;
      button.setAttribute('aria-pressed', String(current));
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      if (panel) panel.hidden = !current;
    }
  }
  for (const button of buttons) {
    button.addEventListener('click', () => choose(button));
  }
  if (buttons.length) {
    choose(buttons.find(button => button.getAttribute('aria-pressed') === 'true') || buttons[0]);
    controls.hidden = false;
  }
}
