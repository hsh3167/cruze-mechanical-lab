import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseGLB} from './glb-loader.js';
import {motionDescriptor,serviceOffset,SERVICES as R10_SERVICES,doorPivot} from './refinement-r10.js';
import {motionDescriptorR11,serviceOffsetR11,R11_SERVICES,WATTS_PIVOT} from './reverse-r11.js';
import {motionMatrix,operationMatrix,point,translation,multiply} from './motion-matrix.js';
import {SCALE} from './chassis-r8.js';

export function loadMotionPartsR11(){
  const b=readFileSync(new URL('cruze-full-r11.glb',import.meta.url));
  return parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)).parts.map(p=>({
    ...p,
    positions:Float32Array.from(p.positions,v=>v*1000/SCALE.mmPerUnit),
    bounds:p.bounds.map(v=>v.map(x=>x*1000/SCALE.mmPerUnit))
  }));
}

export function auditMotionR11(parts){
  let poses=0,vertices=0,maxAnchorErrorMM=0;
  const failures=[],groups=[];
  const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))*SCALE.mmPerUnit;
  function check(condition,message){if(!condition&&failures.length<50)failures.push(message);}
  function anchor(a,b,label){const error=distance(a,b);maxAnchorErrorMM=Math.max(maxAnchorErrorMM,error);check(error<.01,label+' anchor drift '+error+'mm');}

  const road=[];for(let steer=-30;steer<=30;steer+=5)for(let travel=-40;travel<=40;travel+=10)road.push({steer,travel});
  const doors=[];for(let d=0;d<=10;d++)for(let w=0;w<=10;w++)doors.push({doorOpen:d/10,windowOpen:w/10});
  const wipers=[];for(let k=0;k<=10;k++)wipers.push({wiperAngle:k/10*.84});
  const services=[];for(const service of Object.keys(R11_SERVICES))for(let step=0;step<=16;step++)services.push({service,serviceProgress:step/16});

  const buckets=[
    ['steering-suspension-watts',road,p=>p.meta.wheelTag||p.meta.link||p.meta.r11WattsBellcrank||p.meta.r11WattsLink||p.meta.r11RearAxle||p.meta.r11SteerWheel||/^steering_(wheel|center)$/.test(p.id)],
    ['doors-windows-beams',doors,p=>p.meta.doorAssembly],
    ['wipers',wipers,p=>p.meta.r11Wiper],
    ['service-stages-6',services,p=>p.meta.service]
  ];

  for(const [name,states,filter] of buckets){
    let groupPoses=0;
    const matched=parts.filter(filter);
    for(const state of states){
      for(const p of matched){
        if(state.service&&state.service!==p.meta.service)continue;
        const ops10=motionDescriptor(p,state);
        const ops11=motionDescriptorR11(p,state);
        const ops=[...ops10,...ops11];
        const svc=state.service?(R10_SERVICES[state.service]?serviceOffset(p,state.service,state.serviceProgress||0):serviceOffsetR11(p,state.service,state.serviceProgress||0)):[0,0,0];
        const matrix=multiply(translation(svc),motionMatrix(ops11,motionMatrix(ops10)));
        check(Array.from(matrix).every(Number.isFinite),name+' '+p.id+' matrix');
        const m=matrix,det=m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);
        check(det>1e-6,name+' '+p.id+' inverted/singular pose');
        for(let i=0;i<p.positions.length;i+=3){
          const q=point(matrix,p.positions.subarray(i,i+3));
          check(q.every(Number.isFinite),name+' '+p.id+' vertex');
          vertices++;
        }
        for(const op of ops){
          const transform=operationMatrix(op);
          if(op.kind==='link'){
            anchor(point(transform,op.from),op.from,p.id+' inboard');
            anchor(point(transform,op.to),op.target,p.id+' outboard');
          }
          if(op.kind==='scaleY') anchor(point(transform,op.pivot),op.pivot,p.id+' top');
        }
        if(p.meta.doorAssembly){
          const pivot=doorPivot(p.meta.doorAssembly);
          anchor(point(motionMatrix(ops10.filter(op=>op.kind==='rotateY')),pivot),pivot,p.id+' hinge');
        }
        if(p.meta.r11WattsBellcrank){
          const expected=[WATTS_PIVOT[0],WATTS_PIVOT[1]+(state.travel||0)/SCALE.mmPerUnit,WATTS_PIVOT[2]];
          anchor(point(motionMatrix(ops11),WATTS_PIVOT),expected,p.id+' watts pivot');
        }
        if(p.meta.r11Wiper){
          anchor(point(motionMatrix(ops11),p.meta.r11Wiper.pivot),p.meta.r11Wiper.pivot,p.id+' wiper pivot');
        }
        poses++;groupPoses++;
      }
    }
    groups.push({name,states:states.length,parts:matched.length,partPoses:groupPoses});
  }

  return {
    revision:'R11',
    method:'Sampled rendered Float32 affine transforms and every vertex across R11 steering, suspension, Watts linkage, 4 doors/beams/handles, wipers, and 6 four-stage service presets',
    groups,
    partPoses:poses,
    transformedVertices:vertices,
    maxAnchorErrorMM,
    toleranceMM:.01,
    passed:failures.length===0,
    failures
  };
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const report=auditMotionR11(loadMotionPartsR11());
  writeFileSync(new URL('motion-audit-r11.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  if(!report.passed)process.exitCode=1;
}
