import {emotions, finishes, state, changes, select} from '../lib/product.js';

class Picker extends HTMLElement {
  connectedCallback() {
    const emotion = this.localName === 'emotion-picker';
    this.key = emotion ? 'emotion' : 'finish';
    this.setAttribute('role','group');
    this.setAttribute('aria-label',emotion ? 'Light signal' : 'Band finish');
    for (const item of emotion ? emotions : finishes) {
      const button = document.createElement('button');
      button.className = 'chip';
      button.style.setProperty('--chip',item.color);
      button.dataset.value = item.id;
      button.setAttribute('aria-label',item.name);
      button.title = item.name;
      const dot = document.createElement('i');
      dot.setAttribute('aria-hidden','true');
      button.append(dot);
      if (!this.hasAttribute('compact')) button.append(item.name);
      button.addEventListener('click',() => select(this.key,item));
      this.append(button);
    }
    this.update();
    changes.addEventListener('change',this.update);
  }
  update = () => {
    for (const btn of this.children) btn.setAttribute('aria-pressed',btn.dataset.value === state[this.key].id);
  };
  disconnectedCallback() {
    changes.removeEventListener('change',this.update);
    this.replaceChildren();
  }
}
customElements.define('emotion-picker', class extends Picker {});
customElements.define('finish-picker', class extends Picker {});
