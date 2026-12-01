'use strict';
const REPO='Mrinmoybora/mrinmoy-bora', BRANCH='main', HOME='public/index.html';
const base='https://api.github.com/repos/'+REPO;
const $=s=>document.querySelector(s);
let token='', source=null, sha='', dirty=false, busy=false, current='Overview';
const tabs=['Overview','Personal details','Research interests','Publications','Education','Experience','Conferences','Workshops','Technical skills','Photo & CV'];
function status(s='',kind=''){ $('#status').textContent=s; $('#status').className=kind; }
function state(){ $('#dirty').hidden=!dirty; $('#save').disabled=busy||!dirty; $('#reload').disabled=busy; $('#logout').disabled=busy; }
function change(){dirty=true;state();}
function lock(v){busy=v;state(); $('#workspace').querySelectorAll('input,textarea,select,button').forEach(e=>e.disabled=v); if(!v)state();}
async function api(url,method='GET',body){
 if(!url.startsWith('https://api.github.com/'))throw Error('Unexpected API destination.');
 const r=await fetch(url,{method,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error'});
 let data=await r.json().catch(()=>({})); if(!r.ok){const hints={401:'Token invalid or expired.',403:'Check token permissions or rate limits.',404:'Check repository and token access.',409:'File changed on GitHub. Reload before publishing.',422:'GitHub rejected this change; check the branch and file.'};throw Error(`GitHub ${r.status}: ${hints[r.status]||data.message||'Request failed.'}`);}return data;
}
const urlFor=p=>base+'/contents/'+p.split('/').map(encodeURIComponent).join('/');
const to64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);};
const from64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function load(){const data=await api(urlFor(HOME)+'?ref='+BRANCH);if(data.encoding!=='base64'||!data.content)throw Error('Cannot read homepage.');const d=new DOMParser().parseFromString(from64(data.content),'text/html');if(!d.querySelector('.hero')||!d.querySelector('.pub-list')||!d.querySelector('#teaching'))throw Error('Homepage layout is not compatible with this editor. No changes were made.');source=d;sha=data.sha;dirty=false;render();state();}
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function btn(text,fn,cls='secondary'){const e=node('button',cls,text);e.type='button';e.addEventListener('click',fn);return e;}
function field(parent,label,value,onchange,multi=false){const l=node('label','',label),i=node(multi?'textarea':'input');if(!multi)i.type='text';i.value=value??'';i.addEventListener('input',()=>{onchange(i.value);change();});l.append(i);parent.append(l);return i;}
function textField(parent,label,e,multi=false){if(!e)return;field(parent,label,e.textContent,v=>{e.textContent=v;},multi);}
function q(s){return source.querySelector(s);}
function qa(s){return [...source.querySelectorAll(s)];}
function clear(n){n.replaceChildren();}
function nameSet(v){const h=q('.hero h1');h.textContent=v;const dot=source.createElement('span');dot.className='period';dot.textContent='.';h.append(dot);const brand=q('.brand>span:nth-child(2)');if(brand?.firstChild)brand.firstChild.textContent=v;const f=q('.footer>span:first-child');if(f?.lastChild)f.lastChild.textContent=' '+v;const img=q('.portrait-frame img');if(img)img.alt='Portrait of '+v;source.title=v+' | Mathematics Researcher & Educator';const og=q('meta[property="og:title"]');if(og)og.content=source.title;const ld=q('script[type="application/ld+json"]');try{const x=JSON.parse(ld.textContent);x.mainEntity.name=v;ld.textContent=JSON.stringify(x).replace(/</g,'\\u003c');}catch{}}
function profile(p){field(p,'Full name',q('.brand>span:nth-child(2)').firstChild.textContent.trim(),nameSet);textField(p,'Professional title',q('.hero-role'));const aff=q('.hero-affiliation');field(p,'Affiliation',aff.innerHTML.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,''),v=>{aff.replaceChildren();v.split('\n').forEach((line,i)=>{if(i)aff.append(source.createElement('br'));aff.append(source.createTextNode(line));});},true);textField(p,'Short introduction',q('.intro'),true);textField(p,'About heading',q('#about .lead'),true);qa('#about>div:nth-child(2)>p').forEach((e,i)=>textField(p,'Biography paragraph '+(i+1),e,true));qa('#about .detail strong').forEach((e,i)=>textField(p,['Current affiliation','Location'][i]||'Detail',e));const mail=q('.contact-links a[href^="mailto:"]');field(p,'Public email',mail?.querySelector('strong')?.textContent,v=>{mail.setAttribute('href','mailto:'+v.trim());mail.querySelector('strong').textContent=v;});const orcid=q('.contact-links a[href*="orcid.org"]');field(p,'ORCID iD (16 digits with hyphens)',orcid?.querySelector('strong')?.textContent,v=>{v=v.trim();qa('a[href*="orcid.org"]').forEach(a=>a.setAttribute('href','https://orcid.org/'+v));orcid.querySelector('strong').textContent=v;const a=q('.orcid');const textNode=a&&[...a.childNodes].find(n=>n.nodeType===3&&n.textContent.includes('ORCID'));if(textNode)textNode.textContent=' ORCID '+v+' ';const ld=q('script[type="application/ld+json"]');try{const x=JSON.parse(ld.textContent);x.mainEntity.sameAs=(x.mainEntity.sameAs||[]).map(u=>u.includes('orcid.org')?'https://orcid.org/'+v:u);ld.textContent=JSON.stringify(x).replace(/</g,'\\u003c');}catch{}});}
function addEl(parent,tag,cls,text){const e=source.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent.append(e);return e;}
function list(p,config){const parent=q(config.parent);if(!parent){p.append(node('p','','Section not found in homepage.'));return;}const items=[...parent.querySelectorAll(config.selector)];items.forEach((item,i)=>{const card=node('div','item'),top=node('div','item-top');top.append(node('h3','',config.label+' '+(i+1)),btn('Remove',()=>{if(confirm('Remove this '+config.label.toLowerCase()+'?')){item.remove();change();render();}},'danger'));card.append(top);config.edit(card,item);const actions=node('div','actions');if(i>0)actions.append(btn('Move up',()=>{parent.insertBefore(item,items[i-1]);change();render();}));if(i<items.length-1)actions.append(btn('Move down',()=>{parent.insertBefore(items[i+1],item);change();render();}));card.append(actions);p.append(card);});p.append(btn('+ Add '+config.label,()=>{config.add(parent);change();render();},'primary'));}
// DOI is optional. Keep a single DOI value across the editor and public links.
function normalizeDOI(value) {
    let doi = String(value ?? '').trim()
        .replace(/^doi:\s*/i, '')
        .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
        .trim();
    return /^(?:n\/?a|none|not applicable|[-–—])$/i.test(doi) ? '' : doi;
}
function validDOI(doi) {
    return /^10\.\d{4,9}\/\S+$/.test(doi);
}
function doiURL(doi) {
    return 'https://doi.org/' + doi.split('/').map(encodeURIComponent).join('/');
}
function publicationDOI(paper) {
    const details = paper.querySelector('.academic-publication-details');
    const stored = normalizeDOI(details?.dataset.doi);
    const old = normalizeDOI(paper.querySelector('.pub-links .copy')?.dataset.doi);
    const link = [...paper.querySelectorAll('.pub-links a')].find(a =>
        /^https?:\/\/(?:dx\.)?doi\.org(?:\/|$)/i.test(a.getAttribute('href') || ''));
    return stored || old || normalizeDOI(link?.getAttribute('href'));
}
function syncPublicationDOI(paper, value) {
    const doi = normalizeDOI(value);
    let links = paper.querySelector('.pub-links');
    if (!links) {
        const body = paper.querySelector('h3')?.parentElement || paper;
        links = addEl(body, 'div', 'pub-links');
    }
    // Preserve all PDFs and unrelated official links.
    links.querySelectorAll('a').forEach(a => {
        if (a.classList.contains('publication-doi-link') ||
            /^https?:\/\/(?:dx\.)?doi\.org(?:\/|$)/i.test(a.getAttribute('href') || '')) {
            a.remove();
        }
    });
    links.querySelectorAll('.copy').forEach(b => b.remove());
    if (!validDOI(doi)) return;
    const link = source.createElement('a');
    link.className = 'publication-doi-link';
    link.textContent = 'Read paper ↗';
    link.setAttribute('href', doiURL(doi));
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const button = source.createElement('button');
    button.className = 'copy';
    button.type = 'button';
    button.textContent = 'Copy DOI';
    button.dataset.doi = doi;
    links.prepend(link, button);
}
function pubEdit(p,e) {
    textField(p, 'Journal and publication year (optional)', e.querySelector('.journal'));
    textField(p, 'Publication title (required)', e.querySelector('h3'), true);
    textField(p, 'Authors (optional)', e.querySelector('div>p:not(.journal)'));
    textField(p, 'Year badge (optional)', e.querySelector('.year'));
    // The DOI is edited only in Academic Publication Details below.
    if (!e.querySelector('.pub-links')) {
        addEl(e.querySelector('h3')?.parentElement || e, 'div', 'pub-links');
    }
}
function pubAdd(p) {
    const a = addEl(p, 'article', 'pub');
    addEl(a, 'span', 'pub-number', '00');
    const d = addEl(a, 'div');
    addEl(d, 'p', 'journal', '');
    addEl(d, 'h3', '', '');
    addEl(d, 'p', '', '');
    addEl(d, 'div', 'pub-links');
    addEl(a, 'span', 'year', '');
}
function timelineEdit(p,e){let t=e.querySelector('time');if(!t){t=source.createElement('time');e.prepend(t);}textField(p,'Date / period',t);textField(p,'Title',e.querySelector('h3'),true);textField(p,'Institution / details',e.querySelector('p'),true);}
function timelineAdd(p,cls=''){const a=addEl(p,'article',cls);addEl(a,'time','','2026');addEl(a,'h3','','New entry');addEl(a,'p','','Institution / details');}
const configs={
 'Research interests':{parent:'.research-grid',selector:'.topic',label:'Topic',edit(p,e){textField(p,'Symbol',e.querySelector('.symbol'));textField(p,'Research topic',e.querySelector('h3'));textField(p,'Description',e.querySelector('p'),true);},add(p){const a=addEl(p,'article','topic');addEl(a,'span','symbol','∑');addEl(a,'h3','','New research topic');addEl(a,'p','','Description');}},
 'Publications':{parent:'.pub-list',selector:'.pub',label:'Publication',edit:pubEdit,add:pubAdd},
 'Education':{parent:'.journey>div:first-child .timeline',selector:'article',label:'Qualification',edit:timelineEdit,add:p=>timelineAdd(p)},
 'Experience':{parent:'.journey>div:nth-child(2) .timeline',selector:'article',label:'Position',edit:timelineEdit,add:p=>timelineAdd(p)},
 'Conferences':{parent:'.activity-grid>div:first-child',selector:'.event',label:'Presentation',edit:timelineEdit,add:p=>timelineAdd(p,'event')},
 'Workshops':{parent:'.activity-grid>div:nth-child(2)',selector:'.event',label:'Workshop',edit:timelineEdit,add:p=>timelineAdd(p,'event')},
 'Technical skills':{parent:'.skills',selector:'span',label:'Skill',edit:(p,e)=>textField(p,'Skill',e),add:p=>addEl(p,'span','','New skill')}
};
function overview(p){const g=node('div','grid');[['Publications','.pub'],['Presentations','.activity-grid>div:first-child .event'],['Workshops','.activity-grid>div:nth-child(2) .event'],['Teaching & research roles','.journey>div:nth-child(2) article']].forEach(([label,s])=>{const c=node('div','stat');c.append(node('strong','',String(qa(s).length)),node('span','',label));g.append(c);});p.append(g,node('h2','','Quick actions'));const a=node('div','actions');['Personal details','Publications','Photo & CV'].forEach(t=>a.append(btn(t,()=>{current=t;render();})));p.append(a,node('p','hint','Choose a section, edit its fields, then click Publish changes. Your existing website design and Google verification metadata are preserved. GitHub keeps the commit history.'))}
function assets(p){p.append(node('p','','Replace the existing public files. Uploads are committed separately from text edits. Remove private information from your CV before uploading.'));
 for(const [label,path,accept] of [['Profile photograph','public/assets/profile.jpg','image/jpeg'],['CV (PDF)','public/assets/Mrinmoy-Bora-CV.pdf','application/pdf']]){const c=node('div','item');c.append(node('h3','',label));if(accept==='image/jpeg'){const im=node('img','asset-preview');im.src='../assets/profile.jpg';im.alt='Current public photograph';c.append(im);}else{const a=node('a','','Open current public CV ↗');a.href='../assets/Mrinmoy-Bora-CV.pdf';a.target='_blank';a.rel='noopener';c.append(a);}const i=node('input');i.type='file';i.accept=accept;c.append(i,btn('Upload and publish',async()=>{if(busy)return;const f=i.files[0];if(!f){status('Choose a file first.','error');return;}if(f.size>5*1024*1024){status('File must be 5 MB or smaller.','error');return;}if(!confirm('Replace the public '+label+' in GitHub?'))return;lock(true);try{const bytes=new Uint8Array(await f.arrayBuffer());if(accept==='image/jpeg'&&!(bytes[0]===255&&bytes[1]===216&&bytes[2]===255))throw Error('Choose a valid JPEG (.jpg) image.');if(accept==='application/pdf'&&new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Choose a valid PDF.');const old=await api(urlFor(path)+'?ref='+BRANCH);await api(urlFor(path),'PUT',{message:'Update '+label,content:to64(bytes),sha:old.sha,branch:BRANCH});i.value='';status(label+' saved to GitHub. Check Render for deployment.','ok');}catch(e){status(e.message,'error');}finally{lock(false);}},'primary'));p.append(c);}}
function render(){if(!source)return;const nav=$('#tabs');clear(nav);tabs.forEach(t=>{const b=btn(t,()=>{if(busy)return;current=t;render();});b.setAttribute('aria-current',String(t===current));nav.append(b);});$('#heading').textContent=current;$('#subtitle').textContent=current==='Overview'?'Manage your academic profile from one place.':current==='Photo & CV'?'Replace your public assets.':'Edit the fields below and publish when ready.';const p=$('#content');clear(p);if(current==='Overview')overview(p);else if(current==='Personal details')profile(p);else if(current==='Photo & CV')assets(p);else list(p,configs[current]);state();}
function prepare() {
    const email = q('.contact-links a[href^="mailto:"]')?.querySelector('strong')?.textContent || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw Error('Enter a valid public email in Personal details.');
    }
    const orcid = q('.contact-links a[href*="orcid.org"]')?.querySelector('strong')?.textContent || '';
    if (!/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(orcid)) {
        throw Error('Enter a valid ORCID iD in Personal details.');
    }
    const papers = qa('.pub');
    // Validate all entries before changing the published HTML.
    papers.forEach((e,i) => {
        if (!e.querySelector('h3')?.textContent.trim()) {
            throw Error('Publication ' + (i+1) + ' needs a title.');
        }
        const doi = publicationDOI(e);
        if (doi && !validDOI(doi)) {
            throw Error('Publication ' + (i+1) + ': enter a valid DOI or leave it blank.');
        }
    });
    papers.forEach((e,i) => {
        const doi = publicationDOI(e);
        syncPublicationDOI(e, doi);
        const number = e.querySelector('.pub-number');
        if (number) number.textContent = String(i+1).padStart(2,'0');
    });
    const stats = qa('.stats strong');
    if (stats[0]) stats[0].textContent = String(papers.length).padStart(2,'0');
    if (stats[1]) stats[1].textContent = String(qa('.activity-grid>div:first-child .event').length).padStart(2,'0');
    return '<!DOCTYPE html>\n' + source.documentElement.outerHTML + '\n';
}
$('#login-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;token=$('#token').value.trim();$('#token').value='';if(!token.startsWith('github_pat_')){token='';status('Use a fine-grained GitHub token beginning with github_pat_.','error');return;}busy=true;const b=e.currentTarget.querySelector('button');b.disabled=true;try{const user=await api('https://api.github.com/user');if(user.login.toLowerCase()!=='mrinmoybora')throw Error('Sign in with the repository owner account.');const repo=await api(base);if(repo.permissions?.push===false)throw Error('This account cannot write to the repository.');await load();$('#identity').textContent='Connected as '+user.login;$('#login').hidden=true;$('#workspace').hidden=false;status('Connected. Loaded the latest homepage from GitHub.','ok');}catch(err){token='';source=null;status(err.message,'error');}finally{busy=false;b.disabled=false;state();}});
$('#save').addEventListener('click',async()=>{if(busy||!dirty)return;try{const html=prepare();if(!confirm('Publish these edits to GitHub? Render will redeploy if auto-deploy is enabled.'))return;lock(true);const result=await api(urlFor(HOME),'PUT',{message:'Update academic website from admin dashboard',content:to64(new TextEncoder().encode(html)),sha,branch:BRANCH});sha=result.content.sha;dirty=false;status('Changes saved to GitHub. Check the Render deployment before viewing the live site.','ok');}catch(e){status(e.message,'error');}finally{lock(false);}});
$('#reload').addEventListener('click',async()=>{if(busy||dirty&&!confirm('Discard unpublished edits and reload from GitHub?'))return;lock(true);try{await load();status('Latest homepage loaded.','ok');}catch(e){status(e.message,'error');}finally{lock(false);}});
$('#logout').addEventListener('click',()=>{if(busy||dirty&&!confirm('Discard unpublished edits and sign out?'))return;token='';source=null;sha='';dirty=false;current='Overview';clear($('#content'));$('#identity').textContent='';$('#workspace').hidden=true;$('#login').hidden=false;status('Signed out. Token cleared from this page.','ok');});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
/* PUBLICATION PDF UPGRADE — append once to public/admin/admin.js */
(() => {
  const config = configs['Publications'];
  const originalEdit = config.edit;
  const maxBytes = 5 * 1024 * 1024;
  const folder = 'assets/publications/';
  const safePath = /^assets\/publications\/[a-z0-9-]+\.pdf$/;

  config.edit = function (card, paper) {
    originalEdit(card, paper);
    const links = paper.querySelector('.pub-links');
    const existing = paper.querySelector('a.publication-pdf-view');
    const currentPath = existing?.getAttribute('href') || '';
    const hasPDF = safePath.test(currentPath);
    const box = node('div', 'item');
    box.append(node('h3', '', 'Publication PDF'));
    box.append(node('p', 'hint', 'Upload a PDF (maximum 100 MB) that you have permission to share publicly. Then click Publish changes to display the links on your website.'));
    if (hasPDF) {
      const a = node('a', '', 'Open attached PDF ↗');
      a.href = '../' + currentPath;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      box.append(a);
    } else {
      box.append(node('p', 'hint', 'No PDF attached.'));
    }
    const input = node('input');
    input.type = 'file';
    input.accept = '.pdf,application/pdf';
    input.setAttribute('aria-label', 'Choose publication PDF');
    box.append(input);
    const actions = node('div', 'actions');
    actions.append(btn(hasPDF ? 'Replace PDF' : 'Upload PDF', async () => {
      if (busy) return;
      const file = input.files[0];
      if (!file) { status('Choose a PDF first.', 'error'); return; }
      if (file.size > maxBytes || file.size < 5) {
        status('Choose a nonempty PDF no larger than 5 MB.', 'error'); return;
      }
      if (!confirm('This PDF will be stored in your public GitHub repository immediately. Confirm that you have permission to distribute it.')) return;
      lock(true);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!/\.pdf$/i.test(file.name) || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') {
          throw Error('Choose a valid .pdf file.');
        }
        const slug = (paper.querySelector('h3')?.textContent || 'paper')
          .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'paper';
        const path = folder + slug + '-' + crypto.randomUUID() + '.pdf';
        await api(urlFor('public/' + path), 'PUT', {
          message: 'Upload publication PDF: ' + slug,
          content: to64(bytes), branch: BRANCH
        });
        links.querySelectorAll('.publication-pdf-view, .publication-pdf-download').forEach(a => a.remove());
        const view = addEl(links, 'a', 'publication-pdf-view', 'View PDF ↗');
        view.setAttribute('href', path);
        view.target = '_blank';
        view.rel = 'noopener noreferrer';
        const download = addEl(links, 'a', 'publication-pdf-download', 'Download PDF ↓');
        download.setAttribute('href', path);
        download.setAttribute('download', slug + '.pdf');
        change();
        status('PDF saved to GitHub. Click Publish changes to make the new links visible after Render deploys.', 'ok');
      } catch (error) {
        status(error.message, 'error');
      } finally {
        lock(false);
        // Rebuild only after success; keep the selected file if the request failed.
        if (paper.querySelector('.publication-pdf-view')?.getAttribute('href') !== (existing?.getAttribute('href'))) render();
      }
    }, 'primary'));
    if (hasPDF) {
      actions.append(btn('Remove PDF links', () => {
        if (busy || !confirm('Remove the PDF links from the website? The uploaded file remains public in GitHub until separately deleted.')) return;
        links.querySelectorAll('.publication-pdf-view, .publication-pdf-download').forEach(a => a.remove());
        change(); render();
        status('PDF links removed from draft. Click Publish changes to update the website.', 'ok');
      }, 'danger'));
    }
    box.append(actions);
    card.append(box);
  };
})();

/* =====================================================
   ACADEMIC PUBLICATION MANAGEMENT UPGRADE
   Append to public/admin/admin.js
   ===================================================== */

(() => {
    const config = configs['Publications'];

    if (!config || config.academicUpgradeInstalled) return;

    config.academicUpgradeInstalled = true;

    const originalEdit = config.edit;

    const categories = [
        "Research Paper",
        "Review Article",
        "Book Chapter",
        "Book",
        "Conference Paper",
        "Conference Presentation",
        "Poster Presentation",
        "Preprint",
        "Thesis",
        "Other"
    ];

    const months = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const statuses = [
        "Published",
        "Accepted",
        "In Press",
        "Communicated",
        "Presented",
        "Preprint"
    ];

    const fields = [
        {
            key: "category",
            label: "Publication Category",
            options: categories
        },
        {
            key: "venue",
            label: "Journal / Book / Conference Name"
        },
        {
            key: "publisher",
            label: "Publisher / Organizer"
        },
        {
            key: "month",
            label: "Publication Month",
            options: months
        },
        {
            key: "year",
            label: "Publication Year",
            type: "number"
        },
        {
            key: "volume",
            label: "Volume"
        },
        {
            key: "issue",
            label: "Issue"
        },
        {
            key: "pages",
            label: "Pages / Article Number"
        },
        {
            key: "issn",
            label: "ISSN"
        },
        {
            key: "eissn",
            label: "E-ISSN"
        },
        {
            key: "isbn",
            label: "ISBN"
        },
        {
            key: "doi",
            label: "DOI (optional)"
        },
        {
            key: "status",
            label: "Publication Status",
            options: statuses
        },
        {
            key: "location",
            label: "Conference Location"
        },
        {
            key: "website",
            label: "Official Publication URL",
            type: "url"
        },
        {
            key: "indexing",
            label: "Indexing (Scopus, Web of Science, etc.)"
        }
    ];

    function createElement(tag, className, content) {
        const el = document.createElement(tag);

        if (className) el.className = className;

        if (content !== undefined) {
            el.textContent = content;
        }

        return el;
    }

    config.edit = function(card, paper) {

        // Preserve the original editor and PDF upload.
        originalEdit.apply(this, arguments);

        const saved = paper.querySelector(
            ".academic-publication-details"
        );

        const values = {};

        fields.forEach(field => {
            values[field.key] =
                saved?.dataset[field.key] || "";
        });
        // Migrate the DOI from older publications without metadata.
        values.doi = publicationDOI(paper);

        const panel = createElement("div", "item");

        panel.style.marginTop = "20px";
        panel.style.padding = "16px";
        panel.style.border = "1px solid #d5dce5";
        panel.style.borderRadius = "8px";

        panel.append(
            createElement(
                "h3",
                "",
                "Academic Publication Details"
            )
        );

        panel.append(
            createElement(
                "p",
                "hint",
                "Complete the relevant fields only. " +
                "Leave unnecessary fields empty."
            )
        );

        const grid = createElement("div");

        grid.style.display = "grid";
        grid.style.gridTemplateColumns =
            "repeat(auto-fit, minmax(180px, 1fr))";
        grid.style.gap = "14px";

        function updatePublication() {

            paper.querySelector(
                ".academic-publication-details"
            )?.remove();

            paper.classList.add(
                "academic-publication-entry"
            );

            const details = createElement(
                "div",
                "academic-publication-details"
            );

            fields.forEach(field => {
                details.dataset[field.key] =
                    values[field.key] || "";
            });

            function addDetail(label, value, url) {

                if (!value) return;

                const line = createElement(
                    "div",
                    "academic-detail-line"
                );

                const heading = createElement(
                    "strong",
                    "",
                    label + ": "
                );

                line.append(heading);

                if (url) {
                    const link = createElement(
                        "a",
                        "",
                        value
                    );

                    link.href = url;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                    line.append(link);
                } else {
                    line.append(
                        document.createTextNode(value)
                    );
                }

                details.append(line);
            }

            const badges = createElement(
                "div",
                "academic-publication-tags"
            );

            if (values.category) {
                badges.append(
                    createElement(
                        "span",
                        "academic-category",
                        values.category
                    )
                );
            }

            if (values.status) {
                badges.append(
                    createElement(
                        "span",
                        "academic-status",
                        values.status
                    )
                );
            }

            if (badges.children.length) {
                details.append(badges);
            }

            addDetail("Journal / Book / Conference",
                values.venue);

            addDetail("Publisher / Organizer",
                values.publisher);

            addDetail(
                "Publication Date",
                [values.month, values.year]
                    .filter(Boolean).join(" ")
            );

            addDetail("Volume", values.volume);
            addDetail("Issue", values.issue);
            addDetail("Pages / Article No.", values.pages);
            addDetail("ISSN", values.issn);
            addDetail("E-ISSN", values.eissn);
            addDetail("ISBN", values.isbn);

            const doi = normalizeDOI(values.doi);
            details.dataset.doi = doi;

            if (doi && validDOI(doi)) {
                addDetail("DOI", doi, doiURL(doi));
            }

            // A blank DOI removes only the DOI links, not the attached PDF.
            syncPublicationDOI(paper, doi);

            addDetail("Location", values.location);
            addDetail("Indexing", values.indexing);

            if (values.website) {
                try {
                    const url = new URL(values.website);

                    if (["https:", "http:"]
                        .includes(url.protocol)) {
                        addDetail(
                            "Official Link",
                            "View Publication",
                            url.href
                        );
                    }
                } catch (error) {
                    // Ignore invalid URLs.
                }
            }

            const links = paper.querySelector(
                ".pub-links"
            );

            if (!details.children.length) details.hidden = true;

            if (links) {
                links.before(details);
            } else {
                paper.append(details);
            }

            // Mark the website draft as changed.
            change();
        }

        fields.forEach(field => {

            const wrapper = createElement("label");

            wrapper.style.display = "flex";
            wrapper.style.flexDirection = "column";
            wrapper.style.gap = "6px";

            const label = createElement(
                "span",
                "",
                field.label
            );

            label.style.fontWeight = "600";

            let input;

            if (field.options) {

                input = createElement("select");

                const empty = createElement(
                    "option",
                    "",
                    "-- Select --"
                );

                empty.value = "";

                input.append(empty);

                field.options.forEach(option => {

                    const opt = createElement(
                        "option",
                        "",
                        option
                    );

                    opt.value = option;
                    input.append(opt);
                });

            } else {

                input = createElement("input");

                input.type = field.type || "text";
                input.placeholder = field.label;

                if (field.key === "year") {
                    input.min = "1900";
                    input.max = "2100";
                }
            }

            input.style.width = "100%";
            input.style.padding = "10px";
            input.style.border = "1px solid #cbd5e1";
            input.style.borderRadius = "6px";
            input.style.boxSizing = "border-box";

            input.value = values[field.key];

            input.addEventListener(field.options ? "change" : "input", () => {

                values[field.key] = input.value.trim();

                updatePublication();
            });

            wrapper.append(label, input);

            grid.append(wrapper);
        });

        panel.append(grid);

        const saveButton = createElement(
            "button",
            "primary",
            "Save Publication Details"
        );

        saveButton.type = "button";
        saveButton.style.marginTop = "16px";
        saveButton.style.padding = "12px 18px";
        saveButton.style.background = "#15365b";
        saveButton.style.color = "#ffffff";
        saveButton.style.border = "none";
        saveButton.style.borderRadius = "6px";
        saveButton.style.cursor = "pointer";

        saveButton.addEventListener("click", () => {
            updatePublication();
            const doi = normalizeDOI(values.doi);
            if (doi && !validDOI(doi)) {
                status("Enter a valid DOI or leave the DOI field blank.", "error");
                return;
            }

            status(
                "Publication details saved in draft. " +
                "Click Publish changes to update the website.",
                "ok"
            );
        });

        panel.append(saveButton);

        card.append(panel);
    };

})();
