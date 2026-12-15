// Shared by the browser and the Node CLI. Classic script for file:// use.
const HotswapMatching = (() => {
  'use strict';
  const CATS={mods:{label:'Mods',icon:'blocks',folder:'mods',ext:'.jar',project:'mod'},resourcepacks:{label:'Resource Packs',icon:'layers',folder:'resourcepacks',ext:'.zip',project:'resourcepack'},shaders:{label:'Shaders',icon:'sun',folder:'shaderpacks',ext:'.zip',project:'shader'}};
  function chooseFile(version,ext){
    return [...(version.files||[])].filter(f=>String(f.filename||'').toLowerCase().endsWith(ext))
      .sort((a,b)=>Number(!!b.primary)-Number(!!a.primary))[0];
  }
  function validVersion(v,x){
    if(!v||!Array.isArray(v.game_versions)||!v.game_versions.includes(x.target))return false;
    if(x.category==='mods'&&!v.loaders?.includes(x.loader))return false;
    if(x.category==='shaders'&&x.platform!=='any'&&!v.loaders?.includes(x.platform))return false;
    return !!chooseFile(v,CATS[x.category].ext);
  }
  function sortedChoices(vs,x){
    const stability={release:0,beta:1,alpha:2};
    return vs.filter(v=>validVersion(v,x)).sort((a,b)=>
      (stability[a.version_type]??3)-(stability[b.version_type]??3)||
      new Date(b.date_published||0)-new Date(a.date_published||0));
  }

  return {CATS, chooseFile, validVersion, sortedChoices};
})();
if (typeof module !== 'undefined') module.exports = HotswapMatching;
