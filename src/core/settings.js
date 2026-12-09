const settings={collision:false,sfx:50,music:50,mirror:false,quality:'standard',performance:false};try{Object.assign(settings,JSON.parse(localStorage.getItem('system-settings-v1')||'{}'))}catch{}
for(const k of ['sfx','music'])settings[k]=Number.isFinite(+settings[k])?Math.max(0,Math.min(100,+settings[k])):50;
function saveSettings(){try{localStorage.setItem('system-settings-v1',JSON.stringify(settings))}catch{}}
if(!['eco','standard','high','native'].includes(settings.quality))settings.quality='standard';
