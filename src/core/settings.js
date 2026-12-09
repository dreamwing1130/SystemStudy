// Default to the device's actual pixel ratio; explicit lower quality remains available.
const settings={collision:false,sfx:50,music:50,mirror:false,quality:'native',qualityRevision:1,performance:false};
try{
 const saved=JSON.parse(localStorage.getItem('system-settings-v1')||'{}')||{};
 Object.assign(settings,saved);
 // Prior releases defaulted to standard, even on high-density displays.
 // Upgrade the legacy default once; later explicit choices are preserved.
 if(saved.qualityRevision!==1&&saved.quality==='standard')settings.quality='native';
}catch{}
settings.qualityRevision=1;
for(const k of ['sfx','music'])settings[k]=Number.isFinite(+settings[k])?Math.max(0,Math.min(100,+settings[k])):50;
if(!['eco','standard','high','native'].includes(settings.quality))settings.quality='native';
function saveSettings(){try{localStorage.setItem('system-settings-v1',JSON.stringify(settings))}catch{}}
