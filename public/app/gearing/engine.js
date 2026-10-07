/**
 * Bike Gearing engine: pure calculation, validation and guidance functions.
 * No DOM, state, storage or network access (spec ARCH-001, SEC-001).
 * Extracted verbatim from the v0.7 prototype and verified by src/tests/engine.spec.test.js.
 * Works as a browser global (window.GearingEngine) and as a Node module.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GearingEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const G = 9.80665;
const LB_KG = 0.45359237;
const MPH_MPS=.44704;
const DENSITY_FACTOR=.3048**3/LB_KG, AREA_FACTOR=1/.09290304, MAX_SPEED=60*.44704;
const elevationPresets={sea:{rho:1.225,imperial:'Sea level',metric:'Sea level'},ft3000:{rho:1.121033254824899,imperial:'3,000 ft',metric:'914 m'},ft5000:{rho:1.0555847775465552,imperial:'5,000 ft',metric:'1,524 m'},ft10000:{rho:.9047733717124179,imperial:'10,000 ft',metric:'3,048 m'}};
const defaultRide = () => ({cadence:80,grade:0,riderKg:175*LB_KG,bikeKg:22*LB_KG,cda:.4,crr:.005,eff:.97,rho:1.225});
const presets={
 road_current_5034:{group:'Road — Current/common',name:'Road 2× 50/34 + 11–36 (12-speed)',front:[34,50],rear:[11,12,13,14,15,17,19,21,24,28,32,36],tire:[28,622]},
 road_current_5236:{group:'Road — Current/common',name:'Road 2× 52/36 + 11–34 (12-speed)',front:[36,52],rear:[11,12,13,14,15,17,19,21,24,27,30,34],tire:[28,622]},
 road_old_28:{group:'Road — Older/common',name:'Road 2× 50/34 + 11–28 (11-speed)',front:[34,50],rear:[11,12,13,14,15,17,19,21,23,25,28],tire:[28,622]},
 road_old_32:{group:'Road — Older/common',name:'Road 2× 50/34 + 11–32 (11-speed)',front:[34,50],rear:[11,12,13,14,16,18,20,22,25,28,32],tire:[28,622]},
 road_old_5236:{group:'Road — Older/common',name:'Road 2× 52/36 + 11–28 (11-speed)',front:[36,52],rear:[11,12,13,14,15,17,19,21,23,25,28],tire:[28,622]},
 road_old_5339:{group:'Road — Older/common',name:'Road 2× 53/39 + 11–28 (11-speed)',front:[39,53],rear:[11,12,13,14,15,17,19,21,23,25,28],tire:[25,622]},
 gravel_2x:{group:'Gravel — Current/common',name:'Gravel 2× 46/30 + 11–36 (12-speed)',front:[30,46],rear:[11,12,13,15,17,19,21,24,28,32,34,36],tire:[40,622]},
 gravel_1x40:{group:'Gravel — Current/common',name:'Gravel 1× 40 + 11–44 (12-speed)',front:[40],rear:[11,12,13,15,17,19,21,24,28,32,38,44],tire:[40,622]},
 gravel_1x42:{group:'Gravel — Current/common',name:'Gravel 1× 42 + 10–44 (12-speed)',front:[42],rear:[10,11,12,13,15,17,19,21,24,28,36,44],tire:[40,622]},
 gravel_old_2x:{group:'Gravel — Older/common',name:'Gravel 2× 48/32 + 11–34 (10-speed)',front:[32,48],rear:[11,13,15,17,19,21,24,27,30,34],tire:[38,622]},
 gravel_old_4630:{group:'Gravel — Older/common',name:'Gravel 2× 46/30 + 11–36 (10-speed)',front:[30,46],rear:[11,13,15,17,19,21,24,28,32,36],tire:[38,622]},
 gravel_old_1x:{group:'Gravel — Older/common',name:'Gravel 1× 42 + 11–42 (10-speed)',front:[42],rear:[11,13,15,18,21,24,28,32,36,42],tire:[38,622]},
 hybrid_3x9:{group:'Hybrid / commuter — Older/common',name:'Hybrid 3× 48/36/26 + 11–34 (9-speed)',front:[26,36,48],rear:[11,13,15,17,20,23,26,30,34],tire:[38,622]},
 hybrid_3x7:{group:'Hybrid / commuter — Older/common',name:'Hybrid 3× 48/38/28 + 14–34 (7-speed)',front:[28,38,48],rear:[14,16,18,21,24,28,34],tire:[38,622]},
 mtb_51:{group:'Mountain — Current/common',name:'Mountain 1× 32 + 10–51 (12-speed)',front:[32],rear:[10,12,14,16,18,21,24,28,33,39,45,51],tire:[61,622]},
 mtb_52:{group:'Mountain — Current/common',name:'Mountain 1× 32 + 10–52 (12-speed)',front:[32],rear:[10,12,14,16,18,21,24,28,33,39,45,52],tire:[61,622]},
 mtb_3x8:{group:'Mountain — Older/common',name:'Mountain 3× 44/32/22 + 11–34 (8-speed)',front:[22,32,44],rear:[11,13,15,18,21,24,28,34],tire:[54,559]},
 mtb_2x10:{group:'Mountain — Older/common',name:'Mountain 2× 36/22 + 11–36 (10-speed)',front:[22,36],rear:[11,13,15,17,19,21,24,28,32,36],tire:[57,584]},
 mtb_1x11:{group:'Mountain — Older/common',name:'Mountain 1× 30 + 11–42 (11-speed)',front:[30],rear:[11,13,15,17,19,21,24,28,32,36,42],tire:[57,584]},
 mtb_1x12:{group:'Mountain — Older/common',name:'Mountain 1× 32 + 10–50 (12-speed)',front:[32],rear:[10,12,14,16,18,21,24,28,32,36,42,50],tire:[60,622]}
};


delete presets.hybrid_3x9;delete presets.hybrid_3x7;delete presets.mtb_3x8;
presets.road_current_5034.rear=[11,12,13,14,15,17,19,21,24,28,32,34];
presets.gravel_2x.rear=[11,13,15,17,19,21,24,28,32,36];
presets.gravel_1x40.rear=[10,12,14,16,18,21,24,28,32,38,44];

function circumference(p){return p.measuredM ?? Math.PI*(p.tire[1]+2*p.tire[0])/1000;}
function calculate(p,fi,ri,ride){
 const f=p.front[fi],r=p.rear[ri],ratio=f/r,c=circumference(p),dev=c*ratio,v=ride.inputMode==='speed'?ride.speedMps:dev*ride.cadence/60,cadence=ride.inputMode==='speed'?60*v/dev:ride.cadence;
 const theta=Math.atan(ride.grade/100),m=ride.riderKg+ride.bikeKg;
 const aero=.5*ride.rho*ride.cda*v**3,rolling=ride.crr*m*G*Math.cos(theta)*v,gravity=m*G*Math.sin(theta)*v;
 const wheel=aero+rolling+gravity,pedal=Math.max(0,wheel/ride.eff);
 if(![ratio,c,dev,v,wheel,pedal].every(Number.isFinite))throw new Error('Unable to calculate with these settings.');
 return {f,r,ratio,dev,v,cadence,pedal,wheel,aero,rolling,gravity,gearInches:c/Math.PI/.0254*ratio,wheelRpm:v/c*60};
}
function summarize(p){const min=Math.min(...p.front)/Math.max(...p.rear),max=Math.max(...p.front)/Math.min(...p.rear);return {min,max,range:max/min*100,minDev:circumference(p)*min,maxDev:circumference(p)*max};}
function numberedGears(p){return p.front.flatMap((f,fi)=>p.rear.map((r,ri)=>({f,r,fi,ri,ratio:f/r,dev:circumference(p)*f/r}))).sort((a,b)=>a.ratio-b.ratio||a.f-b.f||a.r-b.r).map((g,i)=>({...g,n:i+1}));}
function crossChain(p,fi,ri){return p.front.length===2&&((fi===1&&ri>=p.rear.length-2)||(fi===0&&ri<=1));}
function closestGear(p,target){const rows=numberedGears(p),best=Math.min(...rows.map(g=>Math.abs(g.dev-target)));return rows.filter(g=>Math.abs(g.dev-target)<=best+1e-6).sort((a,b)=>Number(crossChain(p,a.fi,a.ri))-Number(crossChain(p,b.fi,b.ri))||a.n-b.n)[0];}
function startingGear(p,speed){const v=speed>0?speed:15*.44704,rows=numberedGears(p),best=Math.min(...rows.map(g=>Math.abs(60*v/g.dev-85)));return rows.filter(g=>Math.abs(60*v/g.dev-85)<=best+1e-6).sort((a,b)=>Number(crossChain(p,a.fi,a.ri))-Number(crossChain(p,b.fi,b.ri))||a.n-b.n)[0];}
function solveClimb(ride,target,cadence,candidates){
 if(ride.grade<0||ride.grade>20||target<50||target>500||cadence<60||cadence>90)throw new Error('Choose a grade from 0% to 20% and valid climbing targets.');
 const theta=Math.atan(ride.grade/100),m=ride.riderKg+ride.bikeKg;
 const power=v=>(.5*ride.rho*ride.cda*v**3+ride.crr*m*G*Math.cos(theta)*v+m*G*Math.sin(theta)*v)/ride.eff;
 let lo=0,hi=5;while(power(hi)<target&&hi<30)hi=Math.min(30,hi*2);
 if(power(hi)<target)throw new Error('Unable to calculate with these settings.');
 for(let i=0;i<100&&hi-lo>.000001;i++){const mid=(lo+hi)/2;if(power(mid)<target)lo=mid;else hi=mid;}
 const speed=(lo+hi)/2,dev=speed*60/cadence;
 return {speed,dev,matches:candidates.map(p=>{const s=summarize(p);return {p,min:s.min,minDev:s.minDev,cadence:60*speed/s.minDev,satisfied:s.minDev<=dev};})};
}
function parseTeeth(raw,minCount,maxCount,min,max){
 const parts=raw.split(',').map(x=>x.trim());
 if(!raw.trim()||parts.some(x=>!/^\d+$/.test(x)))throw new Error('Use comma-separated whole tooth counts only. Do not leave empty entries.');
 if(parts.length<minCount||parts.length>maxCount)throw new Error(minCount===maxCount?`Enter exactly ${minCount} tooth count${minCount===1?'':'s'} to match the chainring selector.`:`Enter ${minCount}–${maxCount} tooth counts.`);
 const values=parts.map(Number);
 if(values.some(n=>!Number.isSafeInteger(n)||n<min||n>max))throw new Error(`Each tooth count must be a whole number from ${min} to ${max}.`);
 const duplicate=values.find((n,i)=>values.indexOf(n)!==i);
 if(duplicate!==undefined)throw new Error(`Duplicate tooth count: ${duplicate}. Each value must be unique.`);
 return values.sort((a,b)=>a-b);
}
const BOUND_TOL=1e-9; /* relative tolerance: absorbs unit-conversion float noise so exact decimal endpoints (96.56064 km/h, 36.2873896 kg) are accepted */
function withinBounds(n,lo,hi){return Number.isFinite(n)&&n>=lo-BOUND_TOL*Math.max(1,Math.abs(lo))&&n<=hi+BOUND_TOL*Math.max(1,Math.abs(hi));}
const fmtBound=x=>String(Number(x.toPrecision(10)));
function strictNumber(raw,min,max,integer=false){
 if(!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))throw new Error('Enter a number. Blank, exponent, and malformed values are not accepted.');
 const n=Number(raw);if(!Number.isFinite(n)||!withinBounds(n,min,max)||(integer&&!Number.isInteger(n)))throw new Error(`Enter ${integer?'a whole number':'a number'} from ${fmtBound(min)} to ${fmtBound(max)}.`);return n;
}
function nearOverlap(rows,i){return (i>0&&rows[i].ratio/rows[i-1].ratio-1<=.03)||(i<rows.length-1&&rows[i+1].ratio/rows[i].ratio-1<=.03);}
function cadenceAdvice(c,summary,inputMode){
 if(c.v===0||c.wheel<=0)return {level:'none',text:''};
 const input=inputMode,s=summary,low=c.cadence<50,high=c.cadence>100;
 if(!low&&!high)return {level:'none',text:''};
 const heading=low?'Very slow pedaling.':c.cadence>120?'Very high cadence.':'Fast pedaling.';
 let text;
 if(input==='cadence')text=low?'Increase the entered cadence if you want to pedal faster.':'Lower the entered cadence if you want to pedal more slowly.';
 else if(low)text=c.dev<=s.minDev+1e-9?'This setup is already in its lowest gear. A higher target speed would increase cadence, but would also change estimated power.':'Choose a lower gear to pedal faster at your selected speed.';
 else text=c.dev>=s.maxDev-1e-9?'This setup is already in its highest gear. A lower target speed would reduce cadence.':'Choose a higher gear or reduce your target speed.';
 return {level:c.cadence>120?'strong':low?'slow':'fast',text:heading+' '+text};
}
function powerGuidance(c,ride,target,enabled){
 if(c.v<=0||c.wheel<=0)return {band:'',flag:'',id:''};
 const EPS=1e-9; /* absorbs floating-point noise only; spec boundaries (BAND-001..005, FLAG-002) are exact */
 let band='';const pct=enabled?c.pedal/target*100:0;
 if(enabled)band=pct<75-EPS?'Well below selected climbing target':pct<90-EPS?'Below selected climbing target':pct<=110+EPS?'Near selected climbing target':pct<=130+EPS?'Above selected climbing target':'Well above selected climbing target';
 if(enabled&&ride.grade===0&&pct>130+EPS)return {band:'',id:'FLAG-002',flag:ride.inputMode==='speed'?'Your selected speed requires substantially more estimated power than the selected climbing target. Reducing speed would lower the estimate.':'The speed produced by this gear at your entered cadence requires substantially more estimated power than the selected climbing target. A lower gear or lower cadence would reduce speed and the estimate.'};
 if(ride.grade>3&&c.pedal<40)return {band,id:'FLAG-003',flag:ride.inputMode==='speed'?'Your selected speed gives a low estimated climbing power. Check that the speed matches the climb you want to explore.':'This gear at your entered cadence gives a low estimated climbing speed and power. Check that the cadence matches the climb you want to explore.'};
 if(ride.inputMode==='cadence'&&ride.grade===0&&c.v<8*.44704)return {band,id:'FLAG-001',flag:'At your entered cadence, this gear produces a low road speed. Select a higher gear or increase cadence if you want to go faster.'};
 return {band,flag:'',id:''};
}

/** INPUT-004: density from geometric elevation (metres), U.S. Standard Atmosphere 1976 troposphere. */
function densityFromElevation(hMeters){const H=6356766*hMeters/(6356766+hMeters);return 1.225*Math.pow(1-0.0065*H/288.15,9.80665/(287.05287*0.0065)-1);}

return {G,LB_KG,MPH_MPS,DENSITY_FACTOR,AREA_FACTOR,MAX_SPEED,elevationPresets,defaultRide,presets,
  circumference,calculate,summarize,numberedGears,crossChain,closestGear,startingGear,solveClimb,
  parseTeeth,strictNumber,withinBounds,nearOverlap,cadenceAdvice,powerGuidance,densityFromElevation};
});
