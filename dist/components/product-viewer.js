import {state, changes, photo, activeSignal, dials} from '../lib/product.js';

class ProductViewer extends HTMLElement {
  connectedCallback() {
    this.tabIndex=0;
    this.setAttribute('role','group');
    this.setAttribute('aria-label',this.getAttribute('label')+'. Drag or use the arrow keys to rotate. Home resets the view.');
    this.innerHTML='<div class="product-photo"><img draggable="false" alt=""><i></i></div><canvas class="viewer-canvas" aria-hidden="true"></canvas><span class="viewer-message" role="status"></span>';
    this.poster=this.querySelector('.product-photo');
    this.image=this.querySelector('img');
    this.canvas=this.querySelector('canvas');
    this.message=this.querySelector('.viewer-message');
    this.update();
    changes.addEventListener('change',this.update);
    this.events=new AbortController();
    const listen=(name,fn) => this.addEventListener(name,fn,{signal:this.events.signal});
    listen('pointerdown',e => {
      if (e.button!==0 || !e.isPrimary) return;
      this.activate();
      this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
      this.setPointerCapture(e.pointerId);
      this.studio?.hold(true);
    });
    listen('pointermove',e => {
      const prev=this.pointer;
      if (prev?.id===e.pointerId) {
        this.turn(e.clientX-prev.x,e.clientY-prev.y);
        prev.x=e.clientX; prev.y=e.clientY;
      }
    });
    const release=() => {this.pointer=null;this.studio?.hold(false)};
    listen('pointerup',release);
    listen('pointercancel',release);
    listen('lostpointercapture',release);
    listen('keydown',e => {
      const deltas={ArrowRight:[22,0],ArrowLeft:[-22,0],ArrowUp:[0,-14],ArrowDown:[0,14]};
      if (deltas[e.key]) {e.preventDefault();this.activate();this.turn(...deltas[e.key])}
      if (e.key==='Home') {e.preventDefault();this.studio?.reset()}
    });
    listen('webglcontextlost',() => this.fallback());
    this.observer=new IntersectionObserver(([entry]) => {
      clearTimeout(this.timer);
      if (entry.isIntersecting && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.timer=setTimeout(() => this.activate(),3500);
      }
    },{threshold:.4});
    this.observer.observe(this);
    this.canvas.addEventListener('webglcontextlost',() => this.fallback(),{signal:this.events.signal});
  }
  update=() => {
    this.image.src=photo('band');
    this.image.alt=state.finish.edition+' · '+dials[state.dial]+' · '+activeSignal().shade;
    this.studio?.update(state);
  };
  async activate() {
    if (this.loading || this.studio || this.unavailable) return;
    this.loading=true;
    try {
      const {createStudio}=await import('./studio.js');
      this.studio=await createStudio(this,this.canvas);
      this.studio.update(state,true);
      this.studio.hold(Boolean(this.pointer));
      if (this.pending) this.studio.drag(...this.pending);
      this.pending=null;
      this.classList.add('live');
    } catch(error) {this.fallback()}
    finally {this.loading=false}
  }
  fallback() {
    this.unavailable=true;
    this.classList.add('unavailable');
    this.studio?.dispose();
    this.studio=null;
    this.classList.remove('live');
    this.message.textContent='Studio image · 3D unavailable on this device';
    document.querySelectorAll('[data-rotate="'+this.id+'"]').forEach(button => {button.hidden=true});
  }
  turn(dx,dy) {
    if (this.studio) this.studio.drag(dx,dy);
    else {this.pending??=[0,0];this.pending[0]+=dx;this.pending[1]+=dy}
  }
  disconnectedCallback() {
    changes.removeEventListener('change',this.update);
    this.events.abort();this.observer.disconnect();clearTimeout(this.timer);this.studio?.dispose();
  }
}
customElements.define('product-viewer',ProductViewer);
