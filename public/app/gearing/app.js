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
for(const p of Object.values(presets)){p.category=p.name.split(' ')[0];p.group=p.category+' examples';p.name=presetLabel(p);}

'use strict';
const G = 9.80665;
const LB_KG = 0.45359237;
const $ = id => document.getElementById(id);
const copy = value => JSON.parse(JSON.stringify(value));
const defaultRide = () => ({cadence:80,grade:0,riderKg:175*LB_KG,bikeKg:22*LB_KG,cda:.4,crr:.005,eff:.97,rho:1.225});
// Pure calculation functions: no document, state, storage, or network dependency.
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
function strictNumber(raw,min,max,integer=false){
 if(!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw.trim()))throw new Error('Enter a number. Blank, exponent, and malformed values are not accepted.');
 const n=Number(raw);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw new Error(`Enter ${integer?'a whole number':'a number'} from ${min} to ${max}.`);return n;
}
let state={elevation:'sea',ride:defaultRide(),units:'imperial',mode:'understanding',active:makePreset('road_current_5034'),baseline:makePreset('road_current_5034'),comparison:null};
let teaching='Choose a front chainring or rear sprocket to see how each pedal turn moves the bike.';
let editorTarget='active',editorReturn=null,announceTimer=null,zoomReturn=null,zoom={scale:1,x:300,y:150};
const current=()=>state.active.data;
const DENSITY_FACTOR=.3048**3/LB_KG, AREA_FACTOR=1/.09290304, MAX_SPEED=60*.44704;
const elevationPresets={sea:{rho:1.225,imperial:'Sea level',metric:'Sea level'},ft3000:{rho:1.121033254824899,imperial:'3,000 ft',metric:'914 m'},ft5000:{rho:1.0555847775465552,imperial:'5,000 ft',metric:'1,524 m'},ft10000:{rho:.9047733717124179,imperial:'10,000 ft',metric:'3,048 m'}};
const displayedValues={};let transferredCadence=false,transferredSpeed=false;
function boundedDisplay(value,low,high,decimals){const text=value.toFixed(decimals);return Number(text)<low||Number(text)>high?String(value):text;}
function writeValue(id,value){$(id).value=String(value);displayedValues[id]=String(value);}
function activeCalculation(){return calculate(current(),state.active.fi,state.active.ri,state.ride);}
function syncDriveInputs(writeMaster=false){
 const c=activeCalculation(),speedMode=state.ride.inputMode==='speed';
 $('speedInputGroup').hidden=!speedMode;$('cadenceInputGroup').hidden=speedMode;
 $('desiredSpeedLabel').textContent=`Desired speed (${state.units==='imperial'?'mph':'km/h'})`;
 $('desiredSpeed').max=state.units==='imperial'?'60':String(MAX_SPEED*3.6);
 if(writeMaster||!speedMode)writeValue('desiredSpeed',boundedDisplay(state.units==='imperial'?c.v/.44704:c.v*3.6,0,Number($('desiredSpeed').max),1));
 if(writeMaster||speedMode)writeValue('cadence',c.cadence.toFixed(1));
 $('toggleDrive').textContent=speedMode?'Set cadence instead':'Set speed instead';
 $('toggleDrive').setAttribute('aria-pressed',String(!speedMode));
 
}
function switchDrive(){
 const invalid=pendingErrors().filter(e=>!((transferredCadence&&e.id==='cadence'||transferredSpeed&&e.id==='desiredSpeed')&&e.value===displayedValues[e.id]));
 if(invalid.length){$('status').textContent='Correct the marked input before changing how speed and cadence are set.';return;}
 const c=activeCalculation(),toCadence=state.ride.inputMode==='speed';
 state.ride.cadence=c.cadence;state.ride.speedMps=c.v;state.ride.inputMode=toCadence?'cadence':'speed';
 transferredCadence=toCadence&&(c.cadence<30||c.cadence>130);transferredSpeed=!toCadence&&c.v>MAX_SPEED;
 setError('cadence',transferredCadence?'Calculated cadence is outside the editable 30–130 rpm range. Enter a value in range, or choose Set speed instead.':'');
 setError('desiredSpeed',transferredSpeed?'Calculated speed is outside the editable range. Enter a speed in range, or choose Set cadence instead.':'');syncDriveInputs(true);refreshInputNotice();
 teaching=toCadence?'Cadence now stays fixed when you shift, so your speed changes.':'Speed now stays fixed when you shift, so your pedaling rate changes.';
 renderMain();renderCompare();
}
function physicsFactor(id){return state.units==='imperial'?(id==='rho'?DENSITY_FACTOR:AREA_FACTOR):1;}
function syncExpertField(id){
 const factor=physicsFactor(id),decimals=id==='rho'?(state.units==='imperial'?4:3):2;
 writeValue(id,boundedDisplay(state.ride[id]*factor,fieldRules[id][0]*factor,fieldRules[id][1]*factor,decimals));
 $(id).min=String(fieldRules[id][0]*factor);$(id).max=String(fieldRules[id][1]*factor);
 $(id+'Label').textContent=id==='rho'?`Air density (${state.units==='imperial'?'lb/ft³':'kg/m³'})`:`Drag area (${state.units==='imperial'?'ft²':'m²'})`;
}
function syncElevation(){
 for(const option of $('elevation').options)if(elevationPresets[option.value])option.textContent=elevationPresets[option.value][state.units];
 $('elevation').value=state.elevation;
}

const distance=m=>state.units==='imperial'?(m/.3048).toFixed(1)+' ft':m.toFixed(2)+' m';
const roadSpeed=v=>state.units==='imperial'?(v/.44704).toFixed(1)+' mph':(v*3.6).toFixed(1)+' km/h';
const weight=kg=>state.units==='imperial'?(kg/LB_KG).toFixed(0):kg.toFixed(1);
function tireLabel(p){
 const [w,b]=p.tire;const named={'61,622':'29×2.4 in','60,622':'29×2.35 in','61,584':'27.5×2.4 in','57,584':'27.5×2.25 in','50,559':'26×2.0 in','54,559':'26×2.1 in'};
 let name=named[p.tire.join(',')]||(b===622&&w<=50?`700×${w}c`:b===584&&w<=50?`650B×${w}`:'Custom tire');
 return `${name} (ISO ${w}-${b})`;
}
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function setError(id,message){$(id).setAttribute('aria-invalid',message?'true':'false');$(id+'Error').textContent=message;}
function pendingErrors(){return [...document.querySelectorAll('#understanding input[aria-invalid="true"], #climb input[aria-invalid="true"]')];}
function refreshInputNotice(){ $('inputNotice').textContent=pendingErrors().length?'Correct the marked input. Results keep the last valid value for that field.':''; }
function announce(){clearTimeout(announceTimer);announceTimer=setTimeout(()=>{const c=calculate(current(),state.active.fi,state.active.ri,state.ride);$('liveResults').textContent=`${$('selected').textContent}. Gear ratio ${c.ratio.toFixed(2)}. Distance per pedal turn ${distance(c.dev)}. Speed ${roadSpeed(c.v)}. Required cadence ${c.cadence.toFixed(1)} revolutions per minute. Power ${Math.round(c.pedal)} watts. ${$('cadenceGuidance').textContent} ${$('advisory').textContent}`;},180);}
function fillPresetPicker(select,setup){
 const groups=new Map();select.replaceChildren();Object.entries(presets).forEach(([key,p])=>{if(!groups.has(p.group)){const group=el('optgroup');group.label=p.group;groups.set(p.group,group);select.append(group);}const option=el('option',p.name);option.value=key;groups.get(p.group).append(option);});
 if(!setup.data.sourceId){const option=el('option',setup.data.name);option.value='saved-custom';select.append(option);}
 const custom=el('option','Custom drivetrain…');custom.value='edit-custom';select.append(custom);select.value=setup.data.sourceId||'saved-custom';
}
function createGearControls(){
 const p=current();$('frontGears').replaceChildren();$('rearGears').replaceChildren();
 [['front',p.front],['rear',p.rear]].forEach(([part,teeth])=>teeth.forEach((t,i)=>{const b=el('button',`${t}T`,'gearbtn');b.id=`${part}-${i}`;b.addEventListener('click',()=>shift(part==='front'?i:state.active.fi,part==='rear'?i:state.active.ri));$(part+'Gears').append(b);}));
 $('gearList').replaceChildren();numberedGears(p).forEach(g=>{const b=el('button',undefined,'gearrow');b.id=`gear-${g.fi}-${g.ri}`;b.dataset.fi=g.fi;b.dataset.ri=g.ri;b.addEventListener('click',()=>shift(g.fi,g.ri));$('gearList').append(b);});
}
function renderRows(container,p,selected,interactive){
 const scroll=container.scrollTop,rows=numberedGears(p);
 if(!interactive)container.replaceChildren();
 rows.forEach((g,i)=>{const row=interactive?container.children[i]:el('div',undefined,'gearrow static-row');const chosen=selected&&selected.fi===g.fi&&selected.ri===g.ri;
 const advisory=crossChain(p,g.fi,g.ri),overlap=nearOverlap(rows,i);
 const name=el('span',`Gear ${g.n}`);if(chosen)name.append(el('small','Selected'));
 const teeth=el('span',`${g.f}×${g.r}`);const ratio=el('span',g.ratio.toFixed(2));ratio.prepend(el('small','Ratio'));const dist=el('span',distance(g.dev));dist.append(el('small',advisory?'Chain angle':overlap?'Near overlap':'per turn'));
 row.replaceChildren(name,teeth,ratio,dist);
 if(interactive){row.setAttribute('aria-pressed',String(!!chosen));row.setAttribute('aria-label',`Gear ${g.n}, front ${g.f} teeth, rear ${g.r} teeth, ratio ${g.ratio.toFixed(2)}, ${distance(g.dev)} per pedal turn${advisory?', cross-chain advisory':''}${overlap?', near-overlap ratio':''}`);}else container.append(row);
 });container.scrollTop=scroll;
}
function renderMain(){
 try{
 const p=current(),a=state.active,c=calculate(p,a.fi,a.ri,state.ride),s=summarize(p);
 $('selected').textContent=`Selected: Gear ${numberedGears(p).find(g=>g.fi===a.fi&&g.ri===a.ri).n} · ${c.f} × ${c.r}`;
 $('dev').textContent=distance(c.dev);$('speed').textContent=roadSpeed(c.v);$('power').textContent=Math.round(c.pedal)+' W';$('rangePct').textContent=Math.round(s.range)+'%';$('ratio').textContent=c.ratio.toFixed(2);$('gearInches').textContent=c.gearInches.toFixed(1)+' in';$('wheelRpm').textContent=c.wheelRpm.toFixed(0);
 syncDriveInputs();
 $('cadenceResult').textContent=c.cadence.toFixed(1)+' rpm';
 $('cadenceResultLabel').textContent=state.ride.grade<0?'Cadence to pedal at this speed':state.ride.inputMode==='speed'?'Required cadence':'Pedal cadence';
 $('cadenceMeaning').textContent=c.v===0?'Stopped; no pedaling required.':state.ride.grade<0?'Cadence is pedal revolutions per minute; you may coast instead.':'Cadence is pedal revolutions per minute (rpm).';
 const guidance=cadenceAdvice(c);$('cadenceGuidance').hidden=!guidance.text;$('cadenceGuidance').className='cadence-guidance '+guidance.level;
 $('cadenceGuidance').textContent=guidance.text?guidance.text:'';
 $('resultWeight').textContent=`Rider ${weight(state.ride.riderKg)} ${state.units==='imperial'?'lb':'kg'} · Bike ${weight(state.ride.bikeKg)} ${state.units==='imperial'?'lb':'kg'}`;
 $('setupDetails').textContent=describe(p);$('explainText').textContent=teaching;
 const notices=[];if(c.v>0&&c.wheel<=0)notices.push('Gravity can sustain or increase this speed. No pedal power is needed; coasting or braking may be required.');
 if(crossChain(p,a.fi,a.ri))notices.push('Generic cross-chain advisory: this extreme chain angle may increase noise, friction, or wear. Manufacturer guidance varies.');
 $('advisory').textContent=notices.join(' ');
 [['front',p.front,a.fi],['rear',p.rear,a.ri]].forEach(([part,teeth,index])=>teeth.forEach((t,i)=>{const b=$(`${part}-${i}`);b.setAttribute('aria-pressed',String(index===i));b.setAttribute('aria-label',`${part==='front'?'Front chainring':'Rear sprocket'} ${t} teeth${index===i?', selected':''}`);}));
 $('frontSmaller').hidden=$('frontLarger').hidden=p.front.length===1;
 $('frontSmaller').disabled=a.fi===0;$('frontLarger').disabled=a.fi===p.front.length-1;$('rearSmaller').disabled=a.ri===0;$('rearLarger').disabled=a.ri===p.rear.length-1;
 $('frontSmaller').textContent=a.fi>0?`Smaller front · ${p.front[a.fi-1]}T`:'Smaller front';$('frontLarger').textContent=a.fi<p.front.length-1?`Larger front · ${p.front[a.fi+1]}T`:'Larger front';$('rearSmaller').textContent=a.ri>0?`Smaller rear · ${p.rear[a.ri-1]}T`:'Smaller rear';$('rearLarger').textContent=a.ri<p.rear.length-1?`Larger rear · ${p.rear[a.ri+1]}T`:'Larger rear';
 // The template contains only fixed markup and previously validated numeric tooth counts.
 $('diagram').innerHTML=diagramSVG(p,a.fi,a.ri,'main');for(const text of $('diagram').querySelectorAll('text'))if(['Chain','Crank','Rear derailleur','Jockey wheels'].includes(text.textContent))text.remove();renderRows($('gearList'),p,a,true);announce();
 }catch(error){['dev','speed','cadenceResult','power','rangePct'].forEach(id=>$(id).textContent='Unavailable');$('advisory').textContent='Unable to calculate with these settings.';console.error(error);}
}
function keepGearInView(){if(!$('allGears').open)return;const row=$(`gear-${state.active.fi}-${state.active.ri}`),box=$('gearList'),top=row.offsetTop-box.offsetTop;const r=row.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.top<b.top)box.scrollTop-=b.top-r.top;else if(r.bottom>b.bottom)box.scrollTop+=r.bottom-b.bottom;}
function explainShift(prev,next){
 const change=next.ratio/prev.ratio-1;
 if(prev.f===next.f&&prev.r===next.r)return 'This gear is already selected, so the results stay the same.';
 if(Math.abs(change)<=.01)return 'These combinations have nearly the same ratio, so distance per pedal turn changes very little.';
 const lower=change<0,both=prev.f!==next.f&&prev.r!==next.r;
 const part=prev.r!==next.r?'rear sprocket':'front chainring',larger=prev.r!==next.r?next.r>prev.r:next.f>prev.f;
 return `${both?'This combination':`A ${larger?'larger':'smaller'} ${part}`} moves you ${lower?'less far':'farther'} per pedal turn, so ${state.ride.inputMode==='speed'?`you pedal ${lower?'faster':'slower'} to hold ${roadSpeed(next.v)}`:`you travel ${lower?'slower':'faster'} at the same cadence`}.`;
}
function shift(fi,ri){const p=current();if(fi<0||fi>=p.front.length||ri<0||ri>=p.rear.length)return;const previous=calculate(p,state.active.fi,state.active.ri,state.ride);state.active.fi=fi;state.active.ri=ri;teaching=explainShift(previous,calculate(p,fi,ri,state.ride));renderMain();renderCompare();keepGearInView();}
function installActive(setup,resetBaseline=true){state.active=copy(setup);if(resetBaseline)state.baseline=copy(setup);if(state.comparison)state.comparison.A=state.active;fillPresetPicker($('preset'),state.active);createGearControls();renderMain();renderCompare();keepGearInView();}
function renderRange(id,label,s,max){const container=$(id);container.replaceChildren();container.append(el('p',`${label}: ${distance(s.minDev)} to ${distance(s.maxDev)} per turn`,'range-caption'));const track=el('div',undefined,'range-track'),segment=el('div',undefined,'range-segment');track.setAttribute('aria-hidden','true');segment.style.left=s.minDev/max*100+'%';segment.style.width=(s.maxDev-s.minDev)/max*100+'%';track.append(segment);container.append(track);}
function renderCombined(A,B){
 const ga=numberedGears(A.data),gb=numberedGears(B.data),body=$('combinedBody');body.replaceChildren();
 for(let i=0;i<Math.max(ga.length,gb.length);i++){
  const tr=el('tr');
  for(const [list,setup] of [[ga,A],[gb,B]]){
   const g=list[i];if(!g){for(let j=0;j<3;j++){const td=el('td','—');td.setAttribute('aria-label','No combination');tr.append(td);}continue;}
   const chosen=g.fi===setup.fi&&g.ri===setup.ri;
   const name=el('td',`Gear ${g.n} · ${g.f} × ${g.r}`),ratio=el('td',g.ratio.toFixed(2)),dist=el('td',distance(g.dev));
   if(chosen){name.append(el('small','Selected'));for(const cell of [name,ratio,dist])cell.className='chosen';}
   const note=crossChain(setup.data,g.fi,g.ri)?'Chain angle':nearOverlap(list,i)?'Near overlap':'';
   if(note)name.append(el('small',note));tr.append(name,ratio,dist);
  }body.append(tr);
 }
}
function renderCompare(){if(!state.comparison)return;state.comparison.A=state.active;
 const {A,B}=state.comparison,a=A.data,b=B.data,sa=summarize(a),sb=summarize(b);
 fillPresetPicker($('setupA'),A);fillPresetPicker($('setupB'),B);$('setupADetail').textContent=describe(a);$('setupBDetail').textContent=describe(b);
 const rows=[['Lowest distance per pedal turn',distance(sa.minDev),distance(sb.minDev)],['Highest distance per pedal turn',distance(sa.maxDev),distance(sb.maxDev)],['Gear range',Math.round(sa.range)+'%',Math.round(sb.range)+'%'],['Lowest gear ratio',sa.min.toFixed(2),sb.min.toFixed(2)]];
 $('compareBody').replaceChildren();rows.forEach(values=>{const tr=el('tr'),th=el('th',values[0]);th.scope='row';tr.append(th,el('td',values[1]),el('td',values[2]));$('compareBody').append(tr);});
 const near=Math.abs(sa.minDev-sb.minDev)<.001,lower=sa.minDev<sb.minDev?'Current Setup':'Comparison Setup',percent=Math.abs(sa.minDev-sb.minDev)/Math.max(sa.minDev,sb.minDev)*100;
 $('compareExplanation').textContent=(near?'Both setups have the same lowest distance per pedal turn.':`${lower} has the lower effective bottom gear: ${percent<10?percent.toFixed(1):percent.toFixed(0)}% less distance per pedal turn than the other setup.`)+' Wheel size is included in distance per pedal turn; raw ratios alone do not capture that difference.';
 renderCombined(A,B);const max=Math.max(sa.maxDev,sb.maxDev)*1.05;renderRange('rangeA','Current Setup',sa,max);renderRange('rangeB','Comparison Setup',sb,max);$('rangeScale').replaceChildren(el('span','0'),el('span',distance(max)+' per turn'));
 for(const side of ['A','B']){
  const setup=state.comparison[side],select=$('compareGear'+side);select.replaceChildren();
  for(const gear of numberedGears(setup.data)){const option=el('option',`Gear ${gear.n} · ${gear.f}×${gear.r}`);option.value=gear.fi+':'+gear.ri;select.append(option);}
  select.value=setup.fi+':'+setup.ri;
 }
 const ca=calculate(a,A.fi,A.ri,state.ride),cb=calculate(b,B.fi,B.ri,state.ride);
 $('compareConditions').textContent=`${state.ride.inputMode==='speed'?'Fixed speed '+roadSpeed(ca.v):'Fixed cadence '+ca.cadence.toFixed(1)+' rpm'} · Grade ${state.ride.grade}% · Rider ${weight(state.ride.riderKg)} ${state.units==='imperial'?'lb':'kg'} · Bike ${weight(state.ride.bikeKg)} ${state.units==='imperial'?'lb':'kg'} (same for both).`;
 const scenario=[['Gear ratio',ca.ratio.toFixed(2),cb.ratio.toFixed(2)],['Distance per pedal turn',distance(ca.dev),distance(cb.dev)],['Speed',roadSpeed(ca.v),roadSpeed(cb.v)],[state.ride.grade<0?'Cadence to pedal at this speed':'Pedal cadence',Math.round(ca.cadence)+' RPM',Math.round(cb.cadence)+' RPM'],['Estimated power needed',Math.round(ca.pedal)+' W',Math.round(cb.pedal)+' W']];
 $('scenarioBody').replaceChildren();for(const row of scenario){const tr=el('tr'),th=el('th',row[0]);th.scope='row';tr.append(th,el('td',row[1]),el('td',row[2]));$('scenarioBody').append(tr);}
 for(const [side,c] of [['A',ca],['B',cb]]){const note=cadenceAdvice(c),coast=state.ride.grade<0?' Coasting does not require this cadence.':'';$('compareCadence'+side).textContent=(note.text?`${side==='A'?'Current Setup':'Comparison Setup'}: ${note.text}`:'')+coast;$('compareCadence'+side).className=note.level==='strong'?'cadence-guidance strong':'notice';}
 $('compareLive').textContent=`Comparison updated. Current Setup lowest ${distance(sa.minDev)}, range ${Math.round(sa.range)} percent. Comparison Setup lowest ${distance(sb.minDev)}, range ${Math.round(sb.range)} percent. Selected cadence for Current Setup ${ca.cadence.toFixed(1)}, Comparison Setup ${cb.cadence.toFixed(1)} revolutions per minute. ${$('compareExplanation').textContent}`;
}
function syncRideInputs(){
 for(const key of ['grade','crr','eff'])writeValue(key,state.ride[key]);
 syncDriveInputs(true);syncExpertField('cda');syncExpertField('rho');syncElevation();
 for(const id of ['rider','bike']){const low=id==='rider'?80:10,high=id==='rider'?350:80;writeValue(id,weight(state.ride[id+'Kg']));$(id).min=state.units==='imperial'?low:(low*LB_KG).toFixed(1);$(id).max=state.units==='imperial'?high:(high*LB_KG).toFixed(1);$(id).step=state.units==='imperial'?'1':'.1';$(id+'Label').textContent=`${id==='rider'?'Rider':'Bike'} Weight (${state.units==='imperial'?'lb':'kg'})`;}
 $('units').value=state.units;syncPhysicsPickers();
}
function syncPhysicsPickers(){for(const [select,key] of [['aero','cda'],['rolling','crr'],['condition','eff']]){const match=[...$(select).options].find(o=>o.value!=='expert'&&Number(o.value)===state.ride[key]);$(select).value=match?match.value:'expert';}}
const fieldRules={cadence:[30,130,false],desiredSpeed:[0,MAX_SPEED,false],grade:[-10,20,false],cda:[.15,.8,false],crr:[.0015,.02,false],eff:[.85,1,false],rho:[.9,1.35,false]};
function updateRide(id){
 if(id==='cadence'&&state.ride.inputMode==='speed'||id==='desiredSpeed'&&state.ride.inputMode!=='speed')return;
 if($(id).value===displayedValues[id]&&$(id).getAttribute('aria-invalid')!=='true')return;
 try{let n;
 if(id==='rider'||id==='bike'){const imperial=state.units==='imperial',min=Number($(id).min),max=Number($(id).max);n=strictNumber($(id).value,min,max);state.ride[id+'Kg']=imperial?n*LB_KG:n;}
 else if(id==='rho'||id==='cda'){
  const factor=physicsFactor(id),[low,high]=fieldRules[id];
  n=strictNumber($(id).value,low*factor,high*factor)/factor;
  if(n<low-1e-12||n>high+1e-12)throw new Error('Value is outside the supported physical range.');
  state.ride[id]=Math.min(high,Math.max(low,n));
  if(id==='rho'){state.elevation='custom';syncElevation();}
 }else if(id==='desiredSpeed'){const factor=state.units==='imperial'?1/.44704:3.6;n=strictNumber($(id).value,0,MAX_SPEED*factor)/factor;state.ride.speedMps=n;}
 else{n=strictNumber($(id).value,...fieldRules[id]);state.ride[id]=n;}
 displayedValues[id]=$(id).value;setError(id,'');if(id==='cadence')transferredCadence=false;if(id==='desiredSpeed')transferredSpeed=false;refreshInputNotice();syncPhysicsPickers();
 teaching=id==='desiredSpeed'?'Cadence and Power changed to reflect the new speed.':id==='cadence'?'Changing your pedaling rate changes speed and power while the gear stays the same.':id==='grade'?'Changing the slope changes required power while gearing, speed, and cadence stay the same.':(id==='rider'||id==='bike')?'Changing weight can change required power while gearing, speed, and cadence stay the same.':'Changing this model setting can change power while gearing, speed, and cadence stay the same.';renderMain();renderCompare();
 }catch(error){setError(id,error.message);refreshInputNotice();}
}
function openEditor(target,returnFocus){if(target==='A')target='active';editorTarget=target;editorReturn=returnFocus;const setup=target==='active'?state.active:state.comparison[target],p=setup.data;$('customTitle').textContent=target==='active'?'Edit Current Setup':'Edit Comparison Setup';$('frontCount').value=p.front.length;$('customFront').value=p.front.join(',');$('customRear').value=p.rear.join(',');$('customWidth').value=p.tire[0];$('customBSD').value=p.tire[1];$('measured').value=p.measuredM?Math.round(p.measuredM*1000):'';const match=[...$('commonTire').options].find(o=>o.value===p.tire.join(','));$('commonTire').value=match?match.value:'custom';tireInputMode();for(const id of ['customFront','customRear','customWidth','customBSD','measured'])setError(id,'');$('customError').textContent='';$('editorScope').textContent=target==='active'?'Changes update Current Setup in both screens; cancelling keeps the original.':'Changes apply only to Comparison Setup; cancelling keeps the original.';$('customEditor').showModal();$('frontCount').focus();}
function closeEditor(){$('customEditor').close();if(editorReturn)editorReturn.focus();}
function tireInputMode(){const custom=$('commonTire').value==='custom';$('customWidth').disabled=$('customBSD').disabled=!custom;}
function renderZoom(){zoom.scale=Math.max(1,Math.min(3,zoom.scale));const w=600/zoom.scale,h=300/zoom.scale;zoom.x=Math.max(w/2,Math.min(600-w/2,zoom.x));zoom.y=Math.max(h/2,Math.min(300-h/2,zoom.y));const svg=$('zoomFrame').querySelector('svg');svg.setAttribute('viewBox',`${zoom.x-w/2} ${zoom.y-h/2} ${w} ${h}`);$('zoomState').textContent=`Magnification ${zoom.scale.toFixed(1)}×`;$('zoomOut').disabled=zoom.scale===1;$('zoomIn').disabled=zoom.scale===3;for(const id of ['panLeft','panRight','panUp','panDown'])$(id).disabled=zoom.scale===1;}
// Wire controls once. Re-rendering results never replaces the focused input or gear button.
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
$('units').addEventListener('change',()=>{if(pendingErrors().length){$('units').value=state.units;$('status').textContent='Correct the marked input before switching units, so your typed value keeps its meaning.';return;}state.units=$('units').value;syncRideInputs();renderMain();renderCompare();});
$('reset').addEventListener('click',resetActive);
$('toggleDrive').addEventListener('click',switchDrive);
$('elevation').addEventListener('change',()=>{
 const key=$('elevation').value;state.elevation=key;
 if(key==='custom'){$('expertDetails').open=true;$('rho').focus();return;}
 state.ride.rho=elevationPresets[key].rho;syncExpertField('rho');setError('rho','');refreshInputNotice();
 teaching='Changing elevation changes air resistance while gearing, speed, and cadence stay the same.';renderMain();renderCompare();
});
$('editRideConditions').addEventListener('click',()=>{setMode('understanding');$(state.ride.inputMode==='speed'?'desiredSpeed':'cadence').focus();});
for(const side of ['A','B'])$('compareGear'+side).addEventListener('change',()=>{const [fi,ri]=$('compareGear'+side).value.split(':').map(Number);state.comparison[side].fi=fi;state.comparison[side].ri=ri;if(side==='A'){teaching='Your selected current gear is shared across both screens.';renderMain();}renderCompare();});
$('preset').addEventListener('change',()=>{const key=$('preset').value;if(key==='edit-custom'){fillPresetPicker($('preset'),state.active);openEditor('active',$('preset'));}else if(presets[key]){teaching='Select a gear to explore this setup at your chosen ride conditions.';installActive(makePreset(key));}});
for(const id of [...Object.keys(fieldRules),'rider','bike'])$(id).addEventListener('input',()=>updateRide(id));
for(const [select,key] of [['aero','cda'],['rolling','crr'],['condition','eff']])$(select).addEventListener('change',()=>{if($(select).value==='expert'){$('expertDetails').open=true;$(key).focus();return;}state.ride[key]=Number($(select).value);if(key==='cda')syncExpertField(key);else writeValue(key,state.ride[key]);setError(key,'');refreshInputNotice();teaching='This model setting changes power while gearing and speed stay the same.';renderMain();renderCompare();});
$('frontSmaller').addEventListener('click',()=>shift(state.active.fi-1,state.active.ri));$('frontLarger').addEventListener('click',()=>shift(state.active.fi+1,state.active.ri));$('rearSmaller').addEventListener('click',()=>shift(state.active.fi,state.active.ri-1));$('rearLarger').addEventListener('click',()=>shift(state.active.fi,state.active.ri+1));
$('editCustom').addEventListener('click',()=>openEditor('active',$('editCustom')));$('customForm').addEventListener('submit',applyCustom);$('cancelCustom').addEventListener('click',closeEditor);$('closeCustom').addEventListener('click',closeEditor);$('customEditor').addEventListener('cancel',event=>{event.preventDefault();closeEditor();});
$('commonTire').addEventListener('change',()=>{if($('commonTire').value!=='custom'){const [w,b]=$('commonTire').value.split(',');$('customWidth').value=w;$('customBSD').value=b;setError('customWidth','');setError('customBSD','');}tireInputMode();});
for(const side of ['A','B']){
 $('setup'+side).addEventListener('change',()=>{const key=$('setup'+side).value;if(key==='edit-custom'){fillPresetPicker($('setup'+side),state.comparison[side]);openEditor(side,$('setup'+side));}else if(presets[key]){if(side==='A'){teaching='Current Setup changed, so the gearing results update in both screens.';installActive(makePreset(key));}else{state.comparison.B=makePreset(key);renderCompare();}}});
 $('edit'+side).addEventListener('click',()=>openEditor(side,$('edit'+side)));
}
$('zoomDiagram').addEventListener('click',()=>{zoomReturn=$('zoomDiagram');zoom={scale:1,x:300,y:150};$('zoomFrame').innerHTML=diagramSVG(current(),state.active.fi,state.active.ri,'zoom');$('zoomModal').showModal();renderZoom();$('closeZoom').focus();});
function closeZoom(){$('zoomModal').close();zoomReturn?.focus();}
$('closeZoom').addEventListener('click',closeZoom);$('zoomModal').addEventListener('cancel',e=>{e.preventDefault();closeZoom();});
for(const [id,fn] of [['zoomIn',()=>zoom.scale+=.5],['zoomOut',()=>zoom.scale-=.5],['panLeft',()=>zoom.x-=40],['panRight',()=>zoom.x+=40],['panUp',()=>zoom.y-=25],['panDown',()=>zoom.y+=25],['zoomFit',()=>zoom={scale:1,x:300,y:150}]])$(id).addEventListener('click',()=>{fn();renderZoom();});
// v0.7 behavior additions. All numerical helpers are pure and operate on arguments.
function presetLabel(p,compact=false){const cat=p.category||p.name.split(' ')[0]||'Custom';return `${cat} · ${p.front.length}×${p.rear.length}${compact?'':` · Front ${[...p.front].reverse().join('/')} · Rear ${p.rear[0]}–${p.rear.at(-1)}`}`;}
function numberedGears(p){return p.front.flatMap((f,fi)=>p.rear.map((r,ri)=>({f,r,fi,ri,ratio:f/r,dev:circumference(p)*f/r}))).sort((a,b)=>a.ratio-b.ratio||a.f-b.f||a.r-b.r).map((g,i)=>({...g,n:i+1}));}
function crossChain(p,fi,ri){return p.front.length===2&&((fi===1&&ri>=p.rear.length-2)||(fi===0&&ri<=1));}
function closestGear(p,target){const rows=numberedGears(p),best=Math.min(...rows.map(g=>Math.abs(g.dev-target)));return rows.filter(g=>Math.abs(g.dev-target)<=best+1e-6).sort((a,b)=>Number(crossChain(p,a.fi,a.ri))-Number(crossChain(p,b.fi,b.ri))||a.n-b.n)[0];}
function startingGear(p,speed){const v=speed>0?speed:15*.44704,rows=numberedGears(p),best=Math.min(...rows.map(g=>Math.abs(60*v/g.dev-85)));return rows.filter(g=>Math.abs(60*v/g.dev-85)<=best+1e-6).sort((a,b)=>Number(crossChain(p,a.fi,a.ri))-Number(crossChain(p,b.fi,b.ri))||a.n-b.n)[0];}
function makePreset(key){const p=copy(presets[key]);p.sourceId=key;const g=startingGear(p,15*.44704);return {data:p,fi:g.fi,ri:g.ri};}
function startSpeedInput(){state.ride.inputMode='speed';state.ride.speedMps=15*.44704;const g=startingGear(current(),state.ride.speedMps);state.active.fi=g.fi;state.active.ri=g.ri;}
function describe(p){return `Front: ${[...p.front].reverse().join('/')} teeth · Rear: ${p.rear[0]}–${p.rear.at(-1)} teeth · ${p.rear.length} rear sprockets. ${tireLabel(p)}; ${p.measuredM?'measured':'estimated'} circumference ${(circumference(p)*1000).toFixed(0)} mm. ${p.sourceId?'Representative sequence; confirm your components.':'Custom sequence; component fit is not assessed.'}`;}
function cadenceAdvice(c,setup,mode){
 if(c.v===0||c.wheel<=0)return {level:'none',text:''};
 const input=mode||state.ride.inputMode,st=setup||state.active,s=summarize(st.data),low=c.cadence<50,high=c.cadence>100;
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
 let band='';const pct=enabled?c.pedal/target*100:0;
 if(enabled)band=pct<75?'Well below selected climbing target':pct<90?'Below selected climbing target':pct<=110?'Near selected climbing target':pct<=130?'Above selected climbing target':'Well above selected climbing target';
 if(enabled&&ride.grade===0&&pct>130)return {band:'',id:'FLAG-002',flag:ride.inputMode==='speed'?'Your selected speed requires substantially more estimated power than the selected climbing target. Reducing speed would lower the estimate.':'The speed produced by this gear at your entered cadence requires substantially more estimated power than the selected climbing target. A lower gear or lower cadence would reduce speed and the estimate.'};
 if(ride.grade>3&&c.pedal<40)return {band,id:'FLAG-003',flag:ride.inputMode==='speed'?'Your selected speed gives a low estimated climbing power. Check that the speed matches the climb you want to explore.':'This gear at your entered cadence gives a low estimated climbing speed and power. Check that the cadence matches the climb you want to explore.'};
 if(ride.inputMode==='cadence'&&ride.grade===0&&c.v<8*.44704)return {band,id:'FLAG-001',flag:'At your entered cadence, this gear produces a low road speed. Select a higher gear or increase cadence if you want to go faster.'};
 return {band,flag:'',id:''};
}
function solveClimb(ride,target,cadence,candidates){
 if(ride.grade<0||ride.grade>20||target<50||target>500||cadence<60||cadence>90)throw new Error('Choose a grade from 0% to 20% and valid climbing targets.');
 const theta=Math.atan(ride.grade/100),m=ride.riderKg+ride.bikeKg;
 const power=v=>(.5*ride.rho*ride.cda*v**3+ride.crr*m*G*Math.cos(theta)*v+m*G*Math.sin(theta)*v)/ride.eff;
 let lo=0,hi=5;while(power(hi)<target&&hi<30)hi=Math.min(30,hi*2);
 if(power(hi)<target)throw new Error('Unable to calculate with these settings.');
 for(let i=0;i<100&&hi-lo>.000001;i++){const mid=(lo+hi)/2;if(power(mid)<target)lo=mid;else hi=mid;}
 const speed=(lo+hi)/2,dev=speed*60/cadence;
 return {speed,dev,matches:candidates.map(p=>{const s=summarize(p);return {name:presetLabel(p,true),p,min:s.min,minDev:s.minDev,cadence:60*speed/s.minDev,satisfied:s.minDev<=dev};})};
}
function diagramSVG(p,fi,ri,prefix){
 const f=p.front[fi],r=p.rear[ri],fr=25+f*.5,rr=13+r*.42,upperX=417+ri/(p.rear.length-1)*24;
 const min=p.front[0]+p.rear[0],max=p.front.at(-1)+p.rear.at(-1),u=max===min?.5:(f+r-min)/(max-min),cage=u<1/3?'retracted':u<2/3?'neutral':'extended';
 const lowerX=upperX-(cage==='retracted'?48:cage==='neutral'?25:5),lowerY=cage==='retracted'?225:cage==='neutral'?242:256;
 return `<svg viewBox="0 0 600 300" role="img" aria-labelledby="${prefix}-title ${prefix}-desc" xmlns="http://www.w3.org/2000/svg"><title id="${prefix}-title">Drivetrain with ${f} tooth front and ${r} tooth rear selected</title><desc id="${prefix}-desc">Animated teaching schematic, not to scale. Rear pulley aligns with selected sprocket; cage is ${cage}. Numbers show actual calculated values.</desc><g fill="none" stroke="#bbc7d2" stroke-width="3"><circle cx="433" cy="142" r="105"/><g class="wheel-spin"><path d="M433 37V247M328 142H538M359 68L507 216M359 216L507 68"/></g></g><g fill="none" stroke="#1f4e79" stroke-width="4"><circle cx="135" cy="142" r="${fr}"/><circle cx="433" cy="142" r="${rr}"/><path class="chain-flow" d="M135 ${142-fr}L433 ${142-rr}A${rr} ${rr} 0 0 1 433 ${142+rr}L${upperX} 195L${lowerX} ${lowerY}L135 ${142+fr}A${fr} ${fr} 0 0 1 135 ${142-fr}" stroke="#586777" stroke-dasharray="5 5"/><g class="crank-spin"><path d="M135 142L105 190H86" stroke-width="7"/></g><g class="derailleur"><path d="M433 163L${upperX} 195L${lowerX} ${lowerY}"/><circle cx="${upperX}" cy="195" r="10" fill="white"/><circle cx="${lowerX}" cy="${lowerY}" r="10" fill="white"/></g>${p.front.length===2?`<path d="M${110+fi*12} ${130-fr}v26" stroke="#76869a" stroke-width="6"/>`:''}</g><g text-anchor="middle"><text x="118" y="30">Front · ${f}T</text><text x="433" y="24">Rear · ${r}T</text><text x="135" y="147">${f}T</text><text x="433" y="147">${r}T</text><text x="283" y="279">Chain · crank · rear wheel</text></g></svg>`;
}
function seedComparison(){if(!state.comparison){state.comparison={B:makePreset('mtb_51')};matchComparison();}state.comparison.A=state.active;}
function matchComparison(){const B=state.comparison.B,g=closestGear(B.data,activeCalculation().dev);B.fi=g.fi;B.ri=g.ri;B.origin='match';}
function setMode(mode){if(!['understanding','compare','climb'].includes(mode))return;state.mode=mode;for(const m of ['understanding','compare','climb'])$(m).hidden=mode!==m;document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));$('status').textContent='';if(mode==='compare'){seedComparison();renderCompare();}if(mode==='climb')renderClimb();}
function resetActive(){
 state.ride=defaultRide();state.elevation='sea';transferredCadence=false;transferredSpeed=false;state.active=makePreset('road_current_5034');state.baseline=copy(state.active);climbTarget=180;climbCadence=75;targetEnabled=false;$('targetContext').checked=false;
 startSpeedInput();teaching='This ratio sets the distance per pedal turn; your selected speed determines how fast you pedal.';
 for(const input of document.querySelectorAll('input[aria-invalid="true"]')){input.setAttribute('aria-invalid','false');const e=$(input.id+'Error');if(e)e.textContent='';}
 for(const detail of document.querySelectorAll('details'))detail.open=false;
 $('climbError').textContent='';refreshInputNotice();syncRideInputs();installActive(state.active,false);renderClimb();$('status').textContent='Defaults restored. Units and Comparison Setup preserved.';
}
function applyCustom(event){
 event.preventDefault();const errors=[],values={},previous=editorTarget==='active'?state.active:state.comparison.B,old=calculate(previous.data,previous.fi,previous.ri,state.ride);
 const validate=(id,fn)=>{try{values[id]=fn();setError(id,'');}catch(e){setError(id,e.message);errors.push(id);}};
 const count=Number($('frontCount').value);
 validate('customFront',()=>{if(count!==1&&count!==2)throw Error('Choose one or two chainrings.');return parseTeeth($('customFront').value,count,count,20,60);});
 validate('customRear',()=>parseTeeth($('customRear').value,5,13,9,60));validate('customWidth',()=>strictNumber($('customWidth').value,10,150));validate('customBSD',()=>strictNumber($('customBSD').value,100,800));validate('measured',()=>$('measured').value===''?null:strictNumber($('measured').value,500,4000)/1000);
 if(errors.length){$('customError').textContent='Correct the marked fields. No setup changes have been applied.';$(errors[0]).focus();return;}
 const wheelChanged=values.customWidth!==previous.data.tire[0]||values.customBSD!==previous.data.tire[1];
 if(wheelChanged&&values.measured===previous.data.measuredM&&values.measured&&!$('confirmMeasured').checked){setError('measured','Confirm the measurement still applies to the changed wheel, or clear it.');$('measured').focus();return;}
 const data={category:'Custom',name:'Custom',group:'Custom',sourceId:null,front:values.customFront,rear:values.customRear,tire:[values.customWidth,values.customBSD],measuredM:values.measured};data.name=presetLabel(data);
 const f=data.front.indexOf(old.f),r=data.rear.indexOf(old.r),g=f>=0&&r>=0?{fi:f,ri:r}:closestGear(data,editorTarget==='active'?old.dev:activeCalculation().dev);
 const setup={data,fi:g.fi,ri:g.ri,origin:f>=0&&r>=0?previous.origin:editorTarget==='active'?'edit':'match'};
 if(editorTarget==='active'){teaching='Your updated components determine the distance traveled per pedal turn.';installActive(setup);}else{state.comparison.B=setup;renderCompare();}closeEditor();renderClimb();$('status').textContent='Components updated; selected tooth pair preserved where available.';
}

// Runtime additions, installed after the original controls are wired.
let climbTarget=180,climbCadence=75,targetEnabled=false,chooserTarget='active',chooserReturn=null,chooserPath='explore',wheelConfirmed=false;
const baseRenderMain=renderMain,baseRenderCompare=renderCompare,baseSyncDrive=syncDriveInputs,baseSyncRide=syncRideInputs,baseOpenEditor=openEditor;
renderMain=function(){const previousDiagram=$('diagram').querySelector('svg');baseRenderMain();transitionDiagram(previousDiagram,$('diagram').querySelector('svg'));$('frontGears').hidden=$('frontLabel').hidden=current().front.length===1;const c=activeCalculation();$('cadenceResult').textContent=Math.round(c.cadence)+' RPM';$('powerFlag').textContent='';const guidance=powerGuidance(c,state.ride,climbTarget,targetEnabled);$('powerFlag').textContent=guidance.flag;$('powerFlag').dataset.flag=guidance.id;$('powerBand').textContent=guidance.band;
 $('pedalingState').textContent=c.v===0?'Stopped':c.wheel<=0?'Coasting or braking':'Pedaling at the selected speed';
 if(c.v===0&&teaching!=='Cadence and Power changed to reflect the new speed.')$('explainText').textContent='The bike is stopped, so road speed, cadence, and estimated power are zero.';
 else if(c.wheel<=0&&teaching!=='Cadence and Power changed to reflect the new speed.')$('explainText').textContent='Gravity can sustain or increase this speed, so coasting or braking may be needed.';
 $('gradeSlider').value=String(state.ride.grade);applyAnimation(c);renderClimb();};
renderCompare=function(){baseRenderCompare();if(!state.comparison)return;const {A,B}=state.comparison,ca=activeCalculation(),cb=calculate(B.data,B.fi,B.ri,state.ride),g=closestGear(B.data,ca.dev),s=summarize(B.data),actual=numberedGears(B.data).find(x=>x.fi===B.fi&&x.ri===B.ri);
 const closest=Math.abs(actual.dev-ca.dev)<=Math.abs(g.dev-ca.dev)+1e-6;
 if(!closest)B.origin=B.origin==='match'?'preserved':B.origin;
 $('matchBadge').hidden=B.origin!=='match'||!closest;$('matchOutside').textContent=B.origin==='match'&&(ca.dev<s.minDev||ca.dev>s.maxDev)?'Nearest available endpoint; this setup cannot match your current distance per turn exactly.':'';
 for(const [side,c,setup] of [['A',ca,A],['B',cb,B]]){const a=cadenceAdvice(c,setup);$('compareCadence'+side).textContent=a.text;$('compareCadence'+side).className='cadence-guidance '+a.level;$('compareCadence'+side).hidden=!a.text;const p=powerGuidance(c,state.ride,climbTarget,targetEnabled);$('powerContext'+side).textContent=[p.band,p.flag,c.v>0&&c.wheel<=0?'Coasting or braking; no pedal power needed.':''].filter(Boolean).join(' ');}
 const rangeDiff=summarize(B.data).range-summarize(A.data).range;$('rangeDifference').textContent=`Comparison Setup gear range difference: ${rangeDiff>=0?'+':''}${rangeDiff.toFixed(1)} percentage points.`;
 $('compareLive').textContent=`Selected Current Setup cadence ${Math.round(ca.cadence)}; Comparison Setup cadence ${Math.round(cb.cadence)} revolutions per minute. ${$('matchBadge').hidden?'':$('matchBadge').textContent}`;
};
syncDriveInputs=function(writeMaster=false){baseSyncDrive(writeMaster);const speed=state.ride.inputMode==='speed',value=speed?(state.units==='imperial'?activeCalculation().v/.44704:activeCalculation().v*3.6):activeCalculation().cadence;
 const slider=$('rideSlider');slider.min=speed?'0':'30';slider.max=speed?String(state.units==='imperial'?60:MAX_SPEED*3.6):'130';slider.step=speed?'any':'1';slider.value=String(Math.min(Number(slider.max),Math.max(Number(slider.min),value)));slider.setAttribute('aria-label',speed?`Desired speed in ${state.units==='imperial'?'miles':'kilometres'} per hour`:'Cadence in revolutions per minute');
 $('sliderNote').textContent=value<Number(slider.min)||value>Number(slider.max)?'Inherited value is outside this slider’s range. Edit the number or switch input mode; the calculation is preserved.':'';
 $('desiredSpeed').step='.1';$('cadence').step='1';
};
syncRideInputs=function(){baseSyncRide();for(const id of ['rider','bike']){const min=id==='rider'?80:10,max=id==='rider'?350:80;$(id).min=String(state.units==='imperial'?min:min*LB_KG);$(id).max=String(state.units==='imperial'?max:max*LB_KG);}renderClimb();};
openEditor=function(target,focus){baseOpenEditor(target,focus);$('confirmMeasured').checked=false;};
function loadPresetFor(target,key){
 const setup=makePreset(key);
 if(target==='active'){const g=state.ride.inputMode==='speed'?startingGear(setup.data,state.ride.speedMps):closestGear(setup.data,activeCalculation().dev);setup.fi=g.fi;setup.ri=g.ri;teaching='Your selected setup determines distance per pedal turn; the active ride input determines cadence or speed.';installActive(setup);}
 else{seedComparison();state.comparison.B=setup;matchComparison();renderCompare();}
 renderClimb();
}
function applyAnimation(c){const svg=$('diagram').querySelector('svg');if(!svg)return;const moving=c.v>0&&c.wheel>0;svg.style.setProperty('--crank-seconds',`${60/Math.max(.01,c.cadence)}s`);svg.style.setProperty('--wheel-seconds',`${Math.max(.15,60/Math.max(.01,c.wheelRpm))}s`);svg.style.setProperty('--chain-seconds',`${Math.max(.05,3/Math.max(.01,c.cadence*c.f/60))}s`);svg.classList.toggle('pedaling',moving);svg.classList.toggle('rolling',c.v>0);$('motionNote').textContent=matchMedia('(prefers-reduced-motion: reduce)').matches?'Reduced motion: static drivetrain with live numbers.':c.v===0?'Stopped.':c.wheel<=0?'Coasting illustration; crank and chain are stationary.':'Motion shows pedaling; wheel rotation is visually capped at high speed.';}
function renderClimb(){if(!$('climb'))return;const active=document.activeElement?.id;for(const [id,val] of [['climbGrade',state.ride.grade],['climbPower',climbTarget],['climbCadence',climbCadence]])if(id!==active&&$(id).getAttribute('aria-invalid')!=='true')$(id).value=String(val);
 $('climbConditions').textContent=`Rider ${weight(state.ride.riderKg)} ${state.units==='imperial'?'lb':'kg'} · Bike ${weight(state.ride.bikeKg)} ${state.units==='imperial'?'lb':'kg'} · Same physics assumptions as Understanding Gears.`;
 $('contextTargetLabel').textContent=`Compare with selected climbing target (${climbTarget} W)`;
 if(state.ride.grade<0){$('climbResult').hidden=true;$('climbError').textContent='Choose a grade from 0% to 20% for the climbing calculation.';return;}
 if(![...document.querySelectorAll('#climb input')].some(i=>i.getAttribute('aria-invalid')==='true'))$('climbError').textContent='';
 try{const candidates=[current(),...Object.entries(presets).filter(([k])=>k!==current().sourceId).map(([,p])=>p)],r=solveClimb(state.ride,climbTarget,climbCadence,candidates);
 $('climbResult').hidden=false;$('climbSpeed').textContent=roadSpeed(r.speed);$('climbDevelopment').textContent=distance(r.dev);$('climbRatio').textContent=(r.dev/circumference(current())).toFixed(2);$('climbBody').replaceChildren();
 r.matches.forEach((m,i)=>{const tr=el('tr'),th=el('th',`${i===0?'Current Setup · ':''}${m.name}`);th.scope='row';th.append(el('small',`${tireLabel(m.p)} · Front ${[...m.p.front].reverse().join('/')} · Rear ${m.p.rear[0]}–${m.p.rear.at(-1)}`));tr.append(th,el('td',m.min.toFixed(2)),el('td',distance(m.minDev)),el('td',Math.round(m.cadence)+' RPM'),el('td',m.satisfied?'Meets target':'Lower cadence needed'));$('climbBody').append(tr);});
 $('climbLive').textContent=`Climbing speed ${roadSpeed(r.speed)}. Required distance per pedal turn ${distance(r.dev)}.`;
 }catch(e){$('climbResult').hidden=true;$('climbError').textContent=e.message;}
}
function updateClimb(id){try{const n=strictNumber($(id).value,...(id==='climbGrade'?[0,20]:id==='climbPower'?[50,500]:[60,90]));if(id==='climbGrade'){state.ride.grade=n;writeValue('grade',n);setError('grade','');}if(id==='climbPower')climbTarget=n;if(id==='climbCadence')climbCadence=n;$(id).setAttribute('aria-invalid','false');$('climbError').textContent='';renderMain();renderCompare();renderClimb();}catch(e){$(id).setAttribute('aria-invalid','true');$('climbError').textContent=e.message+' Results retain the last valid settings.';}}
function openChooser(target,returnFocus,selected){chooserTarget=target==='A'?'active':target;chooserReturn=returnFocus;chooserPath='explore';$('chooserTitle').textContent=chooserTarget==='active'?'Choose Current Setup':'Choose Comparison Setup';$('knownFields').hidden=true;$('exploreFields').hidden=false;$('knowGearing').setAttribute('aria-pressed','false');$('exploreGearing').setAttribute('aria-pressed','true');for(const id of ['filterFront','filterCount','filterRange'])$(id).value='';$('filterCategory').value='';renderChooser(selected);$('confirmWheel').checked=false;$('chooserError').textContent='';$('setupChooser').showModal();$('exploreGearing').focus();}
function renderChooser(selected){const select=$('chooserResults'),prior=selected||select.value;select.replaceChildren();const front=$('filterFront').value.replace(/\s/g,'').split(/[\/,]/).filter(Boolean).map(Number).sort((a,b)=>a-b),count=$('filterCount').value,range=$('filterRange').value.replace(/[–—]/g,'-').replace(/\s/g,''),category=$('filterCategory').value;
 for(const [key,p] of Object.entries(presets)){if(chooserPath==='known'&&((front.length&&front.join()!==p.front.join())||(count&&Number(count)!==p.rear.length)||(range&&range!==`${p.rear[0]}-${p.rear.at(-1)}`)))continue;if(chooserPath==='explore'&&category&&p.category!==category)continue;const o=el('option',presetLabel(p));o.value=key;select.append(o);}
 if([...select.options].some(o=>o.value===prior))select.value=prior;renderChooserDetail();}
function renderChooserDetail(){const p=presets[$('chooserResults').value];$('chooserDetails').textContent=p?describe(p)+' Full rear sequence: '+p.rear.join(', ')+'.':'No example matches these details. Use Enter components to provide your full sequence.';$('applyChooser').disabled=!p;$('confirmWheel').checked=false;}
function closeChooser(){$('setupChooser').close();chooserReturn?.focus();}
function nearOverlap(rows,i){return (i>0&&rows[i].ratio/rows[i-1].ratio-1<=.03)||(i<rows.length-1&&rows[i+1].ratio/rows[i].ratio-1<=.03);}

// Validated URL sharing. State remains local and is never uploaded by this file.
function serialSetup(s){return {...s,selectedTeeth:[s.data.front[s.fi],s.data.rear[s.ri]]};}
function serializeState(){return {v:7,units:state.units,mode:state.ride.inputMode,value:state.ride.inputMode==='speed'?state.ride.speedMps:state.ride.cadence,ride:state.ride,elevation:state.elevation,active:serialSetup(state.active),comparison:state.comparison?serialSetup(state.comparison.B):null,target:climbTarget,climbCadence,context:targetEnabled};}
function validatedSetup(s){if(!s||typeof s!=='object'||!s.data)throw Error('Invalid setup');const p=s.data;const front=parseTeeth((p.front||[]).join(','),1,2,20,60),rear=parseTeeth((p.rear||[]).join(','),5,13,9,60);if(!Array.isArray(p.tire)||p.tire.length!==2)throw Error('Invalid tire');const num=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Invalid number');return v;};const tire=[num(p.tire[0],10,150),num(p.tire[1],100,800)],measuredM=p.measuredM==null?null:num(p.measuredM,.5,4);if(!Array.isArray(s.selectedTeeth)||s.selectedTeeth.length!==2)throw Error('Invalid selected tooth pair');const fi=front.indexOf(s.selectedTeeth[0]),ri=rear.indexOf(s.selectedTeeth[1]);if(fi<0||ri<0)throw Error('Selected tooth pair not in setup');if(!Number.isInteger(fi)||!Number.isInteger(ri))throw Error('Invalid selected gear');const sourceId=typeof p.sourceId==='string'&&presets[p.sourceId]&&JSON.stringify(presets[p.sourceId].front)===JSON.stringify(front)&&JSON.stringify(presets[p.sourceId].rear)===JSON.stringify(rear)&&JSON.stringify(presets[p.sourceId].tire)===JSON.stringify(tire)?p.sourceId:null;const data={front,rear,tire,measuredM,sourceId,category:sourceId?presets[sourceId].category:'Custom',group:'Custom',name:'Custom'};data.name=presetLabel(data);return {data,fi,ri,origin:['manual','match','preserved','copy'].includes(s.origin)?s.origin:'manual'};}
function loadShared(){const raw=new URLSearchParams(location.search).get('state');if(!raw)return;try{if(new TextEncoder().encode(raw).length>8192)throw Error('Oversized');const q=JSON.parse(raw);if(q.v!==7||!['speed','cadence'].includes(q.mode)||!['imperial','metric'].includes(q.units))throw Error('Version or mode');const num=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Invalid ride');return v;};const ride=defaultRide();for(const [k,lo,hi] of [['grade',-10,20],['riderKg',80*LB_KG,350*LB_KG],['bikeKg',10*LB_KG,80*LB_KG],['cda',.15,.8],['crr',.0015,.02],['eff',.85,1],['rho',.9,1.35]])ride[k]=num(q.ride?.[k],lo,hi);ride.inputMode=q.mode;if(q.mode==='speed')ride.speedMps=num(q.value,0,MAX_SPEED);else ride.cadence=num(q.value,30,130);const active=validatedSetup(q.active),comparison=q.comparison?validatedSetup(q.comparison):null,target=num(q.target,50,500),cad=num(q.climbCadence,60,90);state.ride=ride;state.units=q.units;state.active=active;state.comparison=comparison?{A:active,B:comparison}:null;climbTarget=target;climbCadence=cad;targetEnabled=q.context===true;$('targetContext').checked=targetEnabled;state.elevation=elevationPresets[q.elevation]&&Math.abs(elevationPresets[q.elevation].rho-ride.rho)<1e-9?q.elevation:'custom';teaching='Shared setup loaded; select a gear to explore.';syncRideInputs();installActive(active);$('status').textContent='Shared setup loaded.';}catch{ $('status').textContent='Shared settings were invalid or unsupported. Defaults are shown.';}}
function showShare(){const validRange=state.ride.inputMode==='speed'?state.ride.speedMps>=0&&state.ride.speedMps<=MAX_SPEED:state.ride.cadence>=30&&state.ride.cadence<=130;if(pendingErrors().length||!validRange){$('status').textContent='Correct the active input before creating a share link.';return;}const raw=JSON.stringify(serializeState());if(new TextEncoder().encode(raw).length>8192){$('status').textContent='These settings are too large to share.';return;}const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('state',raw);$('shareValue').value=url.href;$('shareHelp').textContent=location.protocol==='file:'?'This local link works only where the same file is available. Send the downloaded HTML file for review; on a hosted copy the link can carry these settings.':'This link includes gearing and ride settings. No account or server storage is used.';$('shareDialog').showModal();$('shareValue').focus();$('shareValue').select();}

function installV07(){
 // Replace preset listeners rather than letting the prior arbitrary selection run.
 for(const [id,target] of [['preset','active'],['setupA','active'],['setupB','B']]){const old=$(id),select=old.cloneNode(true);old.replaceWith(select);select.addEventListener('change',()=>{if(select.value==='edit-custom'){fillPresetPicker(select,target==='active'?state.active:state.comparison.B);openEditor(target,select);}else if(presets[select.value]){const key=select.value;fillPresetPicker(select,target==='active'?state.active:state.comparison.B);openChooser(target,select,key);}});}
 for(const side of ['A','B']){const old=$('compareGear'+side),select=old.cloneNode(true);old.replaceWith(select);select.addEventListener('change',()=>{const [fi,ri]=select.value.split(':').map(Number);if(side==='A')shift(fi,ri);else{state.comparison.B.fi=fi;state.comparison.B.ri=ri;state.comparison.B.origin='manual';renderCompare();}});}
 $('rideSlider').addEventListener('input',()=>{const id=state.ride.inputMode==='speed'?'desiredSpeed':'cadence',sl=$('rideSlider'),v=Number(sl.value),max=Number(sl.max);$(id).value=String(id==='desiredSpeed'?(v>=max-.25?max:Math.round(v*2)/2):v);updateRide(id);});
 $('rideSlider').addEventListener('keydown',e=>{if(state.ride.inputMode!=='speed'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const sl=$('rideSlider'),max=Number(sl.max),v=Number(sl.value);$('desiredSpeed').value=String(e.key==='Home'?0:e.key==='End'?max:Math.max(0,Math.min(max,v+(['ArrowLeft','ArrowDown'].includes(e.key)?-.5:.5))));updateRide('desiredSpeed');});
 $('gradeSlider').addEventListener('input',()=>{$('grade').value=$('gradeSlider').value;updateRide('grade');});
 $('matchCurrent').addEventListener('click',()=>{matchComparison();renderCompare();});$('copyCurrent').addEventListener('click',()=>{seedComparison();state.comparison.B=copy(state.active);state.comparison.B.origin='copy';renderCompare();$('status').textContent='Current Setup copied. You can now edit Comparison Setup independently.';});
 for(const [id,target] of [['findSetup','active'],['findA','active'],['findB','B']])$(id).addEventListener('click',()=>openChooser(target,$(id)));
 for(const id of ['climbGrade','climbPower','climbCadence'])$(id).addEventListener('input',()=>updateClimb(id));
 $('climbConditionsButton').addEventListener('click',()=>{setMode('understanding');$('grade').focus();});$('targetContext').addEventListener('change',()=>{targetEnabled=$('targetContext').checked;renderMain();renderCompare();});$('editTarget').addEventListener('click',()=>{setMode('climb');$('climbPower').focus();});
 $('knowGearing').addEventListener('click',()=>{chooserPath='known';$('knownFields').hidden=false;$('exploreFields').hidden=true;$('knowGearing').setAttribute('aria-pressed','true');$('exploreGearing').setAttribute('aria-pressed','false');renderChooser();});
 $('exploreGearing').addEventListener('click',()=>{chooserPath='explore';$('knownFields').hidden=true;$('exploreFields').hidden=false;$('knowGearing').setAttribute('aria-pressed','false');$('exploreGearing').setAttribute('aria-pressed','true');renderChooser();});
 for(const id of ['filterFront','filterCount','filterRange','filterCategory'])$(id).addEventListener('input',()=>renderChooser());$('chooserResults').addEventListener('change',renderChooserDetail);$('closeChooser').addEventListener('click',closeChooser);$('setupChooser').addEventListener('cancel',e=>{e.preventDefault();closeChooser();});
 $('applyChooser').addEventListener('click',()=>{if(!$('confirmWheel').checked){$('chooserError').textContent='Confirm the example wheel/tire size, or choose Enter components to change it.';$('confirmWheel').focus();return;}loadPresetFor(chooserTarget,$('chooserResults').value);closeChooser();});$('chooserCustom').addEventListener('click',()=>{closeChooser();openEditor(chooserTarget,chooserReturn);});
 $('shareButton').addEventListener('click',showShare);$('closeShare').addEventListener('click',()=>{$('shareDialog').close();$('shareButton').focus();});
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>applyAnimation(activeCalculation()));
}

function transitionDiagram(previous,next){
 if(!previous||!next||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const parts=[['.chain-flow',['d']],['.derailleur path',['d']],['.derailleur circle:first-of-type',['cx','cy']],['.derailleur circle:last-of-type',['cx','cy']]];
 for(const [selector,attributes] of parts){const old=previous.querySelector(selector),node=next.querySelector(selector);if(!old||!node)continue;for(const attr of attributes){const from=old.getAttribute(attr),to=node.getAttribute(attr);if(from===to)continue;const a=document.createElementNS('http://www.w3.org/2000/svg','animate');a.setAttribute('attributeName',attr);a.setAttribute('from',from);a.setAttribute('to',to);a.setAttribute('dur','350ms');a.setAttribute('fill','remove');node.append(a);if(typeof a.beginElement==='function')a.beginElement();}}
}

installV07();
startSpeedInput();syncRideInputs();installActive(state.active);setMode('understanding');
loadShared();
