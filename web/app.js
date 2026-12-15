(() => {
  'use strict';
  const API='https://api.modrinth.com/v2';
  const MAX_FILES=1200, MAX_ARCHIVE_BYTES=600*1024*1024;
  const {CATS, chooseFile, validVersion, sortedChoices} = HotswapMatching;
  const DEFAULT_VERSIONS=['26.3','26.2','26.1','1.21.11','1.21.10','1.21.1','1.20.1'];
  // Filled paths on a 16-unit pixel grid. The brand mark is independent.
  const tick='M1 7h3v2h2v2h1V9h2V7h2V5h2V3h3v3h-2v2h-2v2h-2v2H8v2H5v-2H3v-2H1Z';
  const pageIcon='M2 0h8v2h2v2h2v12H2zM4 2v12h8V6H8V2zM5 8h6v1H5zm0 3h5v1H5z';
  const iconPaths={
    moon:'M5 1h4v2H7v4h2v2h4V7h2v4h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2z',
    sun:'M7 0h2v3H7zM7 13h2v3H7zM0 7h3v2H0zM13 7h3v2h-3zM2 2h2v2H2zM12 2h2v2h-2zM2 12h2v2H2zM12 12h2v2h-2zM6 4h4v2h2v4h-2v2H6v-2H4V6h2z',
    plus:'M7 1h2v6h6v2H9v6H7V9H1V7h6z',
    blocks:'M1 1h6v6H1zM3 3h2v2H3zM9 1h6v6H9zM11 3h2v2h-2zM1 9h6v6H1zM3 11h2v2H3zM9 9h6v6H9z',
    layers:'M6 1h4v1h3v2h3v2h-3v1h-3v1H6V7H3V6H0V4h3V2h3zM0 7h2v1h3v1h6V8h3V7h2v2h-2v1h-3v1H5v-1H2V9H0zM0 11h2v1h3v1h6v-1h3v-1h2v2h-2v1h-3v1H5v-1H2v-1H0z',
    folder:'M0 2h6v2h9v3h1v2h-1v3h-1v2H0zM2 4v6h1V7h10V6H5V4zM4 9v2H3v1h9v-2h1V9z',
    file:pageIcon,report:pageIcon,files:pageIcon,check:tick,checkcircle:tick,
    shield:'M6 0h4v1h3v1h2v8h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1V2h2V1h3zM7 3v9h2v-2h2V8h1V4H9V3z',
    info:'M3 1h10v2h2v10h-2v2H3v-2H1V3h2zM7 4h2v2H7zM6 7h3v4h1v1H6v-1h1V8H6z',
    chevron:'M1 5h3v2h3v2h2V7h3V5h3v3h-3v2H9v2H7v-2H4V8H1z',
    arrow:'M8 2h2v2h2v2h2v1h2v2h-2v1h-2v2h-2v2H8v-3h2V9H0V7h10V5H8z',
    download:'M7 0h2v7h2V5h2v3h-2v2H9v2H7v-2H5V8H3V5h2v2h2zM1 11h2v2h10v-2h2v4H1z',
    alert:'M7 1h2v2h2v3h2v3h2v3h1v3H0v-3h1V9h2V6h2V3h2zM7 5h2v5H7zM7 11h2v2H7z',
    close:'M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z',
    edit:'M11 1h2v1h2v3h-2V4h-2V3H9V2h2zM8 4h2v2h2v2h-2v2H8v2H6v2H1V9h2V7h2V5h3zM3 10v2h2v-2z',
    trash:'M5 0h6v2h4v2H1V2h4zM3 5h10v10H3zM5 7h2v6H5zM9 7h2v6H9z',
    refresh:'M5 1h6v2h2V1h2v6H9V5h2V3H5v2H3v2H1V5h2V3h2zM11 15H5v-2H3v2H1V9h6v2H5v2h6v-2h2V9h2v2h-2v2h-2z',
    link:'M8 1h7v7h-2V5h-2v2H9v2H7v2H5V8h2V6h2V4h2V3H8zM1 4h5v2H3v7h7v-3h2v5H1z',
    bulb:'M5 1h6v2h2v6h-2v3H5V9H3V3h2zM5 4h3V3H5zM6 13h4v2H6z',
    minus:'M2 7h12v2H2z',
    up:'M7 1h2v2h2v2h2v2h2v2h-3V7H9v8H7V7H4v2H1V7h2V5h2V3h2z'
  };
  const ico=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill-rule="evenodd" d="${iconPaths[name]||iconPaths.info}"/></svg>`;
  const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const niceSize=n=>n<1024?`${n} B`:n<1024**2?`${(n/1024).toFixed(1)} KB`:`${(n/1024**2).toFixed(1)} MB`;
  const safeName=n=>String(n||'file').split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1F]/g,'_').slice(0,180)||'file';
  const storage={get(k,d){try{return localStorage.getItem(k)??d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
  const visits=Number(storage.get('mcu-visits','0'))+1;
  storage.set('mcu-visits',String(visits));
  let dark=storage.get('mcu-dark','true')==='true', neverTip=storage.get('mcu-never-tip','false')==='true';
  let nextId=2, active=1, menuId=null, tipId=null, balloonId=null, editingId=null, versions=[...DEFAULT_VERSIONS], message='', messageTimer=null;
  const insts=[makeInstance(1,'My Mods')];
  const processing=new Map(), projectCache=new Map(), versionsCache=new Map();
  function makeInstance(id,name){return{id,name,category:'mods',target:'26.2',loader:'fabric',platform:'iris',inputs:[],status:'setup',progress:0,progressText:'',results:[],completed:0,total:0,unread:false,showReport:false,notice:true,zipProgress:null,saveBusy:false,error:null}}
  const current=()=>insts.find(x=>x.id===active)||insts[0];
  const lookup=id=>insts.find(x=>x.id===id);
  const app=document.getElementById('app'), picker=document.getElementById('file-picker'), toast=document.getElementById('toast');
  function setDark(value){dark=value;document.documentElement.classList.toggle('dark',dark);storage.set('mcu-dark',String(dark));document.querySelector('meta[name="theme-color"]').content=dark?'#0d0b13':'#f2eefb'}
  setDark(dark);
  function notify(s){toast.textContent=s;toast.classList.remove('hidden');clearTimeout(messageTimer);messageTimer=setTimeout(()=>toast.classList.add('hidden'),5300)}
  const sectionTitle=(n,t)=>`<div class="step-title"><span class="step-num">${n}</span>${t}</div>`;
  function tabMarkup(x){
    const c=CATS[x.category];
    const showTip=tipId===x.id;
    const showBalloon=balloonId===x.id&&x.unread&&x.id!==active;
    const notDownloaded=x.results.filter(r=>r.status==='unavailable').length;
    const failed=x.results.filter(r=>r.status==='failed'||r.status==='unidentified').length;
    return `<div class="tab-holder"><button type="button" class="tab ${x.id===active?'active':''}" data-action="tab" data-id="${x.id}" aria-current="${x.id===active?'page':'false'}" title="Right-click or hold to rename">
      ${ico(c.icon,'sm')}<span class="tab-label">${esc(x.name)}</span>
      ${x.status==='running'?ico('refresh','sm'):x.status==='results'?ico('checkcircle','sm'):''}
      ${x.unread?'<span class="tab-dot" aria-label="New results"></span>':''}
      </button>
      ${menuId===x.id?`<div class="context-menu" role="menu">
        <button data-action="rename" data-id="${x.id}" role="menuitem">${ico('edit','sm')} Rename</button>
        <button data-action="close-instance" data-id="${x.id}" class="danger" role="menuitem" ${insts.length===1?'disabled':''}>${ico('close','sm')} Close instance</button>
      </div>`:''}
      ${showTip?`<div class="tip-pop" role="status">
        <div class="tip-top">${ico('bulb','sm')}<strong>Quick tip</strong><button data-action="dismiss-tip" class="x" aria-label="Dismiss tip">${ico('close','sm')}</button></div>
        <p>Right-click or press and hold an instance tab to rename it.</p>
        <button class="linklike" data-action="never-tip">Don't remind me again</button>
      </div>`:''}
      ${showBalloon?`<div class="finished-pop"><button data-action="view-notice" data-id="${x.id}"><strong>${esc(x.name)} finished</strong>${notDownloaded+failed?`${notDownloaded} unavailable · ${failed} failed or unidentified. See results.`:'All matched files are ready. View results.'}</button></div>`:''}
      </div>`;
  }
  function formMarkup(x){
    const opts=versions.includes(x.target)?versions:[x.target,...versions];
    const targetOptions=opts.map(v=>`<option value="${esc(v)}" ${v===x.target?'selected':''}>${esc(v)}</option>`).join('');
    let secField='';
    if(x.category==='mods'){
      secField=`<label class="field">Mod loader<div class="select-wrap"><select data-field="loader" aria-label="Mod loader">${['fabric','forge','neoforge','quilt'].map(v=>`<option value="${v}" ${x.loader===v?'selected':''}>${v==='neoforge'?'NeoForge':v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select>${ico('chevron','sm')}</div></label>`;
    }else if(x.category==='shaders'){
      secField=`<label class="field">Shader platform<div class="select-wrap"><select data-field="platform" aria-label="Shader platform">${[['iris','Iris'],['optifine','OptiFine'],['any','Any compatible']].map(([v,t])=>`<option value="${v}" ${x.platform===v?'selected':''}>${t}</option>`).join('')}</select>${ico('chevron','sm')}</div></label>`;
    }else{
      secField=`<label class="field">Compatibility<div class="readonly">${ico('shield','sm')} Automatic compatibility check</div></label>`;
    }
    return `<div class="steps">
      <section>${sectionTitle('01',"What are you converting?")}
        <div class="categories">${Object.entries(CATS).map(([id,c])=>`<button class="category ${x.category===id?'selected':''}" data-action="category" data-category="${id}" aria-pressed="${x.category===id}">${ico(c.icon)}<strong>${c.label}</strong>${x.category===id?`<span class="check">${ico('checkcircle','sm')}</span>`:''}</button>`).join('')}</div>
      </section>
      <section>${sectionTitle('02','Target version & compatibility')}
        <div class="fields">
          <label class="field">Minecraft version<div class="select-wrap"><select data-field="target" aria-label="Target Minecraft version">${targetOptions}</select>${ico('chevron','sm')}</div></label>
          ${secField}
        </div>
      </section>
      <section>${sectionTitle('03','Upload your files')}
        <div class="dropzone" id="dropzone" role="group" aria-label="File upload area">
          <strong><span>Drop ${x.category==="mods"?"JAR or ZIP":"ZIP"} files or a folder here</span><span>Release to add files</span></strong>
          <div class="upload-actions">
            <button type="button" class="btn primary" data-action="files">${ico('file')} Choose files</button>
            <button type="button" class="btn" data-action="folder">${ico('folder')} Choose folder</button>
          </div>
        </div>
      </section>
    </div>
    <section class="selection">
      <div class="selection-top"><svg aria-hidden="true" class="pixel" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path fill-rule="evenodd" d="M0 2h6v2h9v3h1v2h-1v3h-1v2H0zM2 4v6h1V7h10V6H5V4zM4 9v2H3v1h9v-2h1V9z"/></svg><div class="selection-label"><strong>Selected files</strong>
        <small>${x.inputs.length?'Ready to identify on Modrinth':'Files stay here while this tab is open'}</small></div>
        <span class="counter">${x.inputs.length} ${x.inputs.length===1?'file':'files'}${x.inputs.length?' · '+niceSize(x.inputs.reduce((n,f)=>n+f.size,0)):''}</span>
      </div>
      ${x.inputs.length?`${listTools(x,false)}<div class="filelist">${x.inputs.map((f,i)=>`<div class="file"><svg aria-hidden="true" class="pixel" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path fill-rule="evenodd" d="M2 0h8v2h2v2h2v12H2zM4 2v12h8V6H8V2z"/><path d="M5 8h6v1H5zm0 3h5v1H5z"/></svg><span class="name" title="${esc(f.name)}">${esc(f.webkitRelativePath||f.name)}</span><span class="size">${niceSize(f.size)}</span><button class="remove" title="Remove file" aria-label="Remove ${esc(f.name)}" data-action="remove-file" data-index="${i}">${ico('close','sm')}</button></div>`).join('')}</div>`:''}
      <div class="selection-actions">
        <span class="caption">${x.inputs.length?'Modrinth checks hashes first, then project names from filenames and metadata.':'Official compatible releases only.'}</span>
        <button class="btn primary" data-action="convert" ${!x.inputs.length?'disabled':''}>Convert files ${ico('arrow','sm')}</button>
      </div>
    </section>`;
  }
  function resultCounts(x){
    return{downloaded:x.results.filter(r=>r.status==='downloaded'||r.status==='copied').length,
      unavailable:x.results.filter(r=>r.status==='unavailable').length,
      failed:x.results.filter(r=>r.status==='failed'||r.status==='unidentified').length};
  }
  function resultMessage(x){
    const n=resultCounts(x);
    if(x.error) return x.error;
    if(!n.downloaded) return 'No files were matched and downloaded. You can still save the report with reasons and links where available.';
    if(n.unavailable||n.failed) return `${n.unavailable} ${n.unavailable===1?'file has':'files have'} no compatible official release; ${n.failed} ${n.failed===1?'file failed':'files failed or could not be identified'}. The ZIP includes a detailed report and official links where available.`;
    return 'All matched files were downloaded or verified as already compatible. The ZIP includes a conversion report.';
  }
  function progressMarkup(x){
    const p=Math.max(0,Math.min(100,x.progress));
    return `<div class="workspace-head">${ico('refresh','xl')}<div><h2>Converting your files</h2><p>Finding official compatible releases and preparing your downloads.</p></div></div>
      <div class="progress-card">
        <div class="progress-row"><span>${esc(x.progressText||'Preparing files...')}</span><span>${Math.round(p)}%</span></div>
        <div class="track"><div class="fill" style="width:${p}%"></div></div>
        <div class="mutedline">${ico('shield','sm')} Hash and metadata matching · SHA-512 / SHA-1 download verification</div>
      </div>
      <div class="progress-note">${x.completed} of ${x.total||'?'} files processed. You can switch instances; this conversion will continue.</div>
      ${x.results.length?`<div class="notice ${x.results.some(r=>r.status!=='downloaded'&&r.status!=='copied')?'':'success'}">${ico('info','sm')}<div class="copy"><strong>Live summary</strong>${x.results.filter(r=>r.status==='unavailable').length} unavailable · ${x.results.filter(r=>r.status==='failed'||r.status==='unidentified').length} failed/unidentified so far. Details and official links will be in the ZIP report.</div></div>`:''}`;
  }
  function listTools(x,report){
    const label=report?'Search report':'Search selected files';
    return `<div class="list-tools">
      <input type="search" aria-label="${label}" placeholder="${label}" value="${esc(x.query||'')}">
      ${report?'<label><input type="checkbox" '+(x.issuesOnly?'checked':'')+'>Needs attention</label>':''}
      <output aria-live="polite"></output>
    </div>`;
  }
  function filterList(x){
    const tools=app.querySelector('.list-tools');
    if(!tools)return;
    const query=(x.query||'').trim().toLowerCase();
    const rows=app.querySelectorAll('.filelist .file,.report-row');
    let count=0;
    for(const row of rows){
      const ok=['copied','downloaded'].includes(row.dataset.status);
      const show=!(ok&&x.issuesOnly)&&(row.querySelector(".name")||row).textContent.toLowerCase().includes(query);
      row.classList.toggle('hidden',!show);
      if(show)count++;
    }
    tools.querySelector('output').textContent=count?count+' of '+rows.length:'No matches';
  }
  function reportMarkup(x){
    if(!x.showReport)return'';
    return `<section class="report-panel"><h3>Conversion report</h3>${listTools(x,true)}
      ${x.results.map(r=>`<div class="report-row" data-status="${esc(r.status)}">
        ${ico(r.status==='downloaded'||r.status==='copied'?'checkcircle':r.status==='unavailable'?'minus':'alert','sm')}
        <div class="report-info"><strong>${esc(r.inputName)}</strong>
          <span>${esc(r.reason)}</span>
          ${r.targetName?`<span>Target: ${esc(r.targetName)}</span>`:''}
          ${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">View official Modrinth page ${ico('link','sm')}</a>`:''}
        </div>
        <span class="status-pill ${r.status==='downloaded'||r.status==='copied'?'ok':r.status==='unavailable'?'warn':'bad'}">${esc(r.status==='copied'?'Already compatible':r.status==='unidentified'?'Not identified':r.status[0].toUpperCase()+r.status.slice(1))}</span>
      </div>`).join('')}
      <div style="margin-top:13px"><button class="btn small" data-action="download-report">${ico('download','sm')} Download text report</button></div>
    </section>`;
  }
  function resultsMarkup(x){
    const n=resultCounts(x);
    const needs=n.unavailable+n.failed;
    return `<div class="workspace-head">${ico(n.downloaded?'checkcircle':'alert','xl')}<div>
        <h2>${n.downloaded?'Conversion complete':'Conversion finished'}</h2>
        <p>${n.downloaded?'Your converted files are ready.':'See why the files could not be converted.'}</p>
      </div><span class="status-pill ${needs?'warn':'ok'}">${needs?'Needs attention':'Complete'}</span></div>
      <div class="stats">
        <div class="stat green"><div class="stat-head"><b>${n.downloaded}</b>${ico('checkcircle','lg')}</div><small>Downloaded / compatible</small></div>
        <div class="stat"><div class="stat-head"><b>${n.unavailable}</b>${ico('minus','lg')}</div><small>Unavailable</small></div>
        <div class="stat"><div class="stat-head"><b>${n.failed}</b>${ico('alert','lg')}</div><small>Failed / unidentified</small></div>
      </div>
      ${x.notice?`<div class="notice ${needs?'':'success'}">${ico(needs?'alert':'checkcircle','lg')}
        <div class="copy"><strong>${needs?`${needs} ${needs===1?'file needs':'files need'} attention`:'Everything matched'}</strong>${esc(resultMessage(x))}</div>
        <button data-action="dismiss-notice" aria-label="Dismiss notification">${ico('close','sm')}</button>
      </div>`:''}
      ${x.saveBusy?`<div class="progress-card" style="margin-bottom:13px"><div class="progress-row"><span>Preparing your ZIP</span><span>${Math.round(x.zipProgress||0)}%</span></div><div class="track"><div class="fill" style="width:${x.zipProgress||0}%"></div></div><div class="mutedline">${ico('info','sm')} ${esc(resultMessage(x))}</div></div>`:''}
      <div class="actions"><button class="btn primary block" data-action="download-zip" ${x.saveBusy?'disabled':''}>${ico('download','sm')} ${x.saveBusy?'Preparing ZIP...':n.downloaded?'Download converted ZIP':'Download report ZIP'}</button>
        <div class="action-grid">
          <button class="btn block" data-action="toggle-report">${ico('report','sm')} ${x.showReport?'Hide report':'View report'}</button>
          <button class="btn block" data-action="reset">${ico('refresh','sm')} New conversion</button>
        </div>
      </div>
      ${reportMarkup(x)}
      <p class="caption">Your ZIP contains a Conversion-Report.txt alongside the ${esc(CATS[x.category].folder)}/ folder.</p>`;
  }
  function render(){
    let x=current();
    const renaming=editingId&&lookup(editingId);
    app.innerHTML=`<div class="top-accent"></div>
      <header class="topbar">
        <div class="topline">
          <div class="brand"><div class="brand-logo" aria-hidden="true"><img src="web/logo.svg" alt="" width="46" height="46">
          </div><div><div class="brand-name">Hotswap</div><div class="tagline">SWITCH VERSIONS. KEEP PLAYING.</div></div></div>
          <button class="round-action" data-action="theme" title="${dark?'Switch to light mode':'Switch to dark mode'}" aria-label="${dark?'Switch to light mode':'Switch to dark mode'}">${ico(dark?'sun':'moon','lg')}</button>
        </div>
        <div class="instance-heading"><span class="micro">Your instances</span><span class="micro">${insts.length} open</span></div>
        <nav class="tabs" aria-label="Conversion instances">
          ${insts.map(tabMarkup).join('')}
          <button class="btn small" data-action="add">${ico('plus','sm')} New instance</button>
        </nav>
        ${renaming?`<form id="rename-form" class="rename-box">
          <input id="rename-input" type="text" maxlength="45" value="${esc(renaming.name)}" aria-label="Instance name" required>
          <button class="btn primary small" type="submit">Save</button>
          <button class="btn small" type="button" data-action="cancel-rename">Cancel</button>
        </form>`:''}
      </header>
      <main class="workspace">
        <div class="hero"><h1>Move Minecraft versions. Keep your packs.</h1>
          <p>Find compatible mods, resource packs and shaders for your target version.</p></div>
        ${x.status==='setup'?formMarkup(x):x.status==='running'?progressMarkup(x):resultsMarkup(x)}
      </main>
      <footer class="foot"><a href="https://modrinth.com/" target="_blank" rel="noopener noreferrer"><svg class="modrinth" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><path fill="var(--brown,#ff8bcc)" d="M7 0h6v1H7ZM5 1h10v1H5ZM3 2h4v1H3ZM13 2h4v1H13ZM2 3h3v1H2ZM15 3h3v1H15ZM2 4h2v1H2ZM12 4h2v1H12ZM16 4h2v1H16ZM1 5h2v1H1ZM12 5h3v1H12ZM17 5h2v1H17ZM1 6h2v1H1ZM13 6h3v1H13ZM17 6h2v1H17ZM0 7h2v1H0ZM14 7h6v1H14ZM0 8h2v1H0ZM14 8h6v1H14ZM15 9h2v1H15ZM18 9h2v1H18ZM15 10h2v1H15ZM18 10h2v1H18ZM14 11h2v1H14ZM18 11h2v1H18ZM14 12h2v1H14ZM13 13h3v1H13ZM12 14h3v1H12ZM12 15h2v1H12Z"/><path fill="var(--green,#bc94ff)" d="M7 4h3v1H7ZM5 5h4v1H5ZM4 6h3v1H4ZM4 7h2v1H4ZM8 7h3v1H8ZM4 8h2v1H4ZM7 8h4v1H7ZM3 9h2v1H3ZM7 9h2v1H7ZM3 10h2v1H3ZM7 10h3v1H7ZM11 10h2v1H11ZM0 11h2v1H0ZM4 11h9v1H4ZM0 12h2v1H0ZM4 12h8v1H4ZM1 13h6v1H1ZM1 14h3v1H1ZM5 14h3v1H5ZM17 14h2v1H17ZM2 15h2v1H2ZM6 15h4v1H6ZM16 15h2v1H16ZM2 16h3v1H2ZM15 16h3v1H15ZM3 17h4v1H3ZM13 17h4v1H13ZM5 18h10v1H5ZM7 19h6v1H7Z"/></svg> Powered by Modrinth</a><span>Hotswap</span></footer>`;
    filterList(x);
  }
  const beginTask=id=>processing.set(id,{cancelled:false});
  const isCancelled=id=>!lookup(id)||processing.get(id)?.cancelled;
  function cancelTask(id){const t=processing.get(id);if(t)t.cancelled=true;processing.delete(id)}
  function initOnce(){
    render();
    document.addEventListener('click',e=>{
      if(menuId&&!e.target.closest('.tab-holder')){menuId=null;render()}
    });
    app.addEventListener('input',e=>{
      if(!e.target.closest('.list-tools'))return;
      const x=current();
      if(e.target.type==='search')x.query=e.target.value;
      else x.issuesOnly=e.target.checked;
      filterList(x);
    });
    app.addEventListener('click',async e=>{
      const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
      const act=el.dataset.action,id=Number(el.dataset.id);
      if(act==='theme'){setDark(!dark);render()}
      else if(act==='add'){const n=nextId++;const x=makeInstance(n,`Instance ${n}`);insts.push(x);active=n;menuId=null;editingId=null;balloonId=null;tipId=!neverTip&&visits<=3?n:null;render()}
      else if(act==='tab'){if(longPressFired){longPressFired=false;return} active=id;const x=lookup(id);if(x){x.unread=false;if(balloonId===id)balloonId=null}menuId=null;tipId=null;editingId=null;render()}
      else if(act==='view-notice'){active=id;const x=lookup(id);if(x){x.unread=false;x.notice=true}balloonId=null;menuId=null;render()}
      else if(act==='rename'){editingId=id;active=id;menuId=null;render();document.getElementById('rename-input')?.focus()}
      else if(act==='cancel-rename'){editingId=null;render()}
      else if(act==='close-instance'){if(insts.length===1)return;cancelTask(id);const i=insts.findIndex(v=>v.id===id);if(i>=0)insts.splice(i,1);if(active===id)active=insts[Math.max(0,i-1)].id;menuId=null;tipId=null;balloonId=null;editingId=null;render()}
      else if(act==='dismiss-tip'){tipId=null;render()}
      else if(act==='never-tip'){neverTip=true;storage.set('mcu-never-tip','true');tipId=null;render()}
      else if(act==='files'||act==='folder'){
        picker.value='';
        picker.toggleAttribute('webkitdirectory',act==='folder');
        picker.accept=act==='folder'?'':current().category==='mods'?'.jar,.zip':'.zip';
        picker.dataset.targetId=String(active);
        picker.click();
      }
      else if(act==='category'){const x=current();const val=el.dataset.category;if(x.category!==val){x.category=val;x.inputs=[];x.results=[]}render()}
      else if(act==='remove-file'){current().inputs.splice(Number(el.dataset.index),1);if(!current().inputs.length)current().query='';render()}
      else if(act==='convert'){const x=current();if(x.inputs.length){x.query='';x.issuesOnly=false;startConversion(x)}}
      else if(act==='toggle-report'){current().showReport=!current().showReport;render()}
      else if(act==='dismiss-notice'){current().notice=false;render()}
      else if(act==='reset'){const x=current();x.query='';x.issuesOnly=false;x.status='setup';x.results=[];x.inputs=[];x.notice=true;x.showReport=false;x.error=null;x.saveBusy=false;render()}
      else if(act==='download-zip'){const x=current();if(x.status==='results'&&!x.saveBusy)saveZip(x)}
      else if(act==='download-report'){saveReport(current())}
    });
    app.addEventListener('change',e=>{
      const field=e.target.dataset.field;if(field&&['target','loader','platform'].includes(field)){current()[field]=e.target.value;render()}
    });
    app.addEventListener('submit',e=>{
      if(e.target.id!=='rename-form')return;e.preventDefault();
      const x=lookup(editingId);if(x){const name=document.getElementById('rename-input').value.trim();if(name)x.name=name}
      editingId=null;render();
    });
    app.addEventListener('contextmenu',e=>{
      const tab=e.target.closest('.tab[data-id]');if(tab){e.preventDefault();menuId=Number(tab.dataset.id);tipId=null;render()}
    });
    app.addEventListener('keydown',e=>{
      const tab=e.target.closest('.tab[data-id]');
      if(tab&&(e.key==='F10'&&e.shiftKey||e.key==='ContextMenu')){e.preventDefault();menuId=Number(tab.dataset.id);tipId=null;render()}
    });
    let pressTimer=null,pressX=0,pressY=0;
    app.addEventListener('pointerdown',e=>{
      const tab=e.target.closest('.tab[data-id]');if(!tab||e.pointerType==='mouse')return;
      const id=Number(tab.dataset.id);pressX=e.clientX;pressY=e.clientY;
      clearTimeout(pressTimer);pressTimer=setTimeout(()=>{longPressFired=true;menuId=id;tipId=null;render()},550);
    });
    app.addEventListener('pointermove',e=>{
      if(Math.abs(e.clientX-pressX)>12||Math.abs(e.clientY-pressY)>12)clearTimeout(pressTimer);
    });
    ['pointercancel','pointerup','pointerleave'].forEach(type=>app.addEventListener(type,()=>clearTimeout(pressTimer)));
    app.addEventListener('dragover',e=>{if(e.target.closest('#dropzone')){e.preventDefault();e.target.closest('#dropzone')?.classList.add('drag')}});
    app.addEventListener('dragleave',e=>{const zone=e.target.closest('#dropzone');if(zone&&!zone.contains(e.relatedTarget))zone.classList.remove('drag')});
    app.addEventListener('drop',e=>{
      const drop=e.target.closest('#dropzone');if(!drop)return;e.preventDefault();drop.classList.remove('drag');receiveDrop(e.dataTransfer,current());
    });
    loadGameVersions();
  }
  let longPressFired=false;
  function addInputs(x,files){
    const ext=CATS[x.category].ext;
    const accept=files.filter(f=>{const n=f.name.toLowerCase();return n.endsWith(ext)||n.endsWith('.zip')});
    const slots=Math.max(0,MAX_FILES-x.inputs.length);
    x.inputs.push(...accept.slice(0,slots));
    if(accept.length>slots)notify(`Maximum ${MAX_FILES} files per instance.`);
    else if(accept.length<files.length)notify(`${files.length-accept.length} unsupported items ignored. Use ${ext} files or ZIP bundles.`);
    else notify(`${accept.length} ${accept.length===1?'file':'files'} added.`);
    render();
  }
  async function loadGameVersions(){
    try{
      const r=await fetch(`${API}/tag/game_version`);
      if(!r.ok)return;
      const list=await r.json();
      const loaded=list.filter(v=>v.version_type==='release').map(v=>v.version);
      if(loaded.length){versions=[...new Set([...loaded,...DEFAULT_VERSIONS])];render()}
    }catch(_){/* Keep version fallback when offline. */}
  }
  async function fetchJson(url,options={}){
    let err=null;
    for(let attempt=0;attempt<3;attempt++){
      try{
        const r=await fetch(url,{...options,headers:{Accept:'application/json',...options.headers},signal:AbortSignal.timeout?.(25000)});
        if(r.status===404)return null;
        if(!r.ok){
          const e=new Error(`Modrinth API responded ${r.status}`);
          e.status=r.status;
          if(r.status===429&&attempt<2){err=e;await delay(Math.max(1000,Number(r.headers.get('Retry-After'))*1000||2000));continue}
          throw e;
        }
        return await r.json();
      }catch(e){err=e;if(attempt<2)await delay(350*(attempt+1))}
    }
    throw err||new Error('Modrinth API could not be reached');
  }
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function cachedProject(id){
    if(!projectCache.has(id)){const p=fetchJson(`${API}/project/${encodeURIComponent(id)}`);projectCache.set(id,p)}
    try{return await projectCache.get(id)}catch(e){projectCache.delete(id);throw e}
  }
  async function getProjectVersions(id,target){
    const key=`${id}|${target}`;
    if(!versionsCache.has(key)){
      const url=`${API}/project/${encodeURIComponent(id)}/version?game_versions=${encodeURIComponent(JSON.stringify([target]))}`;
      versionsCache.set(key,fetchJson(url));
    }
    try{return await versionsCache.get(key)||[]}catch(e){versionsCache.delete(key);throw e}
  }
  function projectUrl(p,category){return p?`https://modrinth.com/${category==='mods'?'mod':category==='shaders'?'shader':'resourcepack'}/${encodeURIComponent(p.slug||p.id)}`:null}
  function releaseUrl(p,category,version){const base=projectUrl(p,category);return base&&version?`${base}/version/${encodeURIComponent(version.id)}`:base}
  function sourceFileFromZip(name,data){return{name,blob:new Blob([data]),size:data.byteLength}}
  async function prepareFiles(x){
    if(!window.JSZip)throw new Error('ZIP support did not load. Check your internet connection, then refresh the page.');
    let out=[],preResults=[];
    const ext=CATS[x.category].ext;
    for(const file of x.inputs){
      if(!file.name.toLowerCase().endsWith('.zip')||x.category==='mods'&&file.name.toLowerCase().endsWith('.jar')){
        out.push({name:file.name,blob:file,origin:file.webkitRelativePath||file.name});continue;
      }
      // Resource packs and shaders are themselves ZIP files, so distinguish a
      // standalone pack from an archive containing a collection of packs.
      try{
        const z=await JSZip.loadAsync(file);
        const entries=Object.values(z.files).filter(e=>!e.dir&&!e.name.startsWith('__MACOSX/')&&!e.name.split('/').some(part=>part.startsWith('.')));
        const rooted=entries.some(e=>e.name.toLowerCase()==='pack.mcmeta')||
          (x.category==='shaders'&&entries.some(e=>/^shaders\//i.test(e.name)));
        const inner=entries.filter(e=>e.name.toLowerCase().endsWith(ext));
        const isBundle=x.category==='mods'||(!rooted&&inner.length>0);
        if(!isBundle){out.push({name:file.name,blob:file,origin:file.name});continue}
        if(!inner.length){preResults.push({inputName:file.name,status:'unidentified',reason:`ZIP archive contains no ${ext} files. Try selecting files or a folder.`,url:null});continue}
        if(inner.length>MAX_FILES||inner.reduce((sum,e)=>sum+(e._data?.uncompressedSize||0),0)>MAX_ARCHIVE_BYTES){
          preResults.push({inputName:file.name,status:'failed',reason:'ZIP archive exceeds the safe extraction size or file-count limit.',url:null});continue;
        }
        for(const entry of inner){
          try{
            const data=await entry.async('uint8array');
            if(data.byteLength>MAX_ARCHIVE_BYTES)throw new Error('File is too large');
            const item=sourceFileFromZip(safeName(entry.name),data);
            out.push({...item,origin:`${file.name} / ${entry.name}`});
          }catch(e){preResults.push({inputName:`${file.name} / ${entry.name}`,status:'failed',reason:`ZIP entry could not be extracted: ${e.message}`,url:null})}
          if(out.length>MAX_FILES)break;
        }
      }catch(e){preResults.push({inputName:file.name,status:'failed',reason:`ZIP archive could not be read: ${e.message}. Try uploading the extracted folder or files.`,url:null})}
    }
    if(out.length>MAX_FILES){
      for(const item of out.slice(MAX_FILES)){preResults.push({inputName:item.origin,status:'failed',reason:'Skipped because the file limit was reached.',url:null})}
      out=out.slice(0,MAX_FILES);
    }
    return {items:out,early:preResults};
  }
  function hex(buffer){return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('')}
  async function digest(alg,data){return hex(await crypto.subtle.digest(alg,data))}
  async function downloadAndVerify(file){
    if(!file?.url)throw new Error('No official download URL provided');
    let lastError;
    for(let attempt=0;attempt<3;attempt++){
      try{
        const r=await fetch(file.url,{signal:AbortSignal.timeout?.(120000)});
        if(!r.ok)throw new Error(`Download returned HTTP ${r.status}`);
        const data=await r.arrayBuffer();
        const expected512=file.hashes?.sha512,expected1=file.hashes?.sha1;
        if(!expected512&&!expected1)throw new Error('Official checksum missing; download not trusted');
        const actual=await digest(expected512?'SHA-512':'SHA-1',data);
        if(actual.toLowerCase()!==String(expected512||expected1).toLowerCase())throw new Error('Download checksum mismatch');
        return data;
      }catch(e){lastError=e;if(attempt<2)await delay(350*(attempt+1))}
    }
    throw lastError||new Error('Download failed');
  }
  async function pool(items,count,fn){
    let next=0;
    await Promise.all(Array.from({length:Math.min(count,items.length)},async()=>{
      while(next<items.length)await fn(items[next++]);
    }));
  }
  async function identifyBatch(items,x){
    await pool(items,3,async item=>{
      if(isCancelled(x.id))return;
      try{item.hash=await digest('SHA-1',await item.blob.arrayBuffer())}
      catch(e){item.hashError=e}
    });
    const hashes=[...new Set(items.map(i=>i.hash).filter(Boolean))];
    if(!hashes.length||isCancelled(x.id))return;
    try{
      const matches=await fetchJson(API+'/version_files',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({hashes,algorithm:'sha1'})});
      if(!matches||typeof matches!=='object'||Array.isArray(matches))return;
      for(const item of items)if(item.hash)item.source=matches[item.hash]||null;
    }catch(e){
      // Older API proxies may block POST. Leave source undefined for individual GETs.
      if(e.status===429)throw e;
    }
  }
  const normalizeId=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  function filenameHint(name){
    return name.toLowerCase().replace(/\.(jar|zip)$/,'').replace(/[-_+ .](?:mc[-_]?)?v?\d.*$/,'')
      .replace(/[-_+ .](?:fabric|quilt|neoforge|forge|iris)$/,'').replace(/[ _]+/g,'-');
  }
  async function manifest(blob,category){
    if(blob.size>128*1024*1024)return null;
    const zip=await JSZip.loadAsync(blob);
    const names=category==='mods'?['fabric.mod.json','quilt.mod.json','META-INF/neoforge.mods.toml','META-INF/mods.toml']:['pack.mcmeta'];
    for(const name of names){
      const entry=zip.file(name);
      if(!entry||!(entry._data?.uncompressedSize<=262144))continue;
      const raw=await new Promise((resolve,reject)=>{
        const stream=entry.internalStream('uint8array');
        let bytes=0;const chunks=[];
        stream.on('data',part=>{
          bytes+=part.length;
          if(bytes>262144){stream.pause();reject(new Error('Manifest too large'));return}
          chunks.push(part);
        }).on('error',reject).on('end',()=>resolve(new Blob(chunks).text())).resume();
      });
      if(name==='pack.mcmeta'){
        const pack=JSON.parse(raw).pack;
        const desc=pack?.description;
        return {description:typeof desc==='string'?desc:desc?.text};
      }
      if(name.endsWith('.toml')){
        const parts=raw.split(/^\s*\[\[mods\]\]\s*(?:#.*)?$/gm);
        if(parts.length!==2)return null;
        const section=parts[1].split(/^\s*\[/m)[0];
        return {id:section.match(/^\s*modId\s*=\s*["']([\w.-]+)["']/m)?.[1],
          title:section.match(/^\s*displayName\s*=\s*["']([^"'\r\n]+)["']/m)?.[1]};
      }
      const data=JSON.parse(raw),mod=data.quilt_loader||data;
      return {id:mod.id,title:mod.metadata?.name||mod.name};
    }
    return null;
  }
  async function fallbackProject(item,x,result){
    const hint=filenameHint(item.name);
    const info=await manifest(item.blob,x.category).catch(()=>null);
    const id=info?.id;
    const keys=[...new Set([hint,id,info?.title?.toLowerCase?.().replace(/\s+/g,'-')])]
      .filter(k=>typeof k==='string'&&/^[a-z0-9_-]{2,64}$/i.test(k));
    for(const key of keys){
      const p=await cachedProject(key);
      if(!p||p.project_type!==CATS[x.category].project)continue;
      if(!result.url)result.url=projectUrl(p,x.category);
      if(x.category==='mods'&&typeof id==='string'&&/^[\w.-]{2,64}$/.test(id)&&
        (normalizeId(id)===normalizeId(p.slug)||(normalizeId(info.title)&&normalizeId(info.title)===normalizeId(p.title)))){
        return {project:p,id};
      }
      if(x.category!=='mods'&&typeof info?.description==='string'&&
        normalizeId(p.title).length>=5&&normalizeId(info.description)===normalizeId(p.title)&&
        normalizeId(hint)===normalizeId(p.slug))return {project:p,description:info.description};
    }
    return null;
  }
  async function processOne(item,x){
    const result={inputName:item.origin,status:'failed',reason:'',targetName:'',url:null,blob:null};
    try{
      if(item.hashError)throw item.hashError;
      const source=item.source===undefined?await fetchJson(API+'/version_file/'+item.hash+'?algorithm=sha1'):item.source;
      const fallback=source?null:await fallbackProject(item,x,result);
      if(!source&&!fallback){
        result.status='unidentified';
        result.reason='No exact hash match. Filename and internal metadata could not confirm the project.'+
          (result.url?' Possible project linked for manual review.':'');
        return result;
      }
      const project=fallback?.project||await cachedProject(source.project_id);
      if(!project){result.reason='Source project metadata was not available on Modrinth.';return result}
      result.url=projectUrl(project,x.category);
      if(project.project_type!==CATS[x.category].project){
        result.status='unidentified';result.reason=`Modrinth identifies this as ${project.project_type}, not ${CATS[x.category].label.toLowerCase()}.`;return result;
      }
      if(validVersion(source,x)){
        result.status='copied';result.targetName=safeName(item.name);
        result.reason=`Already compatible with Minecraft ${x.target}${x.category==='mods'?` / ${x.loader}`:''}; original file retained and hash identified.`;
        result.url=releaseUrl(project,x.category,source);result.blob=item.blob;return result;
      }
      const choices=sortedChoices(await getProjectVersions(project.id,x.target),x);
      if(!choices.length){
        result.status='unavailable';result.reason=`No official ${x.target}${x.category==='mods'?` / ${x.loader}`:x.category==='shaders'&&x.platform!=='any'?` / ${x.platform}`:''} release was found for ${project.title||project.slug}.`;
        return result;
      }
      let lastError='';
      for(const version of choices.slice(0,5)){
        const file=chooseFile(version,CATS[x.category].ext);
        result.url=releaseUrl(project,x.category,version);
        result.targetName=file.filename;
        try{
          const data=await downloadAndVerify(file);
          if(fallback){
            const target=await manifest(new Blob([data]),x.category);
            if(!target||(fallback.id?target.id!==fallback.id:target.description!==fallback.description)){
              lastError='Internal metadata does not match the original file';break;
            }
          }
          result.status='downloaded';result.reason=(fallback?'Metadata match ('+(fallback.id||'pack description')+'). ':'')+`Verified ${project.title||project.slug} ${version.version_number} for Minecraft ${x.target}.`;
          result.blob=new Blob([data]);return result;
        }catch(e){lastError=e.message}
      }
      result.reason=`A compatible release exists, but downloading/verifying it failed after retries: ${lastError}. Use the official release page to try manually.`;
      return result;
    }catch(e){result.reason=`Lookup or processing failed: ${e.message}`;return result}
  }
  function updateProgress(x){x.progress=x.total?Math.min(96,Math.round(x.completed/x.total*96)):0;x.progressText=`Processed ${x.completed} of ${x.total} files`;if(x.id===active&&(!x.lastPaint||Date.now()-x.lastPaint>100||x.completed===x.total)){x.lastPaint=Date.now();render()}}
  async function startConversion(x){
    if(x.status!=='setup')return;
    x.status='running';x.progress=0;x.progressText='Reading uploaded files...';x.results=[];x.completed=0;x.total=0;x.error=null;x.notice=true;x.showReport=false;
    beginTask(x.id);render();
    try{
      const {items,early}=await prepareFiles(x);
      if(isCancelled(x.id))return;
      x.results.push(...early);x.total=items.length+early.length;x.completed=early.length;updateProgress(x);
      if(!globalThis.crypto?.subtle)throw new Error('Use HTTPS or localhost for checksum verification.');
      for(let offset=0;offset<items.length;offset+=50){
        if(isCancelled(x.id))return;
        const batch=items.slice(offset,offset+50);
        x.progressText='Identifying files '+(offset+1)+'–'+(offset+batch.length)+' of '+items.length;
        if(x.id===active)render();
        await identifyBatch(batch,x);
        await pool(batch,4,async item=>{
          if(isCancelled(x.id))return;
          const result=await processOne(item,x);
          if(isCancelled(x.id))return;
          x.results.push(result);x.completed++;updateProgress(x);
        });
      }
      if(isCancelled(x.id))return;
      x.progress=100;x.status='results';x.results.sort((a,b)=>a.inputName.localeCompare(b.inputName));
      x.unread=active!==x.id;x.notice=true;
      if(x.unread)balloonId=x.id;
      render();
    }catch(e){
      if(isCancelled(x.id))return;
      x.error=`Conversion stopped: ${e.message}`;
      x.results.push({inputName:'Conversion',status:'failed',reason:x.error,url:null});
      x.status='results';x.unread=active!==x.id;x.notice=true;
      if(x.unread)balloonId=x.id;render();
    }finally{processing.delete(x.id)}
  }
  function buildReport(x){
    const n=resultCounts(x);
    const lines=[
      'HOTSWAP — CONVERSION REPORT',
      'Generated: '+new Date().toLocaleString(),
      'Instance: '+x.name,
      'Category: '+CATS[x.category].label,
      'Target Minecraft: '+x.target,
      x.category==='mods'?'Mod loader: '+x.loader:x.category==='shaders'?'Shader platform: '+x.platform:'Compatibility: Official Modrinth releases',
      '',
      `SUCCESSFUL / ALREADY COMPATIBLE: ${n.downloaded}`,
      `UNAVAILABLE: ${n.unavailable}`,
      `FAILED / UNIDENTIFIED: ${n.failed}`,
      '',
      'Exact hashes are preferred. Fallback matches check embedded metadata. Only official compatible Modrinth releases are selected.',
      'Unavailable means no official compatible release was found. Failed means lookup, extraction, or download failed.',
      'A project page is NOT a guarantee that a compatible manual download exists.',
      '',
      'FILES',
      '========================================================'
    ];
    x.results.forEach((r,i)=>{lines.push(
      `${i+1}. ${r.inputName}`,
      `   Status: ${r.status.toUpperCase()}`,
      `   Details: ${r.reason}`,
      r.targetName?`   Target file: ${r.targetName}`:'',
      r.url?`   Official Modrinth link: ${r.url}`:'',
      ''
    )});
    lines.push('Powered by Modrinth (independent community tool; not affiliated with Modrinth).','');
    return lines.filter(s=>s!==null).join('\r\n');
  }
  function browserSave(blob,name){
    const url=URL.createObjectURL(blob);const a=document.createElement('a');
    a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function reportFileName(x){return `Hotswap-${x.category}-${x.target}-Report.txt`.replace(/[^\w.-]/g,'_')}
  function saveReport(x){browserSave(new Blob([buildReport(x)],{type:'text/plain;charset=utf-8'}),reportFileName(x))}
  async function saveZip(x){
    if(!window.JSZip){notify('ZIP library unavailable. Check your internet connection and reload.');return}
    x.saveBusy=true;x.zipProgress=0;x.notice=true;render();
    let handle=null;
    try{
      const fileName=`Hotswap-${x.category}-${x.target}.zip`.replace(/[^\w.-]/g,'_');
      if(window.showSaveFilePicker){
        try{handle=await window.showSaveFilePicker({suggestedName:fileName,types:[{description:'ZIP archive',accept:{'application/zip':['.zip']}}]})}
        catch(e){if(e.name==='AbortError'){x.saveBusy=false;render();return}handle=null}
      }
      const zip=new JSZip(),folder=zip.folder(CATS[x.category].folder),nameCounts=new Map();
      for(const r of x.results){
        if((r.status!=='downloaded'&&r.status!=='copied')||!r.blob)continue;
        const name=safeName(r.targetName||r.inputName);
        const k=name.toLowerCase(),n=(nameCounts.get(k)||0)+1;nameCounts.set(k,n);
        const clean=n>1?name.replace(/(\.[^.]+)?$/,` (${n})$1`):name;
        folder.file(clean,r.blob);
      }
      zip.file('Conversion-Report.txt',buildReport(x));
      const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:4}},p=>{
        x.zipProgress=p.percent||0;
        if(x.id===active){const track=document.querySelector('.fill');const pct=document.querySelector('.progress-row span:last-child');if(track&&pct&&x.saveBusy){track.style.width=x.zipProgress+'%';pct.textContent=Math.round(x.zipProgress)+'%'}}
      });
      if(handle){const stream=await handle.createWritable();await stream.write(blob);await stream.close()}
      else browserSave(blob,fileName);
      notify('ZIP prepared with the conversion report inside.');
    }catch(e){notify(`ZIP could not be saved: ${e.message}`)}
    finally{x.saveBusy=false;x.zipProgress=null;render()}
  }
  // Capture the drop entries synchronously before the browser releases them.
  async function receiveDrop(data,x){
    const category=x.category;
    const entries=Array.from(data.items||[],item=>item.webkitGetAsEntry?.()).filter(Boolean);
    if(!entries.length){addInputs(x,Array.from(data.files));return}
    const files=[];
    async function collect(entry){
      if(entry.isDirectory){
        const reader=entry.createReader();
        while(true){
          const batch=await new Promise((resolve,reject)=>reader.readEntries(resolve,reject));
          if(!batch.length)break;
          for(const child of batch)await collect(child);
        }
      }else if(/\.(jar|zip)$/i.test(entry.name)){
        files.push(await new Promise((resolve,reject)=>entry.file(resolve,reject)));
      }
    }
    try{
      for(const entry of entries)await collect(entry);
      if(!insts.includes(x)||x.category!==category||x.status!=='setup')return;
      if(files.length)addInputs(x,files);
      else notify('No JAR or ZIP files found.');
    }catch{notify('Could not read the drop. Try Choose folder or Choose files.')}
  }
  picker.addEventListener('change',()=>{
    const x=lookup(Number(picker.dataset.targetId));
    if(x&&picker.files.length)addInputs(x,Array.from(picker.files));
    picker.value='';
  });

  initOnce();
})();
