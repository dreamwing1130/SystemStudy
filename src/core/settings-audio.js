const settings={collision:false,sfx:50,music:50,mirror:false};try{Object.assign(settings,JSON.parse(localStorage.getItem('system-settings-v1')||'{}'))}catch{}
for(const k of ['sfx','music'])settings[k]=Number.isFinite(+settings[k])?Math.max(0,Math.min(100,+settings[k])):50;
const bgm=new Audio();bgm.loop=true;bgm.volume=settings.music/100;
// Future licensed track: set bgm.src to a file under assets/music/, then play after a user gesture.
function saveSettings(){try{localStorage.setItem('system-settings-v1',JSON.stringify(settings))}catch{}}
let audio;function sound(empty){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=empty?'triangle':'sine';o.frequency.setValueAtTime(empty?150:760,t);o.frequency.exponentialRampToValueAtTime(empty?85:420,t+.09);if(!settings.sfx)return;g.gain.setValueAtTime(.3*settings.sfx/100,t);g.gain.exponentialRampToValueAtTime(.00001,t+.12);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.13)}catch{}}
