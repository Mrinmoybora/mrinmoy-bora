document.documentElement.classList.add('js');
const menu=document.querySelector('.menu'),nav=document.querySelector('#navigation');
menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus();}});
document.querySelectorAll('.copy').forEach(button=>button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(button.dataset.doi);button.textContent='Copied';document.querySelector('#copy-status').textContent='DOI copied to clipboard';setTimeout(()=>button.textContent='Copy DOI',1800);}catch{window.prompt('Copy this DOI:',button.dataset.doi);}}));
document.querySelector('#year').textContent=new Date().getFullYear();
