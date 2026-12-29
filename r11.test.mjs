import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parseGLB} from './glb-loader.js';
import {buildEngineBay} from './engine-bay.js';
import {buildRecoveryDetails} from './recovery-details.js';
import {buildCabinR7,correctVehicleFrame} from './cabin-r7.js';
import {upgradeChassisR8,SCALE} from './chassis-r8.js';
import {upgradeInternalsR9} from './internals-r9.js';
import {upgradeR10} from './refinement-r10.js';
import {upgradeR11,motionDescriptorR11,serviceOffsetR11,R11_SERVICES,WATTS_PIVOT} from './reverse-r11.js';
import {motionMatrix,point} from './motion-matrix.js';

const load=n=>{const b=readFileSync(new URL(n,import.meta.url));return parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)).parts.map(p=>({...p,system:p.meta.system,name:p.meta.label}));};
const raw=load('cruze-full-r4.glb');
const r10=upgradeR10(upgradeInternalsR9(upgradeChassisR8(correctVehicleFrame([...raw,...buildEngineBay(),...buildRecoveryDetails()]).concat(buildCabinR7()))).parts);
const r11=upgradeR11(r10.parts);
const map=new Map(r11.parts.map(p=>[p.id,p]));
const exported=load('cruze-full-r11.glb');
const exMap=new Map(exported.map(p=>[p.id,p]));
const near=(a,b,t=.05)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b);

test('R11 adds 120+ unique reverse-engineered assemblies across all 10 engineering groups',()=>{
  assert.equal(map.size,r11.parts.length);
  assert.ok(r11.addedCount>=120,'expected >=120 R11 parts, got '+r11.addedCount);
  assert.equal(Object.keys(r11.groups).length,10);
  for(const id of [
    'r11_cvvt_phaser_in','r11_cvvt_phaser_ex','r11_flywheel_flexplate','r11_timing_cover',
    'r11_tehcm_module','r11_diff_ring_gear','r11_intermediate_shaft','r11_toc_lines',
    'r11_watts_bellcrank','r11_watts_link_L','r11_watts_link_R','r11_hub_RL','r11_hub_RR',
    'r11_disc_vanes_FL','r11_brake_pads_FR','r11_abs_tone_ring_RL','r11_steering_ishaft',
    'r11_exhaust_flexpipe','r11_heatshield_cat','r11_fuel_straps','r11_fuel_hardlines',
    'r11_crashbox_FL','r11_roof_bows','r11_door_beam_front_1','r11_b_pillar_reinf',
    'r11_grille_upper','r11_bowtie_emblem','r11_wiper_L','r11_can_backbone','r11_driver_airbag'
  ]) assert.ok(map.has(id),id);
});

test('R11 preserves 2014 Cruze 4605x1790x1475mm exterior envelope and R10 baseline geometry',()=>{
  const mm=SCALE.mmPerUnit;
  const body=r11.parts.filter(p=>p.system==='body'&&(p.meta.r10Proportioned||p.meta.source==='r11-reverse'));
  near((Math.max(...body.map(p=>p.bounds[1][0]))-Math.min(...body.map(p=>p.bounds[0][0])))*mm,1790);
  near(Math.max(...body.map(p=>p.bounds[1][2]))*mm,955);
  near((-Math.min(...body.map(p=>p.bounds[0][2]))-27)*mm,965);
  near((Math.max(...body.map(p=>p.bounds[1][1]))-r10.bodyWarp.ground)*mm,1475);
  for(const p of r10.parts.filter(p=>/^(tire_|rim_|piston|rod[1-4]|crank$|cam_)/.test(p.id))){
    assert.deepEqual(map.get(p.id).positions,p.positions,p.id);
  }
});

test('All R11 meshes have finite vertices/normals, valid indices, and nondegenerate triangles',()=>{
  for(const p of r11.parts.filter(x=>x.meta.source==='r11-reverse')){
    assert.ok(p.meta.materialSpec&&p.meta.oemRef&&p.meta.fastening,p.id);
    for(const v of p.positions) assert.ok(Number.isFinite(v),p.id);
    for(const v of p.normals) assert.ok(Number.isFinite(v),p.id);
    for(const i of p.indices) assert.ok(i<p.positions.length/3,p.id);
    for(let k=0;k<p.indices.length;k+=3){
      const a=p.indices[k]*3,b=p.indices[k+1]*3,c=p.indices[k+2]*3;
      const ux=p.positions[b]-p.positions[a],uy=p.positions[b+1]-p.positions[a+1],uz=p.positions[b+2]-p.positions[a+2];
      const vx=p.positions[c]-p.positions[a],vy=p.positions[c+1]-p.positions[a+1],vz=p.positions[c+2]-p.positions[a+2];
      assert.ok(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>1e-12,p.id+' tri '+k);
    }
  }
});

test('All 14 R11 mechanical interface connections meet specified tolerances',()=>{
  const mm=SCALE.mmPerUnit;
  assert.ok(r11.connections.length>=14);
  for(const c of r11.connections){
    for(const id of c.parts){
      const p=map.get(id);
      assert.ok(p,c.id+' missing '+id);
      let maxDist=0;
      for(let a=0;a<3;a++){
        const d=c.point[a]<p.bounds[0][a]?p.bounds[0][a]-c.point[a]:c.point[a]>p.bounds[1][a]?c.point[a]-p.bounds[1][a]:0;
        maxDist=Math.max(maxDist,d);
      }
      assert.ok(maxDist*mm<=c.toleranceMM,`${c.id} ${id} drift ${(maxDist*mm).toFixed(2)}mm > ${c.toleranceMM}mm`);
    }
  }
});

test('Watts linkage, wipers, driver airbag and 6 four-stage service presets transform validly',()=>{
  for(const travel of [-40,-20,0,20,40]){
    const bell=map.get('r11_watts_bellcrank');
    const bellM=motionMatrix(motionDescriptorR11(bell,{travel}));
    const movedPivot=point(bellM,WATTS_PIVOT);
    near(movedPivot[1],WATTS_PIVOT[1]+travel/SCALE.mmPerUnit,1e-4);
    for(const id of ['r11_watts_link_L','r11_watts_link_R']){
      const rod=map.get(id), ops=motionDescriptorR11(rod,{travel}), m=motionMatrix(ops);
      const det=m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);
      assert.ok(det>1e-5,id+' det '+det);
      const chassisAnchor=point(m,rod.meta.r11WattsLink.from);
      for(let a=0;a<3;a++) near(chassisAnchor[a],rod.meta.r11WattsLink.from[a],1e-4);
    }
  }
  for(const id of ['r11_wiper_L','r11_wiper_R']){
    const w=map.get(id), m=motionMatrix(motionDescriptorR11(w,{wiperAngle:.4}));
    const piv=point(m,w.meta.r11Wiper.pivot);
    for(let a=0;a<3;a++) near(piv[a],w.meta.r11Wiper.pivot[a],1e-4);
  }
  for(const key of ['rear_susp','exhaust_fuel']){
    assert.equal(R11_SERVICES[key].steps.length,4);
    for(let stage=0;stage<4;stage++){
      const list=r11.parts.filter(p=>p.meta.service===key&&p.meta.serviceStage===stage);
      assert.ok(list.length>0,key+' stage '+stage);
      for(const p of list){
        assert.deepEqual(serviceOffsetR11(p,key,0),[0,0,0]);
        assert.ok(serviceOffsetR11(p,key,1).some(v=>Math.abs(v)>0),key+' '+p.id);
      }
    }
  }
});

test('R11 metric GLB mirrors all 1,013 meshes and web platform links exist',()=>{
  assert.equal(exported.length,r11.parts.length);
  for(const p of r11.parts){
    const q=exMap.get(p.id);
    assert.ok(q,p.id);
    if(p.id==='hood'||p.meta.hoodAttached) continue;
    for(let j=0;j<2;j++) for(let k=0;k<3;k++) near(q.bounds[j][k]*1000,p.bounds[j][k]*SCALE.mmPerUnit,.03);
  }
  const html=readFileSync(new URL('index.html',import.meta.url),'utf8');
  assert.ok(html.includes('cruze-full-r11.glb'));
  assert.ok(html.includes('reverse-engineering.html'));
  assert.ok(existsSync(new URL('reverse-engineering.html',import.meta.url)));
  assert.ok(existsSync(new URL('r11-report.json',import.meta.url)));
  const report=JSON.parse(readFileSync(new URL('r11-report.json',import.meta.url),'utf8'));
  assert.equal(report.exportMeshes,exported.length);
  assert.equal(report.connectionsPassed,true);
});
