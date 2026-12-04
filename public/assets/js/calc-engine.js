/**
 * BikesExplained calculator engine: pure calculation functions (calculator spec v0.10 ARCH-001).
 * No DOM, animation, network, or storage. Plain JavaScript with JSDoc types, not TypeScript (a recorded
 * ARCH-001 deviation, A.5). Browser global CalcEngine; Node module for tests.
 * A setup is {front, rear, tire:[widthMm, bsdMm], measuredM}; arrays ascending.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CalcEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
/** Standard gravity, m/s² */
const G = 9.80665;
/** Wheel circumference in m (CALC-001): measured if given, else from the ISO tire. @param {{tire:number[],measuredM?:number|null}} p */
function circumference(p){return p.measuredM ?? Math.PI*(p.tire[1]+2*p.tire[0])/1000;}
/** Every front × rear combination, sorted by ratio, numbered by ratio rank (GEAR-001). */
function numberedGears(p){return p.front.flatMap((f,fi)=>p.rear.map((r,ri)=>({f,r,fi,ri,ratio:f/r,dev:circumference(p)*f/r}))).sort((a,b)=>a.ratio-b.ratio||a.f-b.f||a.r-b.r).map((g,i)=>({...g,n:i+1}));}
/** Generic cross-chain advisory for 2× setups (GEAR-003). */
function crossChain(p,fi,ri){return p.front.length===2&&((fi===1&&ri>=p.rear.length-2)||(fi===0&&ri<=1));}
/** Ratio and development range of a setup (CMP-D). */
function summarize(p){const min=Math.min(...p.front)/Math.max(...p.rear),max=Math.max(...p.front)/Math.min(...p.rear);return {min,max,range:max/min*100,minDev:circumference(p)*min,maxDev:circumference(p)*max};}
/** Recommended gear for a climbing speed and target cadence, and the easier gears left (CALC-I06, CALC-I07). */
function recommendGear(p,speed,target){
 const rows=numberedGears(p),pool=rows.filter(g=>!crossChain(p,g.fi,g.ri)),use=pool.length?pool:rows,cad=g=>60*speed/g.dev;
 const best=Math.min(...use.map(g=>Math.abs(cad(g)-target)));
 const g=use.filter(x=>Math.abs(cad(x)-target)<=best+1e-6).sort((a,b)=>cad(b)-cad(a)||a.n-b.n)[0];
 return {fi:g.fi,ri:g.ri,cadence:cad(g),dev:g.dev,easier:pool.filter(x=>x.dev<g.dev-1e-12).length};
}
/** Climbing speed and required development for a power target, with each candidate's match and recommended gear (CALC-I00 to CALC-I07, SOLVER-001). */
function solveClimb(ride,target,cadence,candidates){
 if(ride.grade<0||ride.grade>20||target<50||target>500||cadence<60||cadence>90)throw new Error('Choose a grade from 0% to 20% and valid climbing targets.');
 const theta=Math.atan(ride.grade/100),m=ride.riderKg+ride.bikeKg;
 const power=v=>(.5*ride.rho*ride.cda*v**3+ride.crr*m*G*Math.cos(theta)*v+m*G*Math.sin(theta)*v)/ride.eff;
 let lo=0,hi=5;while(power(hi)<target&&hi<30)hi=Math.min(30,hi*2);
 if(power(hi)<target)throw new Error('Unable to calculate with these settings.');
 for(let i=0;i<100&&hi-lo>.000001;i++){const mid=(lo+hi)/2;if(power(mid)<target)lo=mid;else hi=mid;}
 const speed=(lo+hi)/2,dev=speed*60/cadence;
 return {speed,dev,matches:candidates.map(item=>{const p=item.p||item,s=summarize(p),rec=recommendGear(p,speed,cadence);return {p,key:item.key||null,min:s.min,minDev:s.minDev,cadence:60*speed/s.minDev,satisfied:s.minDev<=dev,rec};})};
}
return { G, circumference, numberedGears, crossChain, summarize, recommendGear, solveClimb };
});
