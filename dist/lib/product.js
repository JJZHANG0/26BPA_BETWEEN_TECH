// Material names are part of the GLB contract. See web/README.md when replacing the mesh.
export const modelURL = new URL('../assets/BETWEEN.glb', import.meta.url);
export const emotions = [
  {id:'joy', name:'Joy', color:'#FFC8D8', shade:'Macaron Soft Pink', meaning:'A bright moment you want to share.'},
  {id:'sadness', name:'Sadness', color:'#C4D4E8', shade:'Misty Gray Blue', meaning:'A quiet way to ask for comfort.'},
  {id:'anger', name:'Anger', color:'#E8988A', shade:'Orange-toned Dusty Rose Red', meaning:'A little friction. A moment to give each other space.'},
  {id:'fatigue', name:'Fatigue', color:'#FFE0B7', shade:'Peach Light Orange', meaning:'A long day. A wish for a little company.'},
  {id:'missing', name:'Missing', color:'#E2D5F8', shade:'Soft Taro Lavender', meaning:'You’re on my mind, wherever you are.'},
  {id:'flutter', name:'Flutter', color:'#F9D79E', shade:'Light Apricot Gold', meaning:'Something you did moved me.'},
];
export const finishes = [
  {id:'black', name:'Matte Black', edition:'Black Edition', color:'#30312f', material:'Charcoal silicone with a graphite satin frame.'},
  {id:'white', name:'Matte White', edition:'White Edition', color:'#ebe9e4', material:'Chalk-white silicone with a pearl satin frame.'},
];
export const dials = { self:'Your dial', partner:'Partner’s dial' };
export const state = {
  dial:'self',
  signals:{self:emotions[0], partner:emotions[4]},
  finish:finishes[0]
};
export const activeSignal = () => state.signals[state.dial];
export const changes = new EventTarget();
export function select(key, value) {
  if (state[key] === value) return;
  state[key] = value;
  changes.dispatchEvent(new Event('change'));
}
export function setSignal(emotion) {
  if (activeSignal() === emotion) return;
  state.signals[state.dial] = emotion;
  changes.dispatchEvent(new Event('change'));
}
export function photo(view, finish=state.finish, dial=state.dial) {
  const side = dial === 'partner' ? 'partner-' : '';
  return 'assets/'+side+view+'-'+finish.id+'.webp';
}
