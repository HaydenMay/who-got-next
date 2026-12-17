// Register before the stylesheet and large inline game bundle can paint controls.
// Keep the first intentional action; native click covers touch and keyboard.
window.WGNEarlyHome={ready:false,pending:null};
document.addEventListener('click',e=>{
  const state=window.WGNEarlyHome;if(state.ready)return;
  const button=e.target.closest&&e.target.closest('#homePlay,#homeCircuit,#homeQuick');
  if(!button)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(state.pending)return;
  state.pending=button.id==='homePlay'?'modes':button.id==='homeCircuit'?'circuit':'quick';
  button.setAttribute('aria-busy','true');button.classList.add('home-pending');
  const status=document.createElement('div');status.className='home-load-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  status.textContent=state.pending==='quick'?'Opening Quick Play…':state.pending==='modes'?'Loading…':'Opening Circuit…';
  button.parentNode.appendChild(status);
},true);
