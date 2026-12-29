import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseGLB} from './glb-loader.js';
import {buildEngineBay,hoodPoint} from './engine-bay.js';
import {buildRecoveryDetails} from './recovery-details.js';
import {buildCabinR7,correctVehicleFrame,VEHICLE_FRAME} from './cabin-r7.js';
import {upgradeChassisR8,SCALE} from './chassis-r8.js';
import {upgradeInternalsR9,R9_SCOPE} from './internals-r9.js';
import {upgradeR10} from './refinement-r10.js';
import {upgradeR11,materialForR11,R11_DIMENSIONS,R11_SERVICES,R11_SYSTEM_SPECS} from './reverse-r11.js';

const bytes=readFileSync(new URL('./cruze-full-r4.glb',import.meta.url));
const info=JSON.parse(readFileSync(new URL('./learning.json',import.meta.url)));
const raw=parseGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).parts;
for(const p of raw){
  const d=info.descriptions[p.id]||{};
  p.name=p.meta.label||d.name||p.id;
  p.description=d.description||'';
  p.system=p.meta.system;
  p.category=info.systemLabels[p.system];
}

const r9=upgradeInternalsR9(upgradeChassisR8(correctVehicleFrame([...raw,...buildEngineBay(),...buildRecoveryDetails()]).concat(buildCabinR7())));
const r10=upgradeR10(r9.parts);
const r11=upgradeR11(r10.parts);
const parts=r11.parts;

const doc={
  asset:{version:'2.0',generator:'Cruze Mechanical Lab R11 Reverse Engineering',extras:{revision:'R11',vehicleFrame:VEHICLE_FRAME,platform:R11_DIMENSIONS.platform}},
  scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]
};
const chunks=[];
let offset=0;
function accessor(arr,type,target,min,max){
  const data=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);
  const pad=Buffer.alloc((4-data.length%4)%4);
  const view=doc.bufferViews.length;
  doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length,target});
  chunks.push(data,pad);
  offset+=data.length+pad.length;
  const id=doc.accessors.length;
  doc.accessors.push({bufferView:view,componentType:type==='SCALAR'?5125:5126,count:arr.length/(type==='VEC3'?3:1),type,...(min?{min,max}:{})});
  return id;
}

for(const part of parts){
  let p=part;
  if(p.id==='hood'||p.meta.hoodAttached){
    const positions=p.positions.slice(),normals=p.normals.slice();
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],a=-65*Math.PI/180;
    for(let i=0;i<positions.length;i+=3){
      const q=hoodPoint(Array.from(positions.slice(i,i+3)));
      for(let j=0;j<3;j++){positions[i+j]=q[j];lo[j]=Math.min(lo[j],positions[i+j]);hi[j]=Math.max(hi[j],positions[i+j]);}
      const y=normals[i+1],z=normals[i+2];
      normals[i+1]=Math.cos(a)*y-Math.sin(a)*z;
      normals[i+2]=Math.sin(a)*y+Math.cos(a)*z;
    }
    p={...p,positions,normals,bounds:[lo,hi]};
  }
  const matProps=materialForR11(p);
  const material=doc.materials.length;
  doc.materials.push({
    name:p.name,
    doubleSided:true,
    alphaMode:(p.opacity??1)<1?'BLEND':'OPAQUE',
    pbrMetallicRoughness:{
      baseColorFactor:[1,3,5].map(i=>parseInt(p.color.slice(i,i+2),16)/255).concat(p.opacity??1),
      metallicFactor:matProps.metallic,
      roughnessFactor:matProps.roughness
    }
  });
  const position=accessor(p.positions,'VEC3',34962,...p.bounds);
  const normal=accessor(p.normals,'VEC3',34962);
  const indices=accessor(p.indices,'SCALAR',34963);
  const mesh=doc.meshes.length,node=doc.nodes.length;
  doc.meshes.push({name:p.name,primitives:[{attributes:{POSITION:position,NORMAL:normal},indices,material}]});
  doc.nodes.push({name:p.id,mesh,extras:{...p.meta,label:p.name,system:p.system,description:p.description}});
  doc.scenes[0].nodes.push(node);
}

const children=doc.scenes[0].nodes.slice();
doc.scenes[0].nodes=[doc.nodes.length];
doc.nodes.push({name:'metric_root',scale:[SCALE.mmPerUnit/1000,SCALE.mmPerUnit/1000,SCALE.mmPerUnit/1000],children});
doc.asset.extras={...doc.asset.extras,scaleBasis:SCALE,units:'metres'};
doc.buffers[0].byteLength=offset;

const json=Buffer.from(JSON.stringify(doc));
const jp=Buffer.alloc((4-json.length%4)%4,32);
const bin=Buffer.concat(chunks);
const head=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+jp.length+bin.length,8);
jh.writeUInt32LE(json.length+jp.length);jh.writeUInt32LE(0x4e4f534a,4);
bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);

const output=Buffer.concat([head,jh,json,jp,bh,bin]);
writeFileSync(new URL('./cruze-full-r11.glb',import.meta.url),output);

// Compute measured closed-body dimensions & per-system stats
const mm=SCALE.mmPerUnit;
const body=parts.filter(p=>p.meta.r10Proportioned&&p.system==='body');
const r11Ext=parts.filter(p=>p.meta.source==='r11-reverse'&&p.system==='body');
const allBody=[...body,...r11Ext];
const measured={
  lengthMM:(Math.max(...allBody.map(p=>p.bounds[1][2]))-Math.min(...allBody.map(p=>p.bounds[0][2])))*mm,
  widthMM:(Math.max(...allBody.map(p=>p.bounds[1][0]))-Math.min(...allBody.map(p=>p.bounds[0][0])))*mm,
  heightMM:(Math.max(...allBody.map(p=>p.bounds[1][1]))-r10.bodyWarp.ground)*mm,
  frontOverhangMM:Math.max(...allBody.map(p=>p.bounds[1][2]))*mm,
  rearOverhangMM:(-Math.min(...allBody.map(p=>p.bounds[0][2]))-27)*mm
};

const systemCounts={};
let totalVertices=0,totalTriangles=0;
for(const p of parts){
  systemCounts[p.system]=(systemCounts[p.system]||0)+1;
  totalVertices+=p.positions.length/3;
  totalTriangles+=p.indices.length/3;
}

const map=new Map(parts.map(p=>[p.id,p]));
const connectionAudit=r11.connections.map(c=>{
  const clearances=c.parts.map(id=>{
    const p=map.get(id);
    if(!p) return {id,missing:true,errorMM:Infinity};
    let maxDist=0;
    for(let a=0;a<3;a++){
      const d=c.point[a]<p.bounds[0][a]?p.bounds[0][a]-c.point[a]:c.point[a]>p.bounds[1][a]?c.point[a]-p.bounds[1][a]:0;
      maxDist=Math.max(maxDist,d);
    }
    return {id,errorMM:Number((maxDist*mm).toFixed(2))};
  });
  const worstMM=Math.max(...clearances.map(x=>x.errorMM));
  return {...c,worstMM,passed:worstMM<=c.toleranceMM,clearances};
});

const r11Bom=parts.filter(p=>p.meta.source==='r11-reverse').map(p=>({
  id:p.id,
  name:p.name,
  system:p.system,
  systemLabel:info.systemLabels[p.system]||p.system,
  group:p.meta.r11Group,
  materialSpec:p.meta.materialSpec,
  oemRef:p.meta.oemRef,
  fastening:p.meta.fastening,
  matingParts:p.meta.matingParts||[],
  sizeMM:p.bounds[1].map((v,i)=>Number(((v-p.bounds[0][i])*mm).toFixed(1))),
  centerMM:p.bounds[0].map((v,i)=>Number(((v+p.bounds[1][i])*mm/2).toFixed(1))),
  triangles:p.indices.length/3
}));

const report={
  revision:'R11',
  created:new Date().toISOString().slice(0,10),
  platform:R11_DIMENSIONS.platform,
  powertrain:R11_DIMENSIONS.engineCode+' + '+R11_DIMENSIONS.transmissionCode,
  dimensions:R11_DIMENSIONS,
  measuredDimensions:measured,
  scale:SCALE,
  webObjects:parts.length+4,
  exportMeshes:parts.length,
  r11Added:r11.addedCount,
  systems:Object.keys(systemCounts).length,
  systemCounts,
  r11Groups:r11.groups,
  systemSpecs:R11_SYSTEM_SPECS,
  servicePresets:Object.keys(R11_SERVICES),
  totalVertices,
  totalTriangles,
  exportUnits:'metres',
  exportBytes:output.length,
  exportSha256:createHash('sha256').update(output).digest('hex'),
  connections:connectionAudit,
  connectionsPassed:connectionAudit.every(c=>c.passed),
  r11Bom,
  limits:r11.limits,
  r9Scope:R9_SCOPE
};

writeFileSync(new URL('./r11-report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({
  revision:'R11',
  webObjects:report.webObjects,
  exportMeshes:report.exportMeshes,
  r11Added:report.r11Added,
  totalTriangles:report.totalTriangles,
  bytes:output.length,
  measured,
  connectionsPassed:report.connectionsPassed,
  failedConnections:connectionAudit.filter(c=>!c.passed)
},null,2));
