import {motionMatrix} from './motion-matrix.js';
import {SERVICES as R10_SERVICES,motionDescriptor,serviceOffset,DIMENSIONS} from './refinement-r10.js';
import {R11_SERVICES,motionDescriptorR11,serviceOffsetR11} from './reverse-r11.js';
import {SCALE} from './chassis-r8.js';
import {REAR_PIVOT} from './recovery-details.js';
import {HOOD_PIVOT} from './engine-bay.js';
import {loadR4} from './glb-loader.js?r11=20261229';
import {pistonPose,valveLift} from './mechanics.js';
'use strict';
/* Portable, standalone WebGL2 renderer for Cruze Mechanical Lab R11.
   Zero external CDN or runtime dependencies. */

const SERVICES=R11_SERVICES;
const $=(s)=>document.querySelector(s);
const sysColors={"engine": "#b7c8d9", "intake": "#e18b71", "ignition": "#ed9d95", "cooling": "#4dcbd3", "lubrication": "#e9a84b", "transmission": "#b39ad9", "structure": "#97aabf", "suspension": "#f3bd65", "steering": "#d7b867", "brakes": "#d78787", "wheels": "#8b9baa", "exhaust": "#b9a38b", "fuel": "#afbd80", "hvac": "#71b6cc", "electrical": "#b49be6", "interior": "#a8aa98", "body": "#738ba3"};
const strokeColors=['#e7ac67','#ac94dc','#63b5d8','#71c8a4'];
const state={
  service:'',serviceProgress:0,steer:0,travel:0,doorOpen:0,windowOpen:0,
  motionDemo:false,motionTime:0,wiperOn:false,wiperTime:0,wiperAngle:0,
  dimensions:false,cabinCutaway:true,rearFold:0,playing:false,speed:1,angle:0,
  explode:0,ghost:true,flow:true,tags:true,mode:'full',
  visible:new Set(Object.keys(sysColors)),selected:'block',selectedCylinder:0,
  showBody:false,hoodOpen:true,coolingPlaying:true,opening:0,
  hidden:new Set(),isolated:null,section:false,cutAxis:2,cutPos:0,oilFlow:true,
  az:-.60,el:.35,dist:75,target:[0,0,-15],drag:null,parts:[],fps:0
};
let coolingRotorAngle=0;
let model=null,renderer=null,lastTime=0,tagLinks=[],coolParticles=[],oilParticles=[];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v)),rad=(d)=>d*Math.PI/180;
const vec3={add:(a,b)=>a.map((v,i)=>v+b[i]),sub:(a,b)=>a.map((v,i)=>v-b[i]),dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:(a)=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d)}};
const mat={
  id:()=>new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
  mul:(a,b)=>{const m=new Float32Array(16);for(let col=0;col<4;col++)for(let row=0;row<4;row++){let x=0;for(let k=0;k<4;k++)x+=a[row+4*k]*b[k+4*col];m[row+4*col]=x}return m},
  trans:(x,y,z)=>{const m=mat.id();m[12]=x;m[13]=y;m[14]=z;return m},
  rx:(t)=>{const m=mat.id(),c=Math.cos(t),s=Math.sin(t);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m},
  ry:(t)=>{const m=mat.id(),c=Math.cos(t),s=Math.sin(t);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
  rz:(t)=>{const m=mat.id(),c=Math.cos(t),s=Math.sin(t);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m},
  perspective:(fov,aspect,n,f)=>{const t=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=t/aspect;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m},
  lookAt:(eye,target)=>{const z=vec3.norm(vec3.sub(eye,target)),x=vec3.norm(vec3.cross([0,1,0],z)),y=vec3.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-vec3.dot(x,eye),-vec3.dot(y,eye),-vec3.dot(z,eye),1])},
  point:(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]]
};

function partVisible(p){
  if(state.service)return p.meta?.service===state.service&&!state.hidden.has(p.id)&&(!state.isolated||state.isolated===p.id);
  if(state.mode==='hvacdetail'&&!(p.meta?.r9Group==='공조'||['hvac_case','evaporator','heatercore','blower','r7_cabin_filter','r7_blower_duct','r7_defrost_duct'].includes(p.id)))return false;
  if(state.mode==='rear_suspension'){
    if(state.hidden.has(p.id)||(state.isolated&&state.isolated!==p.id))return false;
    if(!state.visible.has(p.system))return false;
    return p.bounds[0][2]<-19.5 && ['suspension','brakes','wheels','structure','electrical','exhaust'].includes(p.system) && !/floorpan|rear_floor|trunk_|sill_|B_pillar|C_pillar|rear_bumper/.test(p.id);
  }
  if(state.mode==='brake_detail'){
    if(state.hidden.has(p.id)||(state.isolated&&state.isolated!==p.id))return false;
    if(!state.visible.has(p.system))return false;
    return ['brakes','suspension','steering'].includes(p.system) || /abs_/.test(p.id);
  }
  if(state.mode==='biw'){
    if(state.hidden.has(p.id)||(state.isolated&&state.isolated!==p.id))return false;
    if(!state.visible.has(p.system))return false;
    return p.system==='structure' || /A_pillar|B_pillar|C_pillar|r10_door_frame|r11_door_beam|r11_side_impact|r9_srs_ecu|r9_impact_sensors/.test(p.id);
  }
  if(state.mode==='underbody_lines'){
    if(state.hidden.has(p.id)||(state.isolated&&state.isolated!==p.id))return false;
    if(!state.visible.has(p.system))return false;
    return ['exhaust','fuel'].includes(p.system) || /r11_o2_|r11_brake_line_clips|brakeline_|rail_|front_subframe|rear_torsion_beam/.test(p.id);
  }
  if(state.mode==='powertrain_r11'){
    if(state.hidden.has(p.id)||(state.isolated&&state.isolated!==p.id))return false;
    if(!state.visible.has(p.system))return false;
    if(p.system==='structure' && !/r11_mount_|mounts|front_subframe/.test(p.id))return false;
    if(p.system==='body')return false;
    return p.bounds[1][2]>-6.0 && p.bounds[0][2]<5.5;
  }
  if(state.mode==='cabin'&&state.cabinCutaway&&p.id.startsWith('r9_door_water_'))return false;
  if(state.mode==='suspension'&&/^(steering_wheel$|steering_center$|steering_column$|brake_booster$|master_cylinder$|brake_reservoir$|brakeline_|bay_brake_cap$|bay_booster_vacuum$|r7_master_abs_lines$|r7_booster_pushrod$|r7_handbrake_cables$|r11_driver_airbag$)/.test(p.id))return false;
  if(state.mode==='cabin'&&state.cabinCutaway&&(p.meta?.roofTrim||/^(plus_door_trim_|r7_rear_door_trim_|r7_carpet$)/.test(p.id)))return false;
  if(state.mode==='cabin'&&p.meta?.engineBay)return false;
  if(!state.visible.has(p.system)||state.hidden.has(p.id)||(state.isolated&&state.isolated!==p.id))return false;
  if(p.meta?.hoodProp&&(!state.hoodOpen||(!state.showBody&&state.mode!=='bay')))return false;
  if(p.meta?.hoodAttached&&!state.showBody&&!['bay','exterior'].includes(state.mode))return false;
  if(state.mode==='bay'){
    if(p.id==='hood'||p.meta?.hoodAttached)return true;
    if(p.meta?.engineBay)return true;
    if(p.system==='body')return /^(headlight_|front_fascia|r11_grille_|r11_bowtie_|r11_chin_spoiler|r11_wiper_)/.test(p.id);
    if(p.bounds[0][2]<-4.85||p.bounds[1][2]>9.65||p.bounds[0][0]<-8.0||p.bounds[1][0]>8.0)return false;
  }
  if(p.system==='body'&&!state.showBody&&!['exterior','bay'].includes(state.mode))return false;
  if(state.mode==='pump')return p.meta?.coolingPart==='pump';
  if(state.mode==='thermostat')return p.meta?.coolingPart==='thermostat';
  if(['internals','oil','ignition','turbo'].includes(state.mode)&&p.meta?.engineBay&&['structure','body'].includes(p.system))return false;
  if(p.id==='coolanthose')return false;
  if(state.mode==='internals'&&p.system==='engine'&&['block','head','valvecover','headbolts','headgasket','oilpan','liners','r11_timing_cover'].includes(p.id))return false;
  return true;
}

const pathCache=new WeakMap();
function pathSample(path,t){let d=pathCache.get(path);if(!d){const lengths=path.slice(1).map((p,i)=>Math.hypot(...vec3.sub(p,path[i])));d={lengths,total:lengths.reduce((a,b)=>a+b,0)};pathCache.set(path,d)}let u=((t%1)+1)%1*d.total;for(let i=0;i<d.lengths.length;i++){const len=d.lengths[i];if(u<=len)return {pos:path[i].map((v,j)=>v+(path[i+1][j]-v)*u/(len||1)),length:d.total};u-=len}return {pos:path[0],length:d.total}}
function routeWeight(name){const k=model.coolingRouteMeta[name]?.kind;return k==='main'?state.opening:k==='bypass'?1-state.opening:1}
function hexColor(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)}

const VERT=`#version 300 es
precision highp float;
in vec3 aPosition;in vec3 aNormal;
uniform mat4 uModel;uniform mat4 uViewProj;
out vec3 vNormal;out vec3 vPos;
void main(){vec4 wp=uModel*vec4(aPosition,1.0);vPos=wp.xyz;vNormal=normalize(transpose(inverse(mat3(uModel)))*aNormal);gl_Position=uViewProj*wp;}`;
const FRAG=`#version 300 es
precision highp float;
in vec3 vNormal;in vec3 vPos;
uniform vec3 uColor;uniform vec3 uEye;uniform float uAlpha;uniform float uSelect;uniform float uCase;uniform float uSlice;uniform float uSliceAxis;uniform float uSlicePosition;uniform float uGlow;uniform float uRoughness;uniform float uMetallic;uniform float uSpecular;uniform float uClearcoat;
out vec4 outColor;
void main(){
  if(uSlice>.5){
    float coord = uSliceAxis<.5 ? vPos.x : (uSliceAxis<1.5 ? vPos.y : vPos.z);
    if(uCase>.5 && coord>uSlicePosition) discard;
  }
  vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
  vec3 view=normalize(uEye-vPos);
  vec3 light=normalize(vec3(-.52,.88,1.0));
  vec3 fill=normalize(vec3(.78,.32,-.45));
  vec3 rimL=normalize(vec3(.18,.55,-1.0));
  float diffuse=max(dot(n,light),0.0);
  float secondary=max(dot(n,fill),0.0);
  float rim=max(dot(n,rimL),0.0);
  float sky=clamp(.5+.5*n.y,0.0,1.0);
  vec3 base=uColor*(.26+.58*diffuse+.22*secondary+.12*rim+.14*sky);
  vec3 halfv=normalize(view+light);
  float spec=pow(max(dot(n,halfv),0.0),mix(110.0,6.0,uRoughness))*uSpecular;
  // Procedural automotive studio reflection (ceiling softbox + horizon line + floor)
  vec3 refl=reflect(-view,n);
  float horizon=smoothstep(-.08,.12,refl.y);
  float softbox=smoothstep(.48,.92,refl.y)*(.65+.35*smoothstep(.2,.8,abs(refl.x)));
  float band=exp(-pow((refl.y-.16)*7.5,2.0))*.55;
  vec3 envCol=mix(vec3(.07,.11,.16),vec3(.42,.56,.68),horizon)+vec3(.62,.74,.84)*softbox+vec3(.88,.93,.98)*band;
  float ndv=clamp(dot(n,view),0.0,1.0);
  float fresnel=0.04+0.96*pow(1.0-ndv,4.5);
  vec3 color=base*(1.0-uMetallic*.22)+uMetallic*mix(uColor,envCol,.62)*(.26+.35*fresnel);
  if(uClearcoat>.5){
    float coatSpec=pow(max(dot(n,halfv),0.0),140.0)*.85;
    color=mix(color,envCol,fresnel*.48)+vec3(coatSpec);
  }
  color+=vec3(spec)+uSelect*vec3(.18,.30,.28)+uGlow*vec3(1.15,.48,.04);
  outColor=vec4(pow(max(color,vec3(0.0)),vec3(.92)),uAlpha);
}`;
const LINEVERT=`#version 300 es
precision highp float;in vec3 aPosition;uniform mat4 uViewProj;uniform mat4 uModel;void main(){gl_Position=uViewProj*uModel*vec4(aPosition,1.0);gl_PointSize=5.0;}`;
const LINEFRAG=`#version 300 es
precision highp float;uniform vec4 uRGBA;out vec4 outColor;void main(){outColor=uRGBA;}`;

class WebGLViewer {
  constructor(canvas){
    this.canvas=canvas;
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
    if(!gl)throw Error('WebGL 2를 사용할 수 없습니다. 브라우저 하드웨어 가속 설정을 확인하세요.');
    this.gl=gl;
    this.program=this.programFrom(VERT,FRAG);
    this.lineProgram=this.programFrom(LINEVERT,LINEFRAG);
    this.parts=[];this.eye=[0,0,0];this.vp=mat.id();
    this.loc={};
    for(let n of ['uModel','uViewProj','uColor','uEye','uAlpha','uSelect','uCase','uSlice','uSliceAxis','uSlicePosition','uGlow','uRoughness','uMetallic','uSpecular','uClearcoat'])this.loc[n]=gl.getUniformLocation(this.program,n);
    this.lineLoc={};
    for(let n of ['uViewProj','uModel','uRGBA'])this.lineLoc[n]=gl.getUniformLocation(this.lineProgram,n);
    this.makeGrid();
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  }
  programFrom(v,f){const gl=this.gl;const compile=(t,src)=>{const shader=gl.createShader(t);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader};const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,v));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));return prog;}
  upload(data){
    const gl=this.gl;
    this.parts=data.parts.map(part=>{
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const positions=new Float32Array(part.positions),normals=new Float32Array(part.normals),indices=new Uint32Array(part.indices);
      for(const [name,arr] of [['aPosition',positions],['aNormal',normals]]){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);const loc=gl.getAttribLocation(this.program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
      const ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);gl.bindVertexArray(null);
      return {...part,vao,count:indices.length,center:part.bounds[0].map((v,i)=>(v+part.bounds[1][i])*.5),model:mat.id(),rgb:hexColor(part.color)};
    });
    this.partById=new Map(this.parts.map(p=>[p.id,p]));
  }
  setPaint(hex){
    const rgb=hexColor(hex);
    for(const p of this.parts) if(p.meta?.paintable){p.color=hex;p.rgb=rgb;}
  }
  makeGrid(){const gl=this.gl;const vertices=[];for(let x=-50;x<=50;x+=2){vertices.push(x,-5.35,-50,x,-5.35,50)}for(let z=-50;z<=50;z+=2){vertices.push(-50,-5.35,z,50,-5.35,z)}this.gridCount=vertices.length/3;this.grid=gl.createVertexArray();gl.bindVertexArray(this.grid);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);const loc=gl.getAttribLocation(this.lineProgram,'aPosition');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);}
  calcPose(part){
    let pose=mat.id();const a=part.anim||{},u=part.meta||{},k=model.kinematics,angle=state.angle;
    const pivotRotate=(center,t)=>mat.mul(mat.trans(...center),mat.mul(mat.rx(t),mat.trans(...center.map(v=>-v))));
    const piston=(index,t)=>pistonPose(k,index,t);
    let motion=u.motion,index=u.cylinder??0;const match=part.id.match(/^(piston|valve_intake|valve_exhaust)([1-4])$/);
    if(match){index=Number(match[2])-1;motion=match[1]==='piston'?'piston':'valve'}
    if(part.id==='crank')motion='crank';if(part.id==='cam_in'||part.id==='cam_ex')motion='cam';
    const side=u.valveKind||(part.id.includes('intake')?'intake':'exhaust');
    const lift=valveLift(k,index,angle,side);
    if(motion==='crank')pose=pivotRotate([0,k.crankY,0],angle);
    else if(motion==='piston'){pose=mat.trans(0,piston(index,angle).py-piston(index,0).py,0)}
    else if(motion==='rod'){const now=piston(index,angle),base=piston(index,0),origin=u.baseBig||[k.positions[index],base.cy,base.cz],rotation=Math.atan2(-now.cz,now.py-now.cy)-Math.atan2(-base.cz,base.py-base.cy);pose=mat.mul(mat.trans(k.positions[index],now.cy,now.cz),mat.mul(mat.rx(rotation),mat.trans(...origin.map(v=>-v))))}
    else if(motion==='cam'){pose=pivotRotate(u.pivot||[0,2.16,part.id==='cam_in'?.42:-.42],angle/2)}
    else if(motion==='valve')pose=mat.trans(0,-lift,0);
    else if(motion==='spring'){const bottom=u.springBottom??1.57,scale=mat.id();scale[5]=Math.max(.1,1-lift/(u.springHeight||.36));pose=mat.mul(mat.trans(0,bottom,0),mat.mul(scale,mat.trans(0,-bottom,0)))}
    else if(part.id==='turbospool')pose=pivotRotate([-.53,.42,-1.98],angle*7.5);
    if(u.coolingMotion==='pumpRotor')pose=pivotRotate(u.pivot||[2.97,-.55,.75],coolingRotorAngle);
    if(u.coolingMotion==='thermostatValve')pose=mat.trans(0,0,state.opening*.14);
    if(u.coolingMotion==='thermostatSpring'){const scale=mat.id();scale[10]=1-state.opening*.25;const top=u.springTop||1.3;pose=mat.mul(mat.trans(0,0,top),mat.mul(scale,mat.trans(0,0,-top)))}
    if(part.id==='hood'||u.hoodAttached)pose=pivotRotate(HOOD_PIVOT,state.hoodOpen?-65*Math.PI/180:0);
    if(part.meta?.rearFoldAttached||part.id==='rear_seat_back'||part.id.startsWith('rear_headrest_'))pose=pivotRotate(REAR_PIVOT,Math.PI*.46*state.rearFold);
    if(a.kind==='combustion'){const deg=((angle*180/Math.PI-k.firingOffset[a.index])%720+720)%720;part.dynamicAlpha=state.mode==='ignition'&&deg<75?.64*Math.pow(Math.sin(Math.PI*deg/75),.75):0}
    pose=motionMatrix(motionDescriptor(part,state),pose);
    pose=motionMatrix(motionDescriptorR11(part,state),pose);
    const service=R10_SERVICES[state.service]?serviceOffset(part,state.service,state.serviceProgress):serviceOffsetR11(part,state.service,state.serviceProgress);
    pose=mat.mul(mat.trans(...service),pose);
    const ex=(['pump','thermostat'].includes(state.mode)&&u.explodeOffset?u.explodeOffset:part.explode).map(v=>v*state.explode*.014);
    part.model=mat.mul(mat.trans(...ex),pose);
  }
  updateView(){const gl=this.gl,canvas=this.canvas;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),scale=Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale)){canvas.width=Math.floor(w*scale);canvas.height=Math.floor(h*scale)}gl.viewport(0,0,canvas.width,canvas.height);
    const e=state.el,a=state.az,d=state.dist;this.eye=[state.target[0]+d*Math.sin(a)*Math.cos(e),state.target[1]+d*Math.sin(e),state.target[2]+d*Math.cos(a)*Math.cos(e)];
    this.vp=mat.mul(mat.perspective(rad(45),canvas.width/canvas.height,.04,500),mat.lookAt(this.eye,state.target));}
  render(){
    const gl=this.gl;this.updateView();gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.drawGrid();
    gl.useProgram(this.program);gl.uniformMatrix4fv(this.loc.uViewProj,false,this.vp);gl.uniform3fv(this.loc.uEye,this.eye);
    gl.uniform1f(this.loc.uSlice,state.section?1:0);gl.uniform1f(this.loc.uSliceAxis,state.cutAxis);gl.uniform1f(this.loc.uSlicePosition,state.cutPos);
    const opacityPart=[];
    for(const part of this.parts){this.calcPose(part);if(!partVisible(part))continue;const a=part.anim?.kind==='combustion'?part.dynamicAlpha:(part.ghost?(state.ghost?part.opacity:1):part.opacity);if(a<.025)continue;if(a<.99){opacityPart.push([part,a]);continue}this.drawPart(part,a)}
    gl.depthMask(false);opacityPart.sort((a,b)=>{const pa=mat.point(a[0].model,a[0].center),pb=mat.point(b[0].model,b[0].center);return vec3.dot(vec3.sub(pb,this.eye),vec3.sub(pb,this.eye))-vec3.dot(vec3.sub(pa,this.eye),vec3.sub(pa,this.eye))});
    for(const [p,a] of opacityPart)this.drawPart(p,a);gl.depthMask(true);this.drawParticles();gl.bindVertexArray(null);
  }
  drawPart(part,alpha){
    const gl=this.gl,material=part.meta.material||{roughness:.7,metallic:0,specular:.18};
    const sliceable=state.section&&(state.cutAxis!==2||['block','liners','head','valvecover','oilpan','gearbox','r11_timing_cover','floorpan','roof','hood','front_door_L','front_door_R','rear_door_L','rear_door_R'].includes(part.id)||['body','structure','interior'].includes(part.system));
    gl.uniform1f(this.loc.uRoughness,material.roughness);gl.uniform1f(this.loc.uMetallic,material.metallic);gl.uniform1f(this.loc.uSpecular,material.specular);
    gl.uniform1f(this.loc.uClearcoat,material.clearcoat?1:0);
    gl.uniformMatrix4fv(this.loc.uModel,false,part.model);gl.uniform3fv(this.loc.uColor,part.rgb);gl.uniform1f(this.loc.uAlpha,alpha);
    gl.uniform1f(this.loc.uSelect,state.selected===part.id?.65:0);
    gl.uniform1f(this.loc.uCase,sliceable?1:0);
    gl.uniform1f(this.loc.uGlow,part.anim?.kind==='combustion'?1:0);
    gl.bindVertexArray(part.vao);gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,0);
  }
  drawGrid(){const gl=this.gl;gl.useProgram(this.lineProgram);gl.uniformMatrix4fv(this.lineLoc.uViewProj,false,this.vp);gl.uniformMatrix4fv(this.lineLoc.uModel,false,mat.id());gl.uniform4fv(this.lineLoc.uRGBA,[.21,.36,.48,.17]);gl.bindVertexArray(this.grid);gl.drawArrays(gl.LINES,0,this.gridCount);}
  drawParticles(){if(!(state.flow&&state.visible.has('cooling'))&&!(state.oilFlow&&state.visible.has('lubrication')))return;if(['rear_suspension','brake_detail','biw','underbody_lines','exterior'].includes(state.mode))return;const gl=this.gl;gl.useProgram(this.lineProgram);gl.uniformMatrix4fv(this.lineLoc.uViewProj,false,this.vp);gl.uniformMatrix4fv(this.lineLoc.uModel,false,mat.id());gl.bindVertexArray(this.particleVao);gl.bindBuffer(gl.ARRAY_BUFFER,this.particleBuffer);for(const [enabled,points,color] of [[state.flow&&state.visible.has('cooling'),coolParticles.filter(p=>routeWeight(p.name)>.001),[.18,.94,.98,.94]],[state.oilFlow&&state.visible.has('lubrication'),oilParticles,[1.0,.65,.17,.98]]]){if(!enabled||!points.length)continue;gl.uniform4fv(this.lineLoc.uRGBA,color);const positions=new Float32Array(points.flatMap(p=>p.pos));gl.bufferData(gl.ARRAY_BUFFER,positions,gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,points.length)}}
  setupParticles(){const gl=this.gl;this.particleVao=gl.createVertexArray();this.particleBuffer=gl.createBuffer();gl.bindVertexArray(this.particleVao);gl.bindBuffer(gl.ARRAY_BUFFER,this.particleBuffer);gl.bufferData(gl.ARRAY_BUFFER,1024,gl.DYNAMIC_DRAW);const a=gl.getAttribLocation(this.lineProgram,'aPosition');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);coolParticles=[];for(const [name,path] of Object.entries(model.coolingPaths))for(let i=0;i<16;i++)coolParticles.push({path,name,t:i/16,pos:path[0]});oilParticles=[];for(const [name,path] of Object.entries(model.oilPaths||{}))for(let i=0;i<15;i++)oilParticles.push({path,name,t:i/15,pos:path[0]});}
  project(pos){const m=this.vp;const x=pos[0],y=pos[1],z=pos[2];const p=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]];if(p[3]<=0)return null;const ndc=[p[0]/p[3],p[1]/p[3],p[2]/p[3]];if(Math.abs(ndc[0])>1.3||Math.abs(ndc[1])>1.3)return null;return [(ndc[0]*.5+.5)*this.canvas.clientWidth,(1-ndc[1])*.5*this.canvas.clientHeight,p[3]];}
  pick(clientX,clientY){
    const rect=this.canvas.getBoundingClientRect(),ndcX=(clientX-rect.left)/rect.width*2-1,ndcY=1-(clientY-rect.top)/rect.height*2;
    const aspect=rect.width/rect.height,depth=Math.tan(rad(45)/2),dirCamera=vec3.norm([ndcX*aspect*depth,ndcY*depth,-1]);
    const fwd=vec3.norm(vec3.sub(state.target,this.eye)),right=vec3.norm(vec3.cross(fwd,[0,1,0])),up=vec3.cross(right,fwd);
    const dir=vec3.norm([0,1,2].map(j=>right[j]*dirCamera[0]+up[j]*dirCamera[1]-fwd[j]*dirCamera[2]));
    const intersections=[];
    for(const part of this.parts){
      if(!partVisible(part))continue;
      const center=mat.point(part.model,part.center);
      const size=part.bounds[1].map((v,i)=>v-part.bounds[0][i]);
      const radius=Math.hypot(...size)*.43+.05;
      const rel=vec3.sub(center,this.eye);
      const dist=vec3.dot(rel,dir);
      if(dist<0)continue;
      const gap=Math.hypot(...vec3.sub(rel,dir.map(v=>v*dist)));
      if(gap<radius)intersections.push({part,dist:dist-Math.sqrt(radius*radius-gap*gap),miss:gap/radius});
    }
    intersections.sort((a,b)=>a.dist-b.dist||a.miss-b.miss);
    return intersections.length?intersections[0].part:null;
  }
}

function createToggles(){const root=$('#systemList');root.innerHTML='';for(const [sys,color] of Object.entries(sysColors)){const b=document.createElement('button');b.className='system-toggle on';b.innerHTML=`<span class="color-dot" style="background:${color}"></span>${model.systemLabels[sys]}`;b.title=model.systemLabels[sys]+' 표시 전환';b.onclick=()=>{if(state.visible.has(sys))state.visible.delete(sys);else state.visible.add(sys);refreshToggles();updatePartList()};b.dataset.sys=sys;root.appendChild(b)}}
function refreshToggles(){document.querySelectorAll('.system-toggle').forEach(b=>{b.classList.toggle('on',state.visible.has(b.dataset.sys))});}

function focusPart(id){
  const p=renderer?.partById.get(id||state.selected);
  if(!p)return;
  renderer.calcPose(p);
  const c=mat.point(p.model,p.center);
  const s=p.bounds[1].map((v,i)=>v-p.bounds[0][i]);
  const span=Math.max(1.8,Math.hypot(...s));
  state.target=c;
  state.dist=clamp(span*2.4,3.2,48);
}

function updateInspectorSpecs(p){
  const mm=SCALE.mmPerUnit;
  const dims=p.bounds[1].map((v,i)=>Math.round((v-p.bounds[0][i])*mm));
  $('#specSizeMM').textContent=`${dims[0].toLocaleString()} × ${dims[1].toLocaleString()} × ${dims[2].toLocaleString()} mm`;
  const m=p.meta?.material||{roughness:.68,metallic:.1};
  const matText=p.meta?.materialSpec||(m.metallic>.65?'합금강·알루미늄 금속':m.roughness>.88?'고무·패브릭·복합수지':m.roughness<.2?'유리·광학·크롬 마감':'자동차용 구조 폴리머');
  $('#specMaterial').textContent=matText;
  $('#specFastening').textContent=p.meta?.fastening||(p.meta?.doorAssembly?'도어 힌지 조립 연동':p.meta?.wheelTag?'현가·허브 어셈블리 연동':'표준 브래킷·볼트 체결');
  $('#specOem').textContent=p.meta?.oemRef||p.meta?.catalogCandidate||('GM J300 · '+p.category);
  const mates=(p.meta?.matingParts||[]).filter(id=>renderer.partById.has(id));
  const wrap=$('#specMatesWrap'), box=$('#specMates');
  if(mates.length){
    wrap.hidden=false;
    box.innerHTML='';
    for(const mid of mates){
      const mp=renderer.partById.get(mid);
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='mate-chip';
      btn.textContent=mp.name.split('(')[0].trim();
      btn.title=mp.id+' 선택 및 포커스';
      btn.onclick=()=>{
        state.visible.add(mp.system);
        if(mp.system==='body')state.showBody=true;
        refreshToggles();
        setSelected(mid);
        focusPart(mid);
      };
      box.appendChild(btn);
    }
  }else{
    wrap.hidden=true;
    box.innerHTML='';
  }
}

function setSelected(id){
  const p=renderer.partById.get(id);if(!p)return;
  state.selected=id;
  $('#partSystem').textContent=p.category;
  $('#partTitle').textContent=p.name;
  $('#partDesc').textContent=p.description;
  $('#partId').textContent=id.toUpperCase();
  updateInspectorSpecs(p);
  updatePartList();
}

function updatePartList(){
  if(!renderer)return;
  const query=$('#searchParts').value.toLowerCase().trim();
  const valid=renderer.parts.filter(p=>partVisible(p)&&(!query||(p.id+p.name+p.description+p.category+(p.meta?.materialSpec||'')+(p.meta?.oemRef||'')).toLowerCase().includes(query)));
  $('#visibleCount').textContent=valid.length+'개';
  const root=$('#partList');root.innerHTML='';
  for(const p of valid){
    const btn=document.createElement('button');
    btn.className='part-item'+(p.id===state.selected?' selected':'');
    btn.style.setProperty('--swatch',p.color);
    btn.innerHTML=`<span>${p.name}</span><small>↗</small>`;
    btn.onclick=()=>{setSelected(p.id);};
    root.appendChild(btn);
  }
}

function setMode(name){
  const all=Object.keys(sysColors);
  const modes={
    powertrain_r11:{visible:['engine','intake','ignition','cooling','lubrication','transmission','electrical','structure'],selected:'r11_cvvt_phaser_in',badge:'R11 역설계 · ECOTEC 1.4T (LUJ) & 6T40 Gen 2 심층 구조',text:'Dual-CVVT 캠 페이저, OCV 솔레노이드, 전면 타이밍 케이스, 플라이휠·링기어, 6T40 TEHCM, 우측 중간 구동축, 4점 엔진·변속기 마운트를 관찰합니다.',title:'ECOTEC 1.4T & 6T40 역설계',cam:[-.4,.2,0,15.5,-.55,.32]},
    rear_suspension:{visible:['suspension','brakes','wheels','structure','electrical','exhaust'],selected:'r11_watts_bellcrank',badge:'R11 역설계 · GM Delta II 후륜 토션빔 + Watts 링크 (Z-Link)',text:'현가 스트로크 슬라이더를 움직이면 중앙 벨크랭크가 회전하며 좌·우 횡방향 와츠 로드가 후륜 횡변위를 제어합니다.',title:'Delta II 후륜 Watts 링크',cam:[0,-1.2,-25.6,19.5,Math.PI+.42,.26]},
    brake_detail:{visible:['brakes','suspension','steering','electrical'],selected:'r11_disc_vanes_FR',badge:'R11 역설계 · 4륜 디스크 브레이크 · 48치 ABS 톤링 & 홀센서',text:'전륜 벤틸레이티드 냉각 베인, 4코너 캘리퍼 캐리어·슬라이드 핀·브레이크 패드·블리더 및 ABS 톤링·홀센서를 상세 점검합니다.',title:'4륜 브레이크 & ABS/ESC',cam:[5.8,-1.8,0,11.5,-.72,.20]},
    underbody_lines:{visible:['exhaust','fuel','brakes','electrical','structure','suspension'],selected:'r11_exhaust_flexpipe',badge:'R11 역설계 · 배기·촉매·방열판 & 연료·EVAP 하부 하드라인',text:'터보 V-밴드, 주름 플렉스 파이프, 전·후단 O2 센서, 엠보싱 알루미늄 방열판, 연료탱크 스트랩·FTP 센서·하부 하드라인 배치를 확인합니다.',title:'하부 배기·연료·열차폐',cam:[0,-2.0,-18.0,44,-.52,.28]},
    biw:{visible:['structure','body','electrical'],selected:'r11_crashbox_FR',badge:'R11 역설계 · GM Delta II BIW 충돌 안전 케이지',text:'전·후방 크래시 박스, 보행자 임팩트 빔, 3열 루프 크로스 보우, B필러 1500MPa 보론강 보강재, 도어 사이드 임팩트 빔의 하중 분산 경로입니다.',title:'Delta II BIW 안전 골격',cam:[0,1.2,-15.0,62,-.58,.32]},
    bay:{visible:all,selected:'bay_upper_support',badge:'R11 · 본네트 아래 엔진룸 · 터보 · 정비 포인트',text:'전방 지지대, 터보 BPV·부스트 솔레노이드, MAF/T-MAP 센서, 메가퓨즈 블록, 4점 마운트와 냉각·흡기 경로를 관찰합니다.',title:'본네트 아래 엔진룸',cam:[0,3.4,.4,39,-.22,.82]},
    full:{visible:all,selected:'r11_grille_upper',badge:'R11 전체 차량 · 2014 크루즈 1.4T Class-A 외장 · 17개 계통 통합',text:'2014 쉐보레 크루즈 1.4T (4,605×1,790×1,475mm)의 스컬프티드 외장, 듀얼포트 그릴, BIW, 파워트레인, 6T40, Watts 링크를 한 화면에서 탐험합니다.',title:'2014 크루즈 1.4T 풀 모델',cam:[0,.8,-13.5,60,-.64,.22],showBody:true},
    overview:{visible:['engine','intake','ignition','cooling','lubrication','transmission','electrical'],selected:'block',badge:'엔진룸 · 파워트레인 구성',text:'R4~R11로 누적 정밀화된 ECOTEC 1.4T 엔진과 6T40 변속기, 주변 전장·냉각 배치를 확인합니다.',title:'엔진룸 배치',cam:[-.3,.22,.2,14,-.49,.35]},
    internals:{visible:['engine','lubrication'],selected:'piston1',badge:'4행정 · 크랭크–로드–피스톤 · CVVT · 플라이휠',text:'4행정은 크랭크축 2회전입니다. 피스톤·로드·플라이휠과 캠축·CVVT 페이저가 동기 회전하며 피스톤 오일 제트를 관찰할 수 있습니다.',title:'엔진 기구학',cam:[0,.3,0,9.5,-.37,.26]},
    cooling:{visible:['engine','cooling','hvac'],selected:'waterpump',badge:'냉각계 · 19개 경로 · 워터아웃렛 · 오일쿨러',text:'서모스탯 개도를 바꾸어 주회로와 바이패스 흐름을 비교하고, 좌측 워터 아웃렛 매니폴드 연결을 확인합니다.',title:'냉각수 순환',cam:[0,.3,1,12,-.29,.34]},
    pump:{visible:['cooling'],selected:'wp_shaft',badge:'워터펌프 내부 · 임펠러·씰·베어링',text:'투시와 분해 보기를 함께 사용해 임펠러, 샤프트, 베어링, 메커니컬 씰을 확인합니다.',title:'워터펌프 구조',cam:[3,-.55,.75,3,1.15,.25]},
    thermostat:{visible:['cooling'],selected:'th_valve',badge:'서모스탯 내부 · 개도 조절',text:'개도 슬라이더에 따라 밸브와 스프링의 개념 위치가 변합니다.',title:'서모스탯 구조',cam:[-2.7,1.2,.7,3.8,-.7,.25]},
    turbo:{visible:['engine','intake','exhaust','electrical'],selected:'r11_turbo_bpv',badge:'Garrett GT1446 터보 · BPV · 인터쿨러 · 차지파이프',text:'배기가스 → 터빈 → 컴프레서 → BPV/부스트 솔레노이드 → 인터쿨러 → T-MAP → 스로틀 바디 경로를 살펴봅니다.',title:'과급과 흡배기',cam:[-.5,.4,-.1,12,-.72,.40]},
    drive:{visible:['engine','transmission','suspension','wheels','electrical'],selected:'r11_tehcm_module',badge:'6T40 Gen 2 · TCC · TEHCM · 차동 링기어 · 중간 구동축',text:'토크컨버터 록업 클러치, 스테이터, 유성기어, TEHCM, 차동기어 링기어와 우측 등속 중간 구동축을 확인합니다.',title:'6T40 동력 전달',cam:[-2,-.6,0,17,-.45,.22]},
    oil:{visible:['engine','lubrication'],selected:'r11_piston_oil_jets',badge:'윤활 · 오일펌프 · 오일쿨러 하우징 · 피스톤 오일제트',text:'오일팬 → 오일펌프 → 통합 오일쿨러/필터 → 메인 갤러리 → 피스톤 냉각 오일 제트 & CVVT OCV 경로를 확인합니다.',title:'윤활 경로',cam:[.2,-.25,0,10.5,-.37,.25]},
    ignition:{visible:['engine','ignition','intake'],selected:'r11_fuel_rail_dampener',badge:'점화순서 1–3–4–2 · 코일팩 부츠 · 연료레일 댐퍼',text:'주황색 연소 표시와 함께 4기통 코일팩 실리콘 부츠, 연료 레일 맥동 댐퍼와 인젝터 클립을 확인합니다.',title:'점화·연료분사',cam:[0,.56,0,10,-.42,.44]},
    hvacdetail:{visible:['hvac','electrical'],selected:'r9_blower_impeller',badge:'R11 · 공조 내부 · 블로워·플랩·열교환기',text:'투명 하우징 안의 블로워, 냉온 혼합 플랩, 열교환기, 액추에이터, 모드 캠과 배수관을 관찰합니다.',title:'공조 내부',cam:[-1.2,1,-6.4,9,-.38,.36]},
    suspension:{visible:['suspension','steering','brakes','wheels','electrical'],selected:'spring_FR',badge:'전륜 맥퍼슨 · C-EPS 중간 조향축 · 205/60R16 휠',text:'축거 2685mm, 윤거 전1545/후1560mm. 2단 유니버설 조인트 중간 조향축, 스태빌라이저 부싱, 벤틸레이티드 로터와 ABS 센서를 관찰합니다.',title:'전륜 서스펜션 상세',cam:[5.2,.3,0,17,-.70,.22]},
    chassis:{visible:['structure','suspension','steering','brakes','wheels','transmission','exhaust','fuel'],selected:'r11_watts_bellcrank',badge:'차체 하부 · 전후 현가 · Watts 링크 · 배기·연료',text:'Delta II 하부 골격, 전륜 맥퍼슨, 후륜 토션빔+Watts 링크, C-EPS 조향, 배기 및 연료 라인을 전체 조망합니다.',title:'차량 하부 구성',cam:[0,-1,-15,65,-.55,.30]},
    cabin:{visible:['structure','interior','hvac','steering','electrical'],selected:'r11_driver_airbag',badge:'좌핸들 실내 · 공조 · GM-LAN CAN-Bus · 안전장치',text:'운전석 스티어링 휠 에어백, BCM 7색 커넥터, CAN-Bus 백본, B필러 측면 충돌센서, 후석 리트랙터 배치를 확인합니다.',title:'실내 패키징',cam:[0,1.9,-16.8,29,Math.PI+.48,.76]},
    exterior:{visible:['body','wheels','electrical'],selected:'r11_grille_upper',badge:'2014 크루즈 외장 · 듀얼포트 그릴 · 4,605×1,790×1,475mm',text:'듀얼포트 상·하단 허니콤 그릴, 보타이 엠블럼, 안개등, 와이퍼, 4도어 외부 핸들, 트렁크 크롬 가니시와 샤크핀 안테나를 확인합니다.',title:'2014 크루즈 외장',cam:[0,1,-15,68,-.62,.28],showBody:true}
  };
  const m=modes[name];if(!m)return;
  state.mode=name;state.service='';state.serviceProgress=0;
  $('#serviceSelect').value='';$('#serviceProgress').value=0;$('#serviceCaption').textContent='조립체를 선택하세요';
  if(name==='bay'){state.hoodOpen=true;state.ghost=false;$('#ghostToggle').checked=false;}
  if(name==='full'||name==='exterior'){state.hoodOpen=false;state.showBody=true;$('#bodyToggle').checked=true;}
  else if(name==='bay'){state.showBody=true;$('#bodyToggle').checked=true;}
  else {state.showBody=false;$('#bodyToggle').checked=false;}
  $('#hoodBtn').textContent=state.hoodOpen?'본네트 닫기':'본네트 열기';
  state.hidden.clear();state.isolated=null;state.explode=0;
  $('#explodeSlider').value=0;$('#explodeValue').textContent='0%';
  state.visible=new Set(m.visible);
  state.target=m.cam.slice(0,3);state.dist=m.cam[3];state.az=m.cam[4];state.el=m.cam[5];
  document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===name));
  $('#stageBadge').innerHTML='<span class="pulse"></span> '+m.badge;
  $('#learnCard').innerHTML=`<span class="learn-no">R11</span><b>${m.title}</b><p>${m.text}</p>`;
  refreshToggles();setSelected(m.selected);updatePartList();
}

function setupTags(){
  const labels={
    block:['실린더 블록',[0,.2,-.45]],
    r11_cvvt_phaser_in:['CVVT 캠 페이저',[2.75,2.35,.42]],
    r11_flywheel_flexplate:['플라이휠·링기어',[-2.35,-1.1,0]],
    turbo:['GT1446 터보',[-.45,.75,-2]],
    radiator:['라디에이터',[0,.8,3.4]],
    gearbox:['6T40 6단 변속기',[-3.3,.35,0]],
    waterpump:['워터펌프',[2.9,-.5,.8]],
    oilpump:['오일펌프',[2.8,-.94,.34]],
    coilmodule:['점화 모듈',[0,2.95,0]],
    r11_watts_bellcrank:['Watts 링크 (Z-Link)',[0,-2.15,-25.7]],
    r11_exhaust_flexpipe:['배기 플렉스',[.25,-3.05,-4.85]]
  };
  const root=$('#tagLayer');
  for(const [id,[name,pos]] of Object.entries(labels)){
    let b=document.createElement('button');
    b.className='model-tag';b.textContent=name;b.onclick=()=>setSelected(id);
    b.dataset.id=id;b.dataset.pos=JSON.stringify(pos);root.appendChild(b);tagLinks.push(b);
  }
}

function updateTags(){
  for(const tag of tagLinks){
    const part=renderer.partById.get(tag.dataset.id);
    if(!part||!state.tags||['bay','full','chassis','cabin','exterior','biw'].includes(state.mode)||!partVisible(part)){tag.style.display='none';continue}
    const pos=JSON.parse(tag.dataset.pos);
    const offset=part.explode.map(v=>v*state.explode*.014);
    const proj=renderer.project(vec3.add(pos,offset));
    if(!proj){tag.style.display='none';continue}
    tag.style.display='block';tag.style.left=proj[0]+'px';tag.style.top=proj[1]+'px';
  }
}

function updateCooling(dt){
  if(!model)return;
  if(state.coolingPlaying)coolingRotorAngle+=dt*2*Math.PI;
  for(const p of coolParticles){if(!state.coolingPlaying||routeWeight(p.name)<.001)continue;p.t=(p.t+dt*.6*routeWeight(p.name)/pathSample(p.path,0).length)%1;p.pos=pathSample(p.path,p.t).pos}
  if(state.playing)for(const p of oilParticles){p.t=(p.t+dt*.65*state.speed/pathSample(p.path,0).length)%1;p.pos=pathSample(p.path,p.t).pos}
}

function updateCycle(){
  let deg=((state.angle*180/Math.PI-model.kinematics.firingOffset[state.selectedCylinder])%720+720)%720;
  let idx=Math.min(3,Math.floor(deg/180));
  const stages=['동력 행정','배기 행정','흡입 행정','압축 행정'];
  $('#strokeName').textContent=stages[idx];$('#strokeName').style.color=strokeColors[idx];
  $('#angleValue').textContent=Math.round(deg)+'°';
  $('#globalAngle').textContent=Math.round(state.angle*180/Math.PI%720)+'°';
  $('#crankSlider').value=state.angle*180/Math.PI%720;
  $('#cylinderInfo').textContent=(state.selectedCylinder+1)+'번 실린더 · 상대 위상';
  $('#strokeProgress').style.left=(deg/720*100)+'%';
}

function updateSlicePosition(){
  const pct=Number($('#sliceSlider').value)/100;
  const spans=[10,8,(['full','chassis','cabin','exterior','biw','underbody_lines'].includes(state.mode)?35:4.5)];
  state.cutPos=state.target[state.cutAxis]+pct*spans[state.cutAxis];
  $('#sliceValue').textContent=$('#sliceSlider').value+'%';
}

function wireEvents(){
  $('#serviceSelect').onchange=e=>enterService(e.target.value);
  $('#serviceProgress').oninput=e=>{state.serviceProgress=Number(e.target.value)/100;updateServiceCaption();};
  for(const [id,key,scale] of [['steerSlider','steer',1],['travelSlider','travel',1],['doorSlider','doorOpen',.01],['windowSlider','windowOpen',.01]])$('#'+id).oninput=e=>{state.motionDemo=false;$('#motionDemo').textContent='작동 시연';state[key]=Number(e.target.value)*scale;updateMotionLabels();};
  $('#motionDemo').onclick=()=>{state.motionDemo=!state.motionDemo;$('#motionDemo').textContent=state.motionDemo?'시연 정지':'작동 시연';};
  $('#wiperToggle').onclick=()=>{state.wiperOn=!state.wiperOn;if(!state.wiperOn)state.wiperAngle=0;$('#wiperToggle').textContent=state.wiperOn?'와이퍼 정지':'와이퍼 작동';};
  $('#motionReset').onclick=()=>{state.motionDemo=false;state.wiperOn=false;state.wiperAngle=0;state.steer=state.travel=state.doorOpen=state.windowOpen=0;$('#motionDemo').textContent='작동 시연';$('#wiperToggle').textContent='와이퍼 작동';updateMotionLabels();};
  $('#dimensionBtn').onclick=()=>{$('#dimensionCard').hidden=!$('#dimensionCard').hidden;};

  $('#hvacDetailBtn').onclick=()=>setMode('hvacdetail');
  $('#cabinDetailBtn').onclick=()=>{setMode('cabin');state.target=[0,1.8,-15.6];state.dist=25;state.az=Math.PI+.45;state.el=.85;};
  $('#suspensionViewBtn').onclick=()=>setMode('suspension');
  $('#driverViewBtn').onclick=()=>{setMode('cabin');state.target=[2.5,2.0,-8.6];state.dist=10.5;state.az=Math.PI;state.el=.14;setSelected('steering_wheel');};
  $('#cabinTopBtn').onclick=()=>{setMode('cabin');state.target=[0,1.5,-17];state.dist=27;state.az=Math.PI;state.el=1.48;};
  $('#cabinShellBtn').onclick=()=>{state.cabinCutaway=!state.cabinCutaway;$('#cabinShellBtn').textContent=state.cabinCutaway?'내장재 투시':'내장재 표시';if(state.mode!=='cabin')setMode('cabin');updatePartList();};
  $('#rearFold').oninput=e=>{state.rearFold=Number(e.target.value)/100;$('#rearFoldValue').textContent=e.target.value+'%';};

  const canvas=$('#glcanvas');let moved=false,last=[0,0];
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);state.drag=e.button===2?'pan':'orbit';moved=false;last=[e.clientX,e.clientY];canvas.classList.add('dragging')});
  canvas.addEventListener('pointermove',e=>{if(!state.drag)return;const dx=e.clientX-last[0],dy=e.clientY-last[1];if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
    if(state.drag==='orbit'){state.az-=dx*.007;state.el=clamp(state.el+dy*.007,-1.3,1.37)}
    else{const view=renderer.eye,t=state.target,fwd=vec3.norm(vec3.sub(t,view)),right=vec3.norm(vec3.cross(fwd,[0,1,0])),up=vec3.cross(right,fwd);const scale=state.dist*.0012;state.target=state.target.map((v,i)=>v+right[i]*(-dx*scale)+up[i]*(dy*scale))}
    last=[e.clientX,e.clientY];});
  canvas.addEventListener('pointerup',e=>{if(!moved&&e.button===0){const p=renderer.pick(e.clientX,e.clientY);if(p)setSelected(p.id)}state.drag=null;canvas.classList.remove('dragging')});
  canvas.addEventListener('pointercancel',()=>{state.drag=null;canvas.classList.remove('dragging')});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{e.preventDefault();state.dist=clamp(state.dist*Math.exp(e.deltaY*.001),1.2,180)},{passive:false});

  $('#playBtn').onclick=()=>{state.playing=!state.playing;$('#playBtn').textContent=state.playing?'Ⅱ':'▶'};
  $('#speedSlider').oninput=e=>{state.speed=e.target.value/100;$('#speedValue').textContent=state.speed.toFixed(1)+'×'};
  $('#explodeSlider').oninput=e=>{state.explode=Number(e.target.value);$('#explodeValue').textContent=state.explode+'%'};
  $('#resetAnimBtn').onclick=()=>{state.angle=0;state.playing=false;$('#playBtn').textContent='▶';updateCycle()};
  $('#stepBtn').onclick=()=>{state.angle+=rad(30);state.playing=false;$('#playBtn').textContent='▶';updateCycle()};
  $('#ghostToggle').onchange=e=>state.ghost=e.target.checked;
  $('#hoodBtn').onclick=()=>{state.hoodOpen=!state.hoodOpen;$('#hoodBtn').textContent=state.hoodOpen?'본네트 닫기':'본네트 열기';};
  $('#focusPartBtn').onclick=()=>focusPart(state.selected);
  $('#bodyToggle').onchange=e=>{state.showBody=e.target.checked;updatePartList()};
  $('#crankSlider').oninput=e=>{state.angle=rad(Number(e.target.value));state.playing=false;$('#playBtn').textContent='▶';updateCycle()};
  $('#openingSlider').oninput=e=>{state.opening=Number(e.target.value)/100;$('#openingValue').textContent=e.target.value+'%'};
  $('#coolingPlay').onclick=()=>{state.coolingPlaying=!state.coolingPlaying;$('#coolingPlay').textContent=state.coolingPlaying?'냉각 순환 정지':'냉각 순환 재생'};
  $('#hidePart').onclick=()=>{state.hidden.add(state.selected);updatePartList()};
  $('#isolatePart').onclick=()=>{state.isolated=state.selected;updatePartList()};
  $('#restoreParts').onclick=()=>{state.hidden.clear();state.isolated=null;updatePartList()};
  $('#flowToggle').onchange=e=>state.flow=e.target.checked;
  $('#oilToggle').onchange=e=>state.oilFlow=e.target.checked;
  $('#sectionToggle').onchange=e=>{state.section=e.target.checked;updateSlicePosition()};
  $('#sliceSlider').oninput=()=>updateSlicePosition();
  document.querySelectorAll('.axis-pill').forEach(btn=>btn.onclick=()=>{state.cutAxis=Number(btn.dataset.axis);document.querySelectorAll('.axis-pill').forEach(b=>b.classList.toggle('active',b===btn));updateSlicePosition();});
  document.querySelectorAll('[data-cylinder]').forEach(btn=>btn.onclick=()=>{state.selectedCylinder=Number(btn.dataset.cylinder)-1;document.querySelectorAll('[data-cylinder]').forEach(b=>b.classList.toggle('active',b===btn));setSelected('piston'+btn.dataset.cylinder);updateCycle()});
  $('#tagsToggle').onchange=e=>{state.tags=e.target.checked;updateTags()};
  $('#searchParts').oninput=updatePartList;
  $('#allSystemsBtn').onclick=()=>{state.visible=new Set(Object.keys(sysColors));refreshToggles();updatePartList()};
  $('#resetViewBtn').onclick=()=>setMode(state.mode);
  $('#topViewBtn').onclick=()=>{state.az=0;state.el=1.35};
  document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
  document.querySelectorAll('.paint-dot').forEach(b=>b.onclick=()=>{renderer?.setPaint(b.dataset.paint);document.querySelectorAll('.paint-dot').forEach(x=>x.classList.toggle('active',x===b));});
  $('#helpBtn').onclick=()=>$('#helpDialog').showModal();$('#closeHelp').onclick=$('#okHelp').onclick=()=>$('#helpDialog').close();
  window.addEventListener('keydown',e=>{
    if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;
    if(e.code==='Space'){e.preventDefault();$('#playBtn').click()}
    else if(e.code==='KeyR')$('#resetViewBtn').click();
    else if(e.code==='KeyF')focusPart(state.selected);
  });
}

function updateMotionLabels(){for(const [id,key,scale,suffix] of [['steer','steer',1,'°'],['travel','travel',1,'mm'],['door','doorOpen',100,'%'],['window','windowOpen',100,'%']]){$('#'+id+'Slider').value=state[key]*scale;$('#'+id+'Readout').textContent=Math.round(state[key]*scale)+suffix;}}
function updateServiceCaption(){const s=SERVICES[state.service];$('#serviceCaption').textContent=s?(state.serviceProgress===0?'조립 상태':s.steps[Math.min(3,Math.floor(state.serviceProgress*4))]+' · '+Math.round(state.serviceProgress*100)+'%'):'조립체를 선택하세요';}
function enterService(key){
  const s=SERVICES[key];if(!s){setMode(state.mode);return;}
  setMode(s.mode);state.service=key;state.serviceProgress=0;
  $('#serviceSelect').value=key;state.target=s.camera.slice(0,3);[state.dist,state.az,state.el]=s.camera.slice(3);
  state.tags=false;$('#tagsToggle').checked=false;state.ghost=true;$('#ghostToggle').checked=true;
  state.steer=state.travel=state.doorOpen=state.windowOpen=0;state.motionDemo=false;$('#motionDemo').textContent='작동 시연';
  updateMotionLabels();
  $('#stageBadge').textContent='R11 정비 분해 · '+s.label;
  $('#learnCard').innerHTML='<b>'+s.label+'</b><p>'+s.steps.map((v,i)=>(i+1)+'. '+v).join(' → ')+'</p><small>조립 관계를 설명하는 역설계 분해 보기입니다. 실차 정비 지침을 대체하지 않습니다.</small>';
  updateServiceCaption();updatePartList();
}

function animate(timestamp){
  if(!renderer)return;
  const dt=Math.max(0,Math.min(.055,(timestamp-lastTime)/1000||0));lastTime=timestamp;
  if(state.playing)state.angle=(state.angle+dt*1.36*state.speed)%(Math.PI*4);
  if(state.motionDemo){
    state.motionTime+=dt;const t=state.motionTime;
    state.steer=Math.sin(t*.8)*28;
    state.travel=Math.sin(t*1.5)*35;
    state.doorOpen=(1-Math.cos(t*.5))*.5;
    state.windowOpen=(1-Math.cos(t*.65))*.5;
    updateMotionLabels();
  }
  if(state.wiperOn){
    state.wiperTime+=dt*3.2;
    state.wiperAngle=(1-Math.cos(state.wiperTime))*.42;
  }
  updateCooling(dt);renderer.render();updateTags();updateCycle();
  requestAnimationFrame(animate);
}

async function boot(){
  try{
    model=await loadR4();
    renderer=new WebGLViewer($('#glcanvas'));
    renderer.upload(model);
    renderer.setupParticles();
    createToggles();setupTags();wireEvents();
    const params=new URLSearchParams(location.search);
    const reqView=params.get('view');
    const reqPart=params.get('part');
    const validViews=['full','bay','overview','internals','cooling','pump','thermostat','turbo','oil','ignition','drive','chassis','cabin','exterior','suspension','hvacdetail','powertrain_r11','rear_suspension','brake_detail','underbody_lines','biw'];
    let initialView=validViews.includes(reqView)?reqView:'full';
    if(!reqView&&reqPart&&renderer.partById.has(reqPart)){
      const tp=renderer.partById.get(reqPart);
      if(['engine','intake','ignition','cooling','lubrication','transmission'].includes(tp.system)) initialView='powertrain_r11';
      else if(tp.system==='brakes'||/abs_/.test(tp.id)) initialView='brake_detail';
      else if(tp.system==='suspension'&&tp.bounds[0][2]<-19) initialView='rear_suspension';
      else if(tp.system==='suspension'||tp.system==='steering') initialView='suspension';
      else if(['exhaust','fuel'].includes(tp.system)) initialView='underbody_lines';
      else if(tp.system==='structure') initialView='biw';
      else if(['interior','hvac'].includes(tp.system)) initialView='cabin';
      else if(tp.system==='body') initialView='exterior';
      else initialView='overview';
    }
    setMode(initialView);
    if(reqPart&&renderer.partById.has(reqPart)){
      const targetPart=renderer.partById.get(reqPart);
      state.visible.add(targetPart.system);
      if(targetPart.system==='body'){state.showBody=true;$('#bodyToggle').checked=true;}
      refreshToggles();
      setSelected(reqPart);
      focusPart(reqPart);
    }
    $('#partCount').textContent=renderer.parts.length+' OBJECTS · R11';
    $('#gpuStatus').textContent='R11 · WEBGL 2';
    lastTime=performance.now();
    requestAnimationFrame(animate);
  }catch(e){
    console.error(e);
    $('#errorLayer').hidden=false;
    $('#errorMessage').textContent=e.message+' · 로컬 HTTP 서버(python3 -m http.server)를 통해 열어주세요.';
    $('#gpuStatus').textContent='렌더러 오류';
  }
}
boot();
