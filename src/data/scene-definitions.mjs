// Static scene geometry and travel data; furniture catalog remains independent.
export const sceneDefinitions=Object.freeze({
 study:Object.freeze({id:'study',cols:16,rows:16,wallRows:6,spawn:Object.freeze([8,13]),requiresAgreement:false,background:'floor-wood-001',exit:'stationery',lighting:'switchable'}),
 stationery:Object.freeze({id:'stationery',cols:32,rows:32,wallRows:6,spawn:Object.freeze([16,29]),requiresAgreement:true,background:null,exit:'study',lighting:'always'})
});
