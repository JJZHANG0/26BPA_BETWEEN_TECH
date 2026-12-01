import './components/pickers.js';
import './components/product-viewer.js';
import {state,changes,photo,activeSignal,dials} from './lib/product.js';

const all = selector => [...document.querySelectorAll(selector)];
const text = (selector,value) => all(selector).forEach(node => {node.textContent=value});
let angle='full';
function updateEdition() {
  const image=document.querySelector('[data-edition-image]');
  image.src=photo(angle==='full' ? 'band' : 'detail');
  image.parentElement.classList.toggle('detail',angle==='detail');
  image.alt=state.finish.edition+' · '+dials[state.dial]+(angle==='full' ? ' full view' : ' close-up');
}
function updatePage() {
  const {finish}=state;
  const emotion=activeSignal();
  document.documentElement.dataset.dial=state.dial;
  document.documentElement.style.setProperty('--light',emotion.color);
  for (const [key,value] of Object.entries({
    'dial-name':dials[state.dial],'emotion-name':emotion.name,'color-name':emotion.shade,hex:emotion.color,
    meaning:emotion.meaning,'finish-name':finish.name,edition:finish.edition,material:finish.material
  })) text('[data-'+key+']',value);
  document.querySelector('.signal-detail img').src=photo('detail');
  text('#send','Send my '+state.signals.self.name+' light');
  updateEdition();
}
changes.addEventListener('change',updatePage);
updatePage();
all('[data-angle]').forEach(button => button.addEventListener('click',() => {
  angle=button.dataset.angle;
  all('[data-angle]').forEach(el => el.setAttribute('aria-pressed',el===button));
  updateEdition();
}));
for (const button of all('[data-rotate]')) {
  button.addEventListener('click',() => {
    const view=document.getElementById(button.dataset.rotate);
    view.activate();view.turn(-38,0);view.focus({preventScroll:true});
  });
}

const sensorNotes={
  'Optical windows':'Set into a smooth, skin-facing island.',
  'Charging contacts':'Two recessed contacts meet the magnetic charger.'
};
function inspect(button) {
  const name=button.dataset.detail;
  all('.hotspot').forEach(el => el.setAttribute('aria-pressed',el===button));
  text('.sensor-caption strong',name);text('.sensor-caption small',sensorNotes[name]);
}
for (const button of all('.hotspot')) {
  for(const event of ['click','focus','pointerenter']) button.addEventListener(event,() => inspect(button));
}
const send=document.querySelector('#send');
let deliveryTimer;
send.addEventListener('click',() => {
  const signal=state.signals.self;
  clearTimeout(deliveryTimer);
  const receiver=document.getElementById('receiver');
  receiver.classList.remove('received');
  send.disabled=true;
  text('#receipt','Sending '+signal.name.toLowerCase()+' light…');
  deliveryTimer=setTimeout(() => {
    receiver.style.setProperty('--received',signal.color);
    receiver.classList.add('received');
    text('#receipt',signal.name+' received · '+signal.shade);
    send.disabled=false;
  },matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 650);
});
const reveal=new IntersectionObserver(entries => {
  entries.filter(entry => entry.isIntersecting).forEach(entry => {
    entry.target.classList.add('seen');reveal.unobserve(entry.target);
  });
},{threshold:.12});
all('.design,.sensing,.editions,.demo').forEach(section => reveal.observe(section));

const nav=document.querySelector('#sections');
const menu=document.querySelector('.menu-toggle');
function toggleNav(open) {
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('expanded',open);
}
menu.addEventListener('click',() => toggleNav(menu.getAttribute('aria-expanded')!=='true'));
nav.addEventListener('click',() => toggleNav(false));
document.addEventListener('keydown',event => {
  if(event.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {
    toggleNav(false);menu.focus();
  }
});
document.addEventListener('pointerdown',event => {
  if(!event.target.closest('header')) toggleNav(false);
});
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
let manualPause=false;
function syncMotion() {
  const paused=manualPause || systemMotion.matches;
  document.documentElement.classList.toggle('motion-paused',paused);
  for (const button of all('[data-motion]')) {
    button.hidden=systemMotion.matches;
    button.setAttribute('aria-pressed',paused);
    button.setAttribute('aria-label',paused?'Resume automatic motion':'Pause automatic motion');
    button.title=button.getAttribute('aria-label');
    button.querySelector('path').setAttribute('d',paused?'m8 5 10 7-10 7z':'M9 6v12M15 6v12');
  }
  document.dispatchEvent(new Event('studio-motion'));
}
all('[data-motion]').forEach(button=>button.addEventListener('click',()=>{manualPause=!manualPause;syncMotion()}));
systemMotion.addEventListener('change',syncMotion);
syncMotion();
