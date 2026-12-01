import {emotions, finishes, dials, state, changes, select, activeSignal, setSignal} from '../lib/product.js';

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
      button.addEventListener('click',() => emotion ? setSignal(item) : select('finish',item));
      this.append(button);
    }
    this.update();
    changes.addEventListener('change',this.update);
  }
  update = () => {
    const emotion = this.key === 'emotion';
    const current = emotion ? activeSignal() : state.finish;
    if (emotion) this.setAttribute('aria-label',dials[state.dial]+' emotion');
    for (const btn of this.children) btn.setAttribute('aria-pressed',btn.dataset.value === current.id);
  };
  disconnectedCallback() {
    changes.removeEventListener('change',this.update);
    this.replaceChildren();
  }
}
customElements.define('emotion-picker', class extends Picker {});
customElements.define('finish-picker', class extends Picker {});

class DialPicker extends HTMLElement {
  connectedCallback() {
    this.setAttribute('role','group');
    this.setAttribute('aria-label','Choose a dial on your band');
    for (const [side,name] of Object.entries(dials)) {
      const button=document.createElement('button');
      button.type='button';
      button.dataset.side=side;
      const dot=document.createElement('i');
      dot.setAttribute('aria-hidden','true');
      button.append(dot,name);
      button.addEventListener('click',() => select('dial', side));
      this.append(button);
    }
    changes.addEventListener('change',this.update);
    this.update();
  }
  update=() => {
    for (const button of this.children) {
      const side=button.dataset.side;
      const signal=state.signals[side];
      button.style.setProperty('--dial-color',signal.color);
      button.setAttribute('aria-pressed',side===state.dial);
      button.setAttribute('aria-label',dials[side]+' · '+signal.name);
      button.title=dials[side]+' · '+signal.name;
    }
  };
  disconnectedCallback() {
    changes.removeEventListener('change',this.update);
    this.replaceChildren();
  }
}
customElements.define('dial-picker',DialPicker);
