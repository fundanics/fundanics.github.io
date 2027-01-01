(()=>{const d=document.querySelector('dialog.menu');if(!d)return;const q=d.querySelector('input'),items=[...d.querySelectorAll('li')],none=d.querySelector('.menu-none');
const filter=()=>{const v=q.value.trim().toLowerCase();let n=0;items.forEach(l=>{l.hidden=!l.textContent.toLowerCase().includes(v);if(!l.hidden)n++});none.hidden=n>0};
document.querySelector('.top-menu').onclick=()=>{q.value='';filter();d.showModal()};d.querySelector('.menu-close').onclick=()=>d.close();q.oninput=filter;
q.onkeydown=e=>{if(e.key==='Enter'){const l=items.find(l=>!l.hidden);if(l)l.querySelector('a').click()}};
d.addEventListener('keydown',e=>e.stopPropagation());
const t=document.querySelector('.top');addEventListener('scroll',()=>t.classList.toggle('solid',scrollY>innerHeight*.7),{passive:true})})();