import {Mesh} from './engine-bay.js';
import {SCALE} from './chassis-r8.js';
import {DIMENSIONS,SERVICES as R10_SERVICES,materialFor as materialForR10,rotateYPoint} from './refinement-r10.js';
import {applyCruze2014Exterior} from './body-cruze-2014.js';

export const R11_DIMENSIONS={
  ...DIMENSIONS,
  platform:'GM Delta II (J300)',
  engineCode:'ECOTEC 1.4L Turbo (LUJ / LUV, 1362cc, DOHC 16V Dual-CVVT)',
  transmissionCode:'GM 6T40 Gen 2 (6-Speed Automatic Transaxle)',
  frontSuspension:'MacPherson Strut + L-Arm + Hollow Anti-Roll Bar + Hydro-Subframe',
  rearSuspension:'Compound Crank Torsion Beam + Z-Link (Watts Linkage)',
  steeringType:'C-EPS (Column-Mounted Electric Power Steering, Rack & Pinion)',
  brakesType:'4-Wheel Disc (Front Ventilated Ø276mm / Rear Solid Ø268mm, 4-Ch ABS/ESC)'
};

export const R11_SERVICES={
  ...R10_SERVICES,
  rear_susp:{
    label:'후륜 현가 · 와츠 링크 · 리어 브레이크',
    mode:'rear_suspension',
    camera:[0,-1.2,-25.8,21,-.42,.26],
    steps:['휠·타이어','캘리퍼·패드·디스크·허브','와츠 링크·쇼크·스프링','토션빔·트레일링암·부싱']
  },
  exhaust_fuel:{
    label:'배기 · 촉매 · 열차폐 · 연료·EVAP',
    mode:'underbody_lines',
    camera:[0,-2.0,-18.0,42,-.58,.32],
    steps:['알루미늄 방열판·행거','머플러·레조네이터·촉매','다운파이프·플렉스·O2 센서','연료탱크·스트랩·캐니스터']
  }
};

export const WATTS_PIVOT=[0,-2.15,-25.60];

export const R11_SYSTEM_SPECS=[
  {id:'powertrain',name:'ECOTEC 1.4T (LUJ/LUV) 파워트레인',subsystem:'engine / intake / lubrication / cooling / ignition',summary:'Dual-CVVT 캠 페이저, OCV 솔레노이드, 전면 타이밍 케이스, 플라이휠·링기어, 피스톤 오일 제트, Garrett GT1446 바이패스/부스트 솔레노이드, 4점 유압·토크 마운트'},
  {id:'transaxle',name:'GM 6T40 Gen 2 자동변속기',subsystem:'transmission',summary:'토크컨버터 록업 클러치(TCC)·스테이터, TEHCM 전자유압 제어모듈, 입·출력 속도센서, 차동 링기어·스파이더 기어, 우측 중간 구동축·캐리어 베어링, 라디에이터 ATF 쿨러 라인'},
  {id:'rear_watts',name:'Delta II 후륜 토션빔 + Watts 링크 (Z-Link)',subsystem:'suspension',summary:'중앙 벨크랭크 피벗, 좌·우 횡방향 와츠 로드(현가 스트로크 연동), 차체 사이드 브래킷, 트레일링암 하이드로 부싱, 리어 허브 플랜지·범프스톱'},
  {id:'brakes_abs',name:'4륜 디스크 브레이크 · ABS/ESC',subsystem:'brakes / electrical',summary:'전륜 벤틸레이티드 로터 냉각 베인, 4코너 캘리퍼 캐리어·슬라이드 핀·브레이크 패드·블리더, 48치 ABS 톤링 및 홀센서 4개, 하부 브레이크 파이프 분배 클립'},
  {id:'front_steer',name:'전륜 맥퍼슨 · 서브프레임 · C-EPS 조향',subsystem:'suspension / steering',summary:'서브프레임 4점 하이드로 마운트, 스태빌라이저 D-부싱·엔드링크 볼스터드, 2단 유니버설 조인트 중간 조향축, 피니언 토크센서 하우징, C-EPS 제어기'},
  {id:'exhaust_fuel',name:'배기 · 촉매 · 열차폐 · 연료/EVAP',subsystem:'exhaust / fuel',summary:'V-밴드 클램프, 주름 플렉스 파이프, 전·후단 산소센서(HO2S 1/2), 5점 방진 행거, 촉매·머플러 엠보싱 방열판, 연료탱크 스틸 스트랩·FTP 센서·하부 연료/증발 하드라인'},
  {id:'biw_crash',name:'GM Delta II BIW 충돌 안전 골격',subsystem:'structure',summary:'전·후방 크래시 박스, 보행자 하부 임팩트 빔, 루프 크로스 보우 3열·캔트레일, 4도어 보론강 사이드 임팩트 빔(도어 연동), B필러 1500MPa 보강재, 플로어 크로스 브레이스'},
  {id:'exterior_id',name:'2014 크루즈 외장 아이덴티티 (4605×1790×1475mm)',subsystem:'body',summary:'쉐보레 듀얼포트 상·하단 허니콤 그릴·보타이 엠블럼, 안개등 베젤, 하부 에어댐, 전방 와이퍼 암·블레이드(와이퍼 연동), 4도어 외부 핸들(도어 연동), 샤크핀 안테나·트렁크 크롬 가니시·CHMSL'},
  {id:'can_safety',name:'전장 · GM-LAN CAN-Bus · 안전장치',subsystem:'electrical / interior',summary:'배터리 전류(SOC) 홀센서, 메가퓨즈 분배 블록, 발전기 오버러닝 풀리, GM-LAN CAN-Bus 백본 하니스, BCM 멀티 커넥터, 외기온도/후드 스위치, 운전석 에어백(조향 연동)·측면 충돌센서·후석 리트랙터'}
];

class R11Mesh extends Mesh {
  gear(c,rInner,rOuter,thickness,teeth,axis=0){
    const n=Math.max(12,teeth);
    this.cyl(c,rInner,thickness,axis,Math.min(48,n*2));
    const toothLen=Math.max(.025,rOuter-rInner);
    const toothW=Math.max(.025,(2*Math.PI*rInner/n)*.42);
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      const rMid=rInner+toothLen*.45;
      if(axis===0) this.box([c[0],c[1]+rMid*Math.cos(a),c[2]+rMid*Math.sin(a)],[thickness*.92,toothW,toothW]);
      else if(axis===1) this.box([c[0]+rMid*Math.cos(a),c[1],c[2]+rMid*Math.sin(a)],[toothW,thickness*.92,toothW]);
      else this.box([c[0]+rMid*Math.cos(a),c[1]+rMid*Math.sin(a),c[2]],[toothW,toothW,thickness*.92]);
    }
    return this;
  }
  hexBolt(c,r,h,axis=1){
    this.cyl(c,r,h,axis,6);
    const head=c.slice();
    head[axis]+=h*.42;
    this.cyl(head,r*1.45,h*.28,axis,6);
    return this;
  }
  bellows(p0,p1,r,waves=10){
    for(let i=0;i<waves;i++){
      const t=(i+.5)/waves;
      const q=p0.map((v,j)=>v+(p1[j]-v)*t);
      const d=p1.map((v,j)=>Math.abs(v-p0[j]));
      const axis=d[0]>=d[1]&&d[0]>=d[2]?0:d[1]>=d[2]?1:2;
      this.ring(q,r+(i%2?.025:-.015),.03,axis);
    }
    return this.tube([p0,p1],r*.78,16);
  }
  revolveX(c,profile,segments=48){
    const start=this.p.length/3;
    for(const [x,r] of profile){
      for(let j=0;j<segments;j++){
        const a=j/segments*Math.PI*2;
        this.p.push(c[0]+x,c[1]+r*Math.cos(a),c[2]+r*Math.sin(a));
      }
    }
    for(let k=0;k<profile.length-1;k++){
      for(let j=0;j<segments;j++){
        const a=start+k*segments+j,b=start+k*segments+(j+1)%segments;
        this.i.push(a,b,b+segments,a,b+segments,a+segments);
      }
    }
    return this;
  }
}

export function materialForR11(p){
  const id=p.id||'';
  if(p.meta?.materialOverride) return p.meta.materialOverride;
  if(/bowtie|chrome|garnish|tailpipe_tip/.test(id)) return {roughness:.16,metallic:.92,specular:.82};
  if(/foglamp|projector|chmsl/.test(id)) return {roughness:.14,metallic:.12,specular:.72};
  if(/heatshield/.test(id)) return {roughness:.36,metallic:.82,specular:.58};
  if(/brake_pads/.test(id)) return {roughness:.88,metallic:.15,specular:.10};
  if(/watts|crashbox|beam|reinf|subframe|straps|flexpipe|vband|flange|flywheel|cvvt|diff_ring|vanes|carrier|bleeder|tone_ring|ishaft|pinion|ocv|oil_cooler|toc_lines|hardlines/.test(id)) return {roughness:.30,metallic:.80,specular:.58};
  if(/bushing|coupler|hanger|wiper|mount|chin_spoiler|grille/.test(id)) return {roughness:.89,metallic:.02,specular:.08};
  if(/can_backbone|bcm|sensor|solenoid|tehcm|eps_ecu|airbag|retractor|bpv|maf|map|switch|megafuse/.test(id)) return {roughness:.58,metallic:.14,specular:.22};
  return materialForR10(p);
}

const center=p=>p.bounds[0].map((v,i)=>(v+p.bounds[1][i])/2);

function serviceGroupForR11(p){
  const id=p.id, c=center(p);
  if(p.meta?.service) return [p.meta.service, p.meta.serviceStage??0];
  // Rear suspension & brake service preset
  if(c[2]<-20 && ['wheels','brakes','suspension'].includes(p.system) && (/RL|RR|rear_torsion|trailingarm|rearshock|watts|rear_beam/.test(id))){
    if(/tire|rim|spoke|lug|tread|valve/.test(id)) return ['rear_susp',0];
    if(/disc|caliper|pad|bleeder|hub|tone_ring|abs_sensor|wheelbearing/.test(id)) return ['rear_susp',1];
    if(/watts|rearshock|spring|rear_seats|rear_mount|bumpstop/.test(id)) return ['rear_susp',2];
    return ['rear_susp',3];
  }
  // Exhaust & fuel service preset
  if(['exhaust','fuel'].includes(p.system) || /heatshield_cat|heatshield_muffler|o2_/.test(id)){
    if(/heatshield|hanger/.test(id)) return ['exhaust_fuel',0];
    if(/muffler|resonator|catalyst|underbody_exhaust|tailpipe|flange_mid/.test(id)) return ['exhaust_fuel',1];
    if(/downpipe|flexpipe|vband|o2_/.test(id)) return ['exhaust_fuel',2];
    return ['exhaust_fuel',3];
  }
  // Map relevant R11 parts into existing 4 R10 service presets
  if(c[2]>-4 && ['brakes','suspension','steering','electrical'].includes(p.system) && /_(FL|FR)$/.test(id) && /r11_/.test(id)){
    if(/disc_vanes|caliper_carrier|brake_pads|caliper_bleeder|abs_tone_ring|abs_sensor/.test(id)) return ['front',1];
    return ['front',3];
  }
  if(p.meta?.doorAssembly==='front:1' && /r11_/.test(id)) return ['door',3];
  if(/r11_(cvvt|ocv|timing_cover|flywheel|rear_main|piston_oil|oil_cooler|turbo_bpv|boost_solenoid|wastegate_rod|intake_runners|fuel_rail_dampener|coil_bolts|coolant_outlet)/.test(id)){
    if(/coil_bolts|ocv|boost_solenoid|maf|map/.test(id)) return ['engine',0];
    if(/timing_cover|cvvt|turbo_bpv|wastegate_rod|intake_runners|fuel_rail_dampener|coolant_outlet/.test(id)) return ['engine',1];
    if(/piston_oil|oil_cooler/.test(id)) return ['engine',2];
    return ['engine',3];
  }
  return null;
}

export function upgradeR11(parts){
  const added=[], connections=[], groups={};
  const next=parts.map(p=>({...p,meta:{...p.meta}}));
  const U=SCALE.mmPerUnit;
  const xFront=1545/U/2, xRear=1560/U/2;

  const C={
    alu:'#b6c4ce', castAlu:'#96a8b5', iron:'#5d6c77', steel:'#7d8f9d',
    boron:'#c27c53', chrome:'#dce5ea', gold:'#d9ad4f', copper:'#c48052',
    dark:'#202932', rubber:'#29323b', plastic:'#323f4b', pad:'#4c5560',
    red:'#b84b44', blue:'#418bb0', yellow:'#d8b34c', green:'#4fa37f',
    lens:'#89bcd1', amber:'#d98f3a', stainless:'#aebbc4'
  };

  function add(id,name,system,r11Group,color,fn,opts={}){
    const m=new R11Mesh();
    fn(m);
    const {
      description='',
      materialSpec='자동차용 합금·폴리머',
      oemRef='GM J300 / 2014 Cruze 1.4T 참고 사양',
      matingParts=[],
      fastening='볼트·클립 체결',
      ghost=false,
      opacity=1,
      explode=[0,.7,0],
      meta={}
    }=opts;
    const p={
      id:'r11_'+id,
      name,
      system,
      category:'R11 역설계 · '+r11Group,
      color,
      opacity:ghost?.22:opacity,
      ghost,
      explode,
      anim:{kind:'world'},
      description:(description||name+'의 구조와 체결 관계를 역설계한 상세 형상입니다.')+' [재질: '+materialSpec+' · 체결: '+fastening+']',
      meta:{
        source:'r11-reverse',
        r11Group,
        materialSpec,
        oemRef,
        matingParts,
        fastening,
        ...meta
      },
      ...m.finish()
    };
    added.push(p);
    groups[r11Group]=(groups[r11Group]||0)+1;
    return p;
  }

  // =========================================================================
  // 1. ECOTEC 1.4L TURBO (LUJ/LUV) POWERTRAIN & MOUNTS
  // =========================================================================
  const G_ENG='ECOTEC 1.4T (LUJ/LUV)';
  add('cvvt_phaser_in','흡기 CVVT 캠 페이저 (유압 가변밸브)','engine',G_ENG,C.steel,m=>{
    m.cyl([2.72,2.16,.42],.39,.18,0,36).cyl([2.83,2.16,.42],.16,.08,0,6);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;m.box([2.78,2.16+.26*Math.cos(a),.42+.26*Math.sin(a)],[.09,.07,.07]);}
  },{
    description:'흡기 캠축 선단 유압 베인식 연속 가변 밸브 타이밍(CVVT) 액추에이터입니다. 엔진 회전 시 캠축과 1/2 속도로 동기 회전합니다.',
    materialSpec:'소결 합금강 + 알루미늄 로터 하우징',
    oemRef:'GM 55568386 (LUJ/LUV Intake Camshaft Phaser 참고)',
    matingParts:['cam_in','intake_sprocket','r11_ocv_intake'],
    fastening:'센터 토크투일드(TTY) 볼트 체결',
    meta:{motion:'cam',pivot:[0,2.16,.42],engineBay:true}
  });

  add('cvvt_phaser_ex','배기 CVVT 캠 페이저 (유압 가변밸브)','engine',G_ENG,C.steel,m=>{
    m.cyl([2.72,2.16,-.42],.39,.18,0,36).cyl([2.83,2.16,-.42],.16,.08,0,6);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;m.box([2.78,2.16+.26*Math.cos(a),-.42+.26*Math.sin(a)],[.09,.07,.07]);}
  },{
    description:'배기 캠축 선단 유압 베인식 CVVT 액추에이터입니다. 오버랩 제어로 터보 스풀과 배기가스 저감을 최적화합니다.',
    materialSpec:'소결 합금강 + 알루미늄 로터 하우징',
    oemRef:'GM 55567048 (LUJ/LUV Exhaust Camshaft Phaser 참고)',
    matingParts:['cam_ex','exhaust_sprocket','r11_ocv_exhaust'],
    fastening:'센터 TTY 볼트 체결',
    meta:{motion:'cam',pivot:[0,2.16,-.42],engineBay:true}
  });

  add('ocv_intake','흡기 CVVT 오일 컨트롤 밸브 (OCV)','lubrication',G_ENG,C.alu,m=>{
    m.cyl([2.42,1.94,.78],.11,.36,2,20).box([2.42,1.94,1.02],[.24,.22,.22]).hexBolt([2.55,1.94,.90],.045,.08,2);
  },{
    description:'ECU PWM 신호로 흡기 CVVT 페이저의 진각/지각 유압 통로를 제어하는 비례 솔레노이드 밸브입니다.',
    materialSpec:'양극산화 알루미늄 스풀 + PA66 커넥터',
    oemRef:'GM 55562223 (VVT Solenoid Actuator 참고)',
    matingParts:['head','r11_cvvt_phaser_in'],
    fastening:'M6 플랜지 볼트 1개 + O-링 실링',
    meta:{engineBay:true}
  });

  add('ocv_exhaust','배기 CVVT 오일 컨트롤 밸브 (OCV)','lubrication',G_ENG,C.alu,m=>{
    m.cyl([2.42,1.94,-.78],.11,.36,2,20).box([2.42,1.94,-1.02],[.24,.22,.22]).hexBolt([2.55,1.94,-.90],.045,.08,2);
  },{
    description:'배기 캠 페이저로 공급되는 엔진오일 압력을 제어하는 배기측 VVT 솔레노이드입니다.',
    materialSpec:'양극산화 알루미늄 스풀 + PA66 커넥터',
    oemRef:'GM 55562223 (VVT Solenoid Actuator 참고)',
    matingParts:['head','r11_cvvt_phaser_ex'],
    fastening:'M6 플랜지 볼트 1개 + O-링 실링',
    meta:{engineBay:true}
  });

  add('timing_cover','전면 알루미늄 타이밍 체인 케이스','engine',G_ENG,C.castAlu,m=>{
    m.box([2.88,.68,0],[.18,3.62,1.92]);
    for(const z of [-.75,-.25,.25,.75]) m.box([2.98,.75,z],[.06,3.3,.07]);
    m.ring([2.96,-.86,0],.34,.06,0);
    for(const [y,z] of [[2.35,-.85],[2.35,.85],[1.1,-.88],[1.1,.88],[-.1,-.88],[-.1,.88],[-1.0,-.85],[-1.0,.85]]) m.hexBolt([2.99,y,z],.045,.07,0);
  },{
    description:'타이밍 체인·가이드·CVVT 페이저·오일펌프를 밀폐하는 다이캐스트 알루미늄 전면 커버입니다. 외장 투시 모드에서 내부 체인을 관찰할 수 있습니다.',
    materialSpec:'AlSi9Cu3 다이캐스트 알루미늄',
    oemRef:'GM 25199424 (Front Timing Chain Cover 참고)',
    matingParts:['block','head','oilpan','crankpulley','oilpump'],
    fastening:'M6/M8 둘레 플랜지 볼트 15개 + 다층 스틸 가스켓',
    ghost:true,
    explode:[2.6,0,0],
    meta:{engineBay:true,r11GhostCase:true}
  });

  add('flywheel_flexplate','플라이휠 · 드라이브 플레이트 & 스타터 링기어','engine',G_ENG,C.steel,m=>{
    m.gear([-2.32,-.86,0],1.06,1.18,.11,40,0);
    m.cyl([-2.32,-.86,0],.34,.18,0,24);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;m.hexBolt([-2.38,-.86+.23*Math.cos(a),.23*Math.sin(a)],.04,.07,0);}
  },{
    description:'크랭크축 후단과 6T40 토크컨버터를 체결하는 드라이브 플레이트와 외주 스타터 링기어입니다. 시동 시 스타터 피니언과 치합하며 크랭크축과 동기 회전합니다.',
    materialSpec:'S45C 고주파 열처리 탄소강',
    oemRef:'GM 55565003 (Automatic Transmission Flexplate 참고)',
    matingParts:['crank','converter','r9_starter'],
    fastening:'크랭크 플랜지 볼트 6개 + 컨버터 러그 볼트 3개',
    explode:[-1.8,0,0],
    meta:{motion:'crank',engineBay:true}
  });

  add('rear_main_seal','크랭크축 리어 메인 오일 씰 리테이너','lubrication',G_ENG,C.alu,m=>{
    m.box([-2.24,-.86,0],[.10,1.08,1.12]).ring([-2.28,-.86,0],.36,.05,0);
    for(const [y,z] of [[-.4,-.45],[-.4,.45],[-1.3,-.45],[-1.3,.45]]) m.hexBolt([-2.30,y,z],.04,.06,0);
  },{
    description:'엔진 블록 후단 크랭크축 관통부의 오일 누유를 차단하는 PTFE 립 씰 일체형 알루미늄 리테이너입니다.',
    materialSpec:'ADC12 알루미늄 + PTFE 리버스 헬릭스 립',
    oemRef:'GM 55574777 (Rear Crankshaft Oil Seal 참고)',
    matingParts:['block','crank','r11_flywheel_flexplate'],
    fastening:'M6 볼트 6개 체결'
  });

  add('piston_oil_jets','피스톤 냉각 오일 제트 노즐 (4기통)','lubrication',G_ENG,C.copper,m=>{
    for(const x of [-1.5,-.5,.5,1.5]){
      m.box([x,-.42,.44],[.16,.12,.16]).tube([[x,-.42,.38],[x,-.12,.14]],.032,10);
    }
  },{
    description:'터보 과급 엔진의 고열 피스톤 크라운 하부에 가압 엔진오일을 분사해 열부하와 노킹을 억제하는 체크밸브 내장 오일 제트 4개입니다.',
    materialSpec:'황동 밸브 바디 + 스틸 분사 노즐',
    oemRef:'GM 55564441 (Piston Cooling Oil Jet 참고)',
    matingParts:['block','oilgalleries','piston1','piston2','piston3','piston4'],
    fastening:'메인 오일 갤러리 밴조 볼트 체결'
  });

  add('oil_cooler_housing','오일 쿨러 · 필터 어댑터 하우징','lubrication',G_ENG,C.castAlu,m=>{
    m.box([2.60,.04,1.32],[.54,.84,.52]);
    m.cyl([2.78,.48,1.42],.26,.16,1,6);
    for(const [y,z] of [[.36,1.14],[-.28,1.14],[.36,1.54],[-.28,1.54]]) m.hexBolt([2.88,y,z],.04,.08,0);
  },{
    description:'엔진오일 필터 카트리지와 수냉식 플레이트 오일 쿨러를 통합한 알루미늄 모듈 하우징입니다. 1.4T 엔진의 대표적 열관리 핵심부입니다.',
    materialSpec:'AlSi12Cu1 다이캐스트 알루미늄 + PA66 필터 캡',
    oemRef:'GM 55566784 (Oil Filter & Cooler Housing Assembly 참고)',
    matingParts:['block','oilfilter','oilcooler_plate_0'],
    fastening:'M8 볼트 4개 + 형상 고무 가스켓',
    meta:{engineBay:true}
  });

  add('turbo_bpv','터보 컴프레서 바이패스 밸브 (BPV)','intake',G_ENG,C.dark,m=>{
    m.cyl([-.98,.76,-2.48],.22,.32,2,20).box([-.98,.76,-2.66],[.38,.36,.12]).tube([[-.98,.76,-2.68],[-1.22,1.02,-2.52]],.035,10);
  },{
    description:'가속 페달 오프 시 스로틀 닫힘으로 발생하는 컴프레서 서지를 막기 위해 과급 공기를 흡기 측으로 재순환시키는 다이어프램 바이패스 밸브입니다.',
    materialSpec:'PA66-GF30 + 플루오로실리콘 다이어프램',
    oemRef:'Garrett GT1446 / GM 55574902 (Recirculation Valve 참고)',
    matingParts:['turbo','r11_boost_solenoid'],
    fastening:'M5 소켓 볼트 3개 체결',
    meta:{engineBay:true}
  });

  add('boost_solenoid','터보 부스트 압력 제어 솔레노이드 (BCS)','intake',G_ENG,C.plastic,m=>{
    m.box([-1.48,1.20,-2.35],[.30,.24,.28]).cyl([-1.48,1.35,-2.35],.09,.12,1,14);
    m.tube([[-1.48,1.20,-2.22],[-1.32,1.05,-2.30]],.03,8).tube([[-1.34,1.20,-2.35],[-1.05,.92,-2.44]],.03,8);
  },{
    description:'ECM 듀티 제어로 웨이스트게이트 액추에이터에 작용하는 기준 압력을 조절해 목표 부스트(약 1.0~1.2 bar)를 유지합니다.',
    materialSpec:'PBT-GF30 전자밸브 + 실리콘 진공호스',
    oemRef:'GM 55574902 / 55587751 (Turbo Boost Control Solenoid 참고)',
    matingParts:['wastegate','r11_turbo_bpv','turbo'],
    fastening:'브래킷 볼트 체결 + 3포트 진공호스',
    meta:{engineBay:true}
  });

  add('wastegate_rod','웨이스트게이트 액추에이터 링크 로드','intake',G_ENG,C.chrome,m=>{
    m.tube([[-1.35,.82,-2.34],[-.85,.62,-2.12],[-.55,.52,-2.02]],.038,12);
    m.cyl([-.55,.52,-2.02],.09,.12,1,14).cyl([-1.05,.70,-2.22],.065,.14,0,6);
  },{
    description:'웨이스트게이트 다이어프램의 직선 변위를 터빈 하우징 내부 배기 바이패스 플랩 레버로 전달하는 나사 조절식 스틸 로드입니다.',
    materialSpec:'SUS304 스테인리스강',
    oemRef:'Garrett GT1446 Integrated Manifold Actuator Linkage',
    matingParts:['wastegate','turbo'],
    fastening:'클레비스 핀 + E-클립 체결',
    meta:{engineBay:true}
  });

  add('intercooler_tanks','인터쿨러 좌·우 엔드탱크 & 마운트','intake',G_ENG,C.dark,m=>{
    for(const s of [-1,1]){
      m.box([s*1.50,-.50,2.52],[.34,.56,.32]);
      m.cyl([s*1.74,-.50,2.52],.18,.26,0,18);
      m.box([s*1.48,-.84,2.52],[.24,.16,.24]);
    }
  },{
    description:'과급 압축 공기를 라디에이터 하단 공랭식 코어로 분배·수집하는 인터쿨러 양단 엔드탱크와 하부 지지 브래킷입니다.',
    materialSpec:'PA66-GF30 내열 복합수지 + 알루미늄 크림프 탭',
    oemRef:'GM 13311080 (Charge Air Cooler End Tanks 참고)',
    matingParts:['intercooler','boostpipe','r11_charge_couplers'],
    fastening:'하부 서포트 고무 그로밋 안착',
    meta:{engineBay:true}
  });

  add('charge_couplers','차지 파이프 실리콘 커플러 · T-볼트 클램프','intake',G_ENG,C.blue,m=>{
    for(const [p,axis] of [[[-1.92,-.50,2.52],0],[[1.92,-.50,2.52],0],[[1.72,1.25,1.25],0],[[-1.55,.35,-1.75],2]]){
      m.cyl(p,.21,.28,axis,20);
      const q1=p.slice(),q2=p.slice();q1[axis]-=.08;q2[axis]+=.08;
      m.ring(q1,.225,.022,axis).ring(q2,.225,.022,axis);
    }
  },{
    description:'터보–인터쿨러–스로틀 바디 구간의 고압(최대 1.4 bar) 과급 배관 진동을 흡수하는 다층 보강 실리콘 커플러와 스테인리스 밴드 클램프입니다.',
    materialSpec:'4겹 아라미드 보강 실리콘 + SUS304 클램프',
    oemRef:'GM 13265280 / 13265281 (Charge Air Duct Hose 참고)',
    matingParts:['boostpipe','intercooler','r9_throttle','r11_intercooler_tanks'],
    fastening:'스테인리스 웜/T-볼트 클램프 체결',
    meta:{engineBay:true}
  });

  add('maf_sensor','공기유량 센서 (MAF / IAT 통합형)','electrical',G_ENG,C.dark,m=>{
    m.cyl([-2.98,1.10,-1.45],.24,.28,2,20).box([-2.98,1.35,-1.45],[.28,.16,.24]).box([-3.16,1.35,-1.45],[.14,.12,.16]);
  },{
    description:'에어클리너 출구에서 엔진으로 유입되는 공기 질량(g/s)과 흡기 온도를 정밀 측정해 ECU 연료분사량을 결정하는 열선식 MAF 센서입니다.',
    materialSpec:'PBT-GF30 하우징 + 백금 박막 센서 소자',
    oemRef:'GM 13301682 (Mass Air Flow Sensor 참고)',
    matingParts:['airbox','bay_turbo_inlet'],
    fastening:'T20 톡스 스크류 2개 + O-링 실링',
    meta:{engineBay:true}
  });

  add('boost_map_sensor','과급 압력·온도 센서 (T-MAP)','electrical',G_ENG,C.plastic,m=>{
    m.box([1.48,1.22,1.88],[.24,.22,.28]).cyl([1.48,1.08,1.88],.08,.14,1,12);
  },{
    description:'인터쿨러 출구와 스로틀 바디 사이의 실제 부스트 압력과 냉각 후 흡기 온도를 감지하는 T-MAP 센서입니다.',
    materialSpec:'PA66-GF30 + 실리콘 압전 다이어프램',
    oemRef:'GM 55567257 (Turbo Boost Pressure Sensor 참고)',
    matingParts:['boostpipe','r9_throttle'],
    fastening:'M6 볼트 1개 + 4핀 방수 커넥터',
    meta:{engineBay:true}
  });

  add('intake_runners','흡기 매니폴드 플레넘 리브 · PCV 체크밸브 포트','intake',G_ENG,C.plastic,m=>{
    for(const x of [-1.5,-.5,.5,1.5]){
      m.tube([[x,1.30,.86],[x,1.38,1.22],[x,1.30,1.46]],.14,14);
      m.box([x,1.52,1.15],[.12,.08,.48]);
    }
    m.cyl([0,1.46,1.22],.09,.12,1,16);
  },{
    description:'4개 독립 흡기 러너, 음향 공진 저감 보강 리브, 그리고 1.4T LUJ/LUV 특유의 내장형 주황색 PCV 체크밸브 포트를 표현했습니다.',
    materialSpec:'PA6-GF35 진동융착 복합수지',
    oemRef:'GM 25200449 (Intake Manifold w/ Integrated PCV Valve 참고)',
    matingParts:['intake','head','r9_throttle','r9_pcv_diaphragm'],
    fastening:'M6 스터드 너트 7개 + 실리콘 포트 실링',
    meta:{engineBay:true}
  });

  add('fuel_rail_dampener','연료 레일 맥동 댐퍼 · 테스트 포트 & 인젝터 클립','ignition',G_ENG,C.stainless,m=>{
    m.cyl([-2.16,1.50,1.76],.13,.22,0,18);
    m.cyl([2.16,1.50,1.76],.07,.16,0,12);
    for(const x of [-1.5,-.5,.5,1.5]) m.box([x,1.54,1.62],[.18,.16,.14]);
  },{
    description:'포트 연료분사(MPFI) 시 발생하는 연료 압력 맥동을 완화하는 댐퍼, 압력 점검용 슈레이더 밸브, 4기통 인젝터 커넥터·고정 클립입니다.',
    materialSpec:'SUS304 스테인리스 + 황동 슈레이더 밸브',
    oemRef:'GM 55568265 (Fuel Rail & Pressure Test Assembly 참고)',
    matingParts:['fuelrail','injector1','injector2','injector3','injector4'],
    fastening:'M8 브래킷 볼트 2개 + 스냅 클립',
    meta:{engineBay:true}
  });

  add('coil_bolts','점화 코일 팩 볼트 · 실리콘 스파크 부츠 (4기통)','ignition',G_ENG,C.dark,m=>{
    for(const x of [-1.5,-.5,.5,1.5]) m.cyl([x,2.24,0],.12,.58,1,14);
    for(const x of [-1.92,1.92]) m.hexBolt([x,2.96,0],.055,.10,1);
  },{
    description:'1.4T 일체형 4기통 점화 코일 팩을 캠커버에 고정하는 톡스 볼트 2개와 각 실린더 점화플러그를 절연 밀착하는 고전압 실리콘 부츠입니다.',
    materialSpec:'내열 VMQ 실리콘 + 아연도금 스틸 볼트',
    oemRef:'GM 55579072 (Ignition Coil Pack Boots & Bolts 참고)',
    matingParts:['coilmodule','sparkplug1','sparkplug2','sparkplug3','sparkplug4','valvecover'],
    fastening:'M6 톡스 볼트 2개 체결',
    meta:{engineBay:true}
  });

  add('coolant_outlet_housing','실린더 헤드 냉각수 출구 매니폴드 (워터 아웃렛)','cooling',G_ENG,C.plastic,m=>{
    m.box([-2.46,1.22,.34],[.42,.44,.48]).cyl([-2.72,1.22,.42],.13,.22,0,16).cyl([-2.46,1.48,.22],.08,.12,1,12);
    for(const [y,z] of [[1.38,.16],[1.38,.52],[1.06,.34]]) m.hexBolt([-2.68,y,z],.04,.07,0);
  },{
    description:'실린더 헤드 좌측(변속기 상부)에서 라디에이터 상부 호스·히터 코어·보조탱크로 고온 냉각수를 분기하는 워터 아웃렛 하우징입니다.',
    materialSpec:'PPS-GF40 내냉각수 엔지니어링 플라스틱',
    oemRef:'GM 25193922 (Engine Coolant Water Outlet 참고)',
    matingParts:['head','water_outlet','heater_hose'],
    fastening:'M6 E-톡스 볼트 3개 + O-링 실링',
    meta:{engineBay:true}
  });

  add('mount_rh_hydro','우측 유압 엔진 마운트 · 알루미늄 브래킷','structure',G_ENG,C.alu,m=>{
    m.box([3.35,.72,.08],[.96,.36,.52]).cyl([4.45,.55,.08],.44,.52,1,24).box([5.12,.40,.08],[.88,.24,.78]);
    for(const z of [-.18,.34]) m.hexBolt([5.35,.56,z],.06,.12,1);
  },{
    description:'엔진 타이밍 측 하중을 지지하고 아이들 진동을 감쇠하는 글리콜 봉입식 유압 엔진 마운트와 차체 사이드 레일 브래킷입니다.',
    materialSpec:'AlSi9Cu3 브래킷 + 천연고무 유압 감쇠 챔버',
    oemRef:'GM 13347455 (Right Hydraulic Engine Mount 참고)',
    matingParts:['block','rail_R','bay_apron_R'],
    fastening:'M10/M12 플랜지 볼트 6개 체결',
    meta:{engineBay:true}
  });

  add('mount_lh_trans','좌측 자동변속기 상부 마운트 · 크래들','structure',G_ENG,C.iron,m=>{
    m.box([-4.45,.34,.05],[.82,.32,.66]).cyl([-5.05,.24,.05],.36,.44,1,22).box([-5.48,.10,.05],[.58,.24,.82]);
    for(const z of [-.22,.32]) m.hexBolt([-5.58,.26,z],.06,.12,1);
  },{
    description:'6T40 자동변속기 좌측 하중을 차체 종방향 프레임 레일에 탄성 지지하는 트랜스액슬 마운트입니다.',
    materialSpec:'구상흑연주철(FCD450) + 천연고무 절연체',
    oemRef:'GM 13248550 (Left Transaxle Mount 참고)',
    matingParts:['gearbox','rail_L','bay_apron_L'],
    fastening:'M12 볼트 4개 체결',
    meta:{engineBay:true}
  });

  add('mount_front_torque','전방 하부 토크 스트럿 (롤 리스트릭터)','structure',G_ENG,C.steel,m=>{
    m.cyl([-.35,-1.85,.45],.24,.28,0,18).cyl([-.35,-2.42,.55],.28,.34,0,20).box([-.35,-2.14,.50],[.26,.54,.24]);
  },{
    description:'가속·변속 시 엔진 블록의 전후 피칭(롤링) 토크 반력을 전방 서브프레임으로 분산하는 하부 토크 마운트입니다.',
    materialSpec:'단조 알루미늄 암 + NR/EPDM 이중 경도 부싱',
    oemRef:'GM 13248630 (Front Lower Torque Strut 참고)',
    matingParts:['block','oilpan','front_subframe'],
    fastening:'M12 관통 볼트 2개 체결'
  });

  add('mount_rear_torque','후방 하부 토크 스트럿 (도그본 마운트)','structure',G_ENG,C.steel,m=>{
    m.cyl([-2.55,-1.55,-1.05],.24,.28,0,18).cyl([-2.55,-2.42,-2.25],.30,.36,0,20).tube([[-2.55,-1.55,-1.05],[-2.55,-2.42,-2.25]],.14,14);
  },{
    description:'6T40 변속기 하단과 서브프레임 후방 크로스멤버를 연결해 급가속 시 파워트레인 비틀림을 억제하는 후방 토크 스트럿입니다.',
    materialSpec:'다이캐스트 알루미늄 + 고경도 고무 부싱',
    oemRef:'GM 13248554 (Rear Lower Torque Strut 참고)',
    matingParts:['gearbox','front_subframe'],
    fastening:'M12 관통 볼트 2개 체결'
  });

  // =========================================================================
  // 2. GM 6T40 GEN 2 TRANSAXLE INTERNALS & COOLING
  // =========================================================================
  const G_TRN='6T40 Gen 2 변속기';
  add('tcc_clutch','토크컨버터 록업 클러치 (TCC) & 댐퍼 스프링','transmission',G_TRN,C.copper,m=>{
    m.ring([-2.41,-.78,0],.52,.07,0).cyl([-2.41,-.78,0],.26,.10,0,24);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;m.cyl([-2.41,-.78+.38*Math.cos(a),.38*Math.sin(a)],.06,.16,2,10);}
  },{
    description:'항속 주행 시 엔진과 변속기 입력축을 기계적으로 직결해 슬립 손실을 줄이는 록업 클러치와 비틀림 댐퍼 스프링입니다.',
    materialSpec:'마찰 페이퍼 라이닝 + 스프링강 댐퍼',
    oemRef:'GM 6T40 Gen 2 Torque Converter Clutch',
    matingParts:['converter','r11_flywheel_flexplate'],
    fastening:'스플라인 결합 · 유압 피스톤 작동',
    meta:{motion:'crank'}
  });

  add('tcc_stator','토크컨버터 스테이터 휠 · 원웨이 클러치','transmission',G_TRN,C.alu,m=>{
    m.cyl([-2.46,-.78,0],.22,.14,0,20);
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2;m.box([-2.46,-.78+.33*Math.cos(a),.33*Math.sin(a)],[.12,.045,.11]);}
  },{
    description:'저속 발진 시 터빈에서 되돌아오는 ATF 흐름을 펌프 임펠러 방향으로 전환해 토크를 증폭(최대 약 2.0배)시키는 스테이터 휠입니다.',
    materialSpec:'AlSi12 주조 알루미늄 + 경화강 롤러 원웨이 클러치',
    oemRef:'GM 6T40 Stator & One-Way Clutch Assembly',
    matingParts:['converter','r11_tcc_clutch'],
    fastening:'스테이터 샤프트 스플라인 결합'
  });

  add('tehcm_module','6T40 TEHCM 전자유압 통합 제어모듈','electrical',G_TRN,C.dark,m=>{
    m.box([-3.20,-.42,.68],[1.18,.44,.26]).box([-3.86,-.36,.82],[.26,.28,.22]);
    for(let i=0;i<5;i++) m.cyl([-3.65+i*.22,-.42,.82],.045,.07,2,8);
  },{
    description:'변속기 제어 컴퓨터(TCM), 압력 스위치, 솔레노이드 드라이버를 밸브바디에 일체화한 GM 6T40 고유의 TEHCM(Transmission Electro-Hydraulic Control Module)입니다.',
    materialSpec:'세라믹 하이브리드 기판 + 내ATF PPS 케이스',
    oemRef:'GM 24265992 (6T40 Gen 2 TEHCM 참고)',
    matingParts:['r9_valvebody','r9_trans_solenoids','gearbox'],
    fastening:'밸브바디 볼트 체결 + 케이스 관통 벌크헤드 커넥터'
  });

  add('trans_speed_sensors','변속기 입력·출력 축 속도 센서 (ISS / OSS)','electrical',G_TRN,C.plastic,m=>{
    m.cyl([-2.92,.15,-.72],.09,.28,2,14).box([-2.92,.15,-.88],[.20,.16,.14]);
    m.cyl([-3.55,-.25,-.74],.09,.28,2,14).box([-3.55,-.25,-.90],[.20,.16,.14]);
  },{
    description:'입력축(ISS)과 출력축(OSS) 회전수를 실시간 검출해 기어비 슬립 감지 및 변속 유압 학습을 수행하는 홀 이펙트 센서 쌍입니다.',
    materialSpec:'PA66-GF30 + 자기저항(GMR) 소자',
    oemRef:'GM 24259852 / 24259853 (ISS & OSS 참고)',
    matingParts:['gearbox','r11_tehcm_module'],
    fastening:'M6 볼트 + O-링 실링'
  });

  add('diff_ring_gear','차동기어 최종감속 헬리컬 링기어 · 피니언','transmission',G_TRN,C.steel,m=>{
    m.gear([-3.12,-.78,0],.58,.68,.18,28,0);
    m.cyl([-3.12,-.78,0],.26,.54,0,20);
    for(const s of [-1,1]) m.cyl([-3.12,-.78+s*.28,0],.12,.14,1,14);
  },{
    description:'6T40 출력 기어에서 전달된 구동력을 최종 감속비(약 3.53:1)로 감속하고 좌·우 전륜 구동축으로 차동 분배하는 파이널 드라이브 링기어와 스파이더 기어입니다.',
    materialSpec:'SCM420 침탄 열처리 합금강',
    oemRef:'GM 6T40 Final Drive Differential Carrier',
    matingParts:['diff','halfshaft_FL','halfshaft_FR','r11_intermediate_shaft'],
    fastening:'링기어 고장력 볼트 체결'
  });

  add('intermediate_shaft','우측 등속 중간 구동축 · 캐리어 베어링','transmission',G_TRN,C.steel,m=>{
    m.tube([[-2.65,-1.96,-.20],[.55,-1.98,-.20],[3.15,-2.00,-.20]],.115,18);
    m.cyl([1.85,-1.99,-.20],.26,.22,0,20).box([1.85,-1.68,-.20],[.28,.44,.26]);
    for(const z of [-.34,-.06]) m.hexBolt([1.85,-1.48,z],.05,.10,1);
  },{
    description:'전륜구동 가로배치 엔진에서 좌·우 드라이브샤프트 길이를 동일하게 맞춰 토크 스티어를 억제하는 중간 구동축과 엔진 블록 고정 캐리어 베어링입니다.',
    materialSpec:'40Cr 단조 합금강 + 밀봉 깊은홈 볼베어링',
    oemRef:'GM 13228208 (RH Intermediate Drive Shaft 참고)',
    matingParts:['diff','halfshaft_FR','block'],
    fastening:'엔진 블록 브래킷 M10 볼트 2개 체결'
  });

  add('toc_lines','변속기 오일 쿨러 (TOC) 공급·귀환 배관','transmission',G_TRN,C.stainless,m=>{
    m.tube([[-3.25,-.25,.85],[-2.90,-.25,2.25],[-2.15,-.15,3.22]],.048,12);
    m.tube([[-3.25,-.52,.85],[-2.80,-.52,2.30],[-2.15,-.48,3.22]],.048,12);
    for(const y of [-.15,-.48]) m.cyl([-2.18,y,3.22],.08,.12,0,6);
  },{
    description:'6T40 자동변속기 오일(Dexron VI ATF)을 라디에이터 내장 수냉식 오일 쿨러로 순환시켜 변속기 과열을 방지하는 스틸/호스 복합 배관입니다.',
    materialSpec:'아연-니켈 도금 스틸 파이프 + 내유 AEM 호스',
    oemRef:'GM 95919138 (Transmission Oil Cooler Pipes 참고)',
    matingParts:['gearbox','radiator','bay_radiator_tanks'],
    fastening:'Jiffy-tite 퀵커넥트 클립 체결',
    meta:{engineBay:true}
  });

  add('trans_breather','변속기 상부 브리더 캡 · ATF 주입 플러그','transmission',G_TRN,C.dark,m=>{
    m.cyl([-3.35,.52,.10],.12,.18,1,16).cyl([-3.35,.64,.10],.16,.08,1,16);
    m.hexBolt([-2.85,.49,-.25],.10,.10,1);
  },{
    description:'온도 변화에 따른 변속기 내부 공기 팽창을 배출하는 브리더 캡과 ATF 주입용 육각 플러그입니다.',
    materialSpec:'PA66 내유 플라스틱 + 알루미늄 플러그',
    oemRef:'GM 24242388 (Transaxle Vent & Fill Plug 참고)',
    matingParts:['gearbox'],
    fastening:'나사산 체결 + O-링',
    meta:{engineBay:true}
  });

  // =========================================================================
  // 3. GM DELTA II REAR COMPOUND CRANK + WATTS LINKAGE (Z-LINK)
  // =========================================================================
  const G_WATTS='Delta II 후륜 Watts 링크';
  add('watts_pivot_bracket','와츠 링크 중앙 피벗 보강 브래킷','suspension',G_WATTS,C.steel,m=>{
    m.box([0,-2.15,-25.55],[.62,.48,.34]).cyl([0,-2.15,-25.55],.14,.42,2,18);
  },{
    description:'후륜 토션빔 중앙에 용접되어 와츠 링크 벨크랭크의 중심축을 지지하는 고장력 강판 피벗 하우징입니다.',
    materialSpec:'SAPH440 고장력 열연강판',
    oemRef:'GM Delta II Z-Link Center Pivot Housing',
    matingParts:['rear_torsion_beam','r11_watts_bellcrank'],
    fastening:'토션빔 CO2 용접 + 중앙 M14 피벗 볼트',
    meta:{r11RearAxle:true}
  });

  add('watts_bellcrank','와츠 링크 중앙 벨크랭크 (Z-Link 시소 암)','suspension',G_WATTS,C.boron,m=>{
    m.box([0,-2.15,-25.72],[.26,1.18,.14]);
    m.cyl([0,-2.15,-25.72],.18,.22,2,20);
    m.cyl([0,-1.65,-25.72],.13,.22,2,16).cyl([0,-2.65,-25.72],.13,.22,2,16);
  },{
    description:'2014 크루즈(Delta II)의 상징적 구조인 와츠 링크(Z-Link) 중앙 벨크랭크입니다. 현가 상하 스트로크 시 회전하며 좌·우 횡방향 힘을 상쇄해 후륜 횡강성을 극대화합니다.',
    materialSpec:'구상흑연주철(FCD500) 단조 시소 암',
    oemRef:'GM 13281800 (Rear Watts Link Bellcrank 참고)',
    matingParts:['r11_watts_pivot_bracket','r11_watts_link_L','r11_watts_link_R'],
    fastening:'중앙 피벗 볼트 + 양단 볼조인트 체결',
    meta:{r11WattsBellcrank:true}
  });

  add('watts_link_L','와츠 링크 좌측 횡방향 로드 (Z-Link Left)','suspension',G_WATTS,C.steel,m=>{
    m.tube([[0,-1.65,-25.72],[-3.10,-1.65,-25.72],[-6.15,-1.65,-25.72]],.085,16);
    m.cyl([0,-1.65,-25.72],.14,.18,2,16).cyl([-6.15,-1.65,-25.72],.14,.18,2,16);
  },{
    description:'벨크랭크 상단 피벗과 좌측 차체 사이드 브래킷을 연결해 코너링 횡하중을 차체로 직접 전달하는 횡방향 와츠 로드입니다.',
    materialSpec:'STKM13A 인발 강관 + 고무 부싱 아이',
    oemRef:'GM 13281798 (Watts Link Lateral Rod L 참고)',
    matingParts:['r11_watts_bellcrank','r11_watts_chassis_mount_L'],
    fastening:'양단 M12 관통 볼트 체결',
    meta:{r11WattsLink:{side:-1,from:[-6.15,-1.65,-25.72],to:[0,-1.65,-25.72]}}
  });

  add('watts_link_R','와츠 링크 우측 횡방향 로드 (Z-Link Right)','suspension',G_WATTS,C.steel,m=>{
    m.tube([[0,-2.65,-25.72],[3.10,-2.65,-25.72],[6.15,-2.65,-25.72]],.085,16);
    m.cyl([0,-2.65,-25.72],.14,.18,2,16).cyl([6.15,-2.65,-25.72],.14,.18,2,16);
  },{
    description:'벨크랭크 하단 피벗과 우측 차체 사이드 브래킷을 연결해 좌측 로드와 반대 위상으로 횡변위를 제어하는 와츠 로드입니다.',
    materialSpec:'STKM13A 인발 강관 + 고무 부싱 아이',
    oemRef:'GM 13281799 (Watts Link Lateral Rod R 참고)',
    matingParts:['r11_watts_bellcrank','r11_watts_chassis_mount_R'],
    fastening:'양단 M12 관통 볼트 체결',
    meta:{r11WattsLink:{side:1,from:[6.15,-2.65,-25.72],to:[0,-2.65,-25.72]}}
  });

  for(const sign of [-1,1]){
    const sideTag=sign<0?'L':'R', wTag=sign<0?'RL':'RR', yMount=sign<0?-1.65:-2.65;
    add('watts_chassis_mount_'+sideTag,'와츠 링크 차체 사이드 브래킷 '+sideTag,'structure',G_WATTS,C.iron,m=>{
      m.box([sign*6.20,yMount,-25.72],[.34,.42,.44]).box([sign*5.85,-1.95,-25.72],[.60,.26,.48]);
      m.hexBolt([sign*6.15,yMount,-25.95],.065,.12,2);
    },{
      description:'와츠 링크 횡방향 로드의 외측 끝단을 후방 사이드 레일에 고정하는 고강성 차체 마운트 브래킷입니다.',
      materialSpec:'SAPH440 3.2mm 프레스 강판',
      oemRef:'GM Delta II Watts Link Body Side Bracket',
      matingParts:['rail_'+sideTag,'r11_watts_link_'+sideTag],
      fastening:'M12 차체 레일 볼트 3개 체결'
    });

    add('rear_beam_bushing_'+wTag,'후륜 트레일링암 전단 하이드로 부싱 '+wTag,'suspension',G_WATTS,C.rubber,m=>{
      m.cyl([sign*6.65,-2.05,-22.20],.34,.68,0,24).cyl([sign*6.65,-2.05,-22.20],.12,.86,0,16);
      m.box([sign*6.65,-1.72,-22.20],[.82,.30,.58]);
    },{
      description:'트레일링암 전단을 차체 바닥에 연결하며 선회 시 토-인(Toe-in) 안정성을 유도하는 대용량 경사 하이드로 부싱입니다.',
      materialSpec:'천연고무(NR) + 알루미늄 외통 + 스틸 브래킷',
      oemRef:'GM 13267215 (Rear Axle Trailing Arm Bushing 참고)',
      matingParts:['trailingarm_'+wTag,'rail_'+sideTag],
      fastening:'M14 관통 볼트 + 브래킷 M10 볼트 3개'
    });

    add('hub_'+wTag,'후륜 휠 베어링 허브 플랜지 '+wTag,'brakes',G_WATTS,C.alu,m=>{
      m.cyl([sign*7.26,-2.10,-27.00],.30,.72,0,28).cyl([sign*7.02,-2.10,-27.00],.56,.14,0,36);
      for(let j=0;j<5;j++){const a=j/5*Math.PI*2;m.cyl([sign*7.44,-2.10+.37*Math.cos(a),-27.00+.37*Math.sin(a)],.045,.22,0,10);}
    },{
      description:'후륜 5볼트 휠 스터드와 밀봉형 3세대 허브 베어링 플랜지입니다. 후륜 현가 스트로크에 맞춰 상하 연동됩니다.',
      materialSpec:'S53C 고주파 열처리 단조 베어링강',
      oemRef:'GM 13502872 (Rear Wheel Hub & Bearing Assembly 참고)',
      matingParts:['wheelbearing_'+wTag,'brake_disc_'+wTag,'hub_'+wTag],
      fastening:'스핀들 플랜지 M10 볼트 4개 체결',
      meta:{wheelTag:wTag,suspensionMotion:'unsprung'}
    });

    add('rear_bumpstop_'+wTag,'후륜 쇽업소버 범프스톱 · 더스트 커버 '+wTag,'suspension',G_WATTS,C.yellow,m=>{
      m.cyl([sign*6.02,1.10,-26.76],.17,.52,1,20);
      m.cyl([sign*6.08,.55,-26.82],.24,.78,1,20);
    },{
      description:'풀 범프 시 후륜 쇽업소버 바닥 충격을 점진적으로 흡수하는 마이크로셀룰러 폴리우레탄 범프스톱과 방진 튜브입니다.',
      materialSpec:'MCU 발포 폴리우레탄 + PP 더스트 쉴드',
      oemRef:'GM 13252362 (Rear Shock Jounce Bumper 참고)',
      matingParts:['rearshock_'+wTag,'r8_rear_mount_'+wTag],
      fastening:'피스톤 로드 압입 삽입',
      meta:{wheelTag:wTag,suspensionMotion:'strut'}
    });
  }

  // =========================================================================
  // 4. 4-WHEEL DISC BRAKES & ABS/ESC PRECISION ASSEMBLIES
  // =========================================================================
  const G_BRK='4륜 디스크 브레이크·ABS';
  for(const tag of ['FL','FR','RL','RR']){
    const front=tag[0]==='F', sign=tag[1]==='R'?1:-1;
    const z=front?0:-27, xDisc=sign*(front?6.92:6.99), rDisc=front?1.44:1.18, rHat=front?.68:.62;
    const zCal=front?1.00:-26.00;
    const label=(front?'전륜 ':'후륜 ')+(sign>0?'좌측 ':'우측 ')+tag;

    add((front?'disc_vanes_':'disc_hat_')+tag,label+(front?' 벤틸레이티드 로터 냉각 베인':' 솔리드 디스크 허브 햇'),'brakes',G_BRK,C.iron,m=>{
      m.cyl([xDisc+sign*.10,-2.10,z],rHat,.20,0,32);
      if(front){
        for(let i=0;i<24;i++){
          const a=i/24*Math.PI*2;
          m.tube([[xDisc,-2.10+rHat*1.04*Math.cos(a),z+rHat*1.04*Math.sin(a)],[xDisc,-2.10+rDisc*.96*Math.cos(a),z+rDisc*.96*Math.sin(a)]],.028,6);
        }
      }else{
        m.ring([xDisc+sign*.12,-2.10,z],rHat*.86,.03,0);
      }
      m.hexBolt([xDisc+sign*.22,-2.10+.45,z],.04,.06,0);
    },{
      description:front?'전륜 벤틸레이티드 브레이크 디스크 내부의 24개 방사형 냉각 핀과 허브 밀착 햇입니다. 원심 공기 순환으로 페이드 현상을 억제합니다.':'후륜 솔리드 디스크 로터의 중앙 허브 햇과 로터 고정 톡스 스크류입니다.',
      materialSpec:'GG25 고탄소 회주철 (방청 코팅)',
      oemRef:front?'GM 13502045 (Front Ventilated Rotor Ø276mm 참고)':'GM 13502134 (Rear Solid Rotor Ø268mm 참고)',
      matingParts:['brake_disc_'+tag,front?'r10_hub_'+tag:'r11_hub_'+tag],
      fastening:'로터 로케이팅 스크류 + 휠 너트 클램핑',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });

    add('caliper_carrier_'+tag,label+' 캘리퍼 캐리어 브래킷 · 슬라이드 핀','brakes',G_BRK,C.steel,m=>{
      m.box([xDisc-sign*.24,-1.80,zCal],[.26,1.12,.76]);
      for(const dy of [-.42,.42]){
        m.cyl([xDisc-sign*.05,-1.80+dy,zCal],.075,.52,0,14);
        m.ring([xDisc-sign*.14,-1.80+dy,zCal],.095,.025,0);
      }
    },{
      description:'너클/스핀들에 고정되어 제동 반력을 받아내는 플로팅 캘리퍼 캐리어와 상·하부 슬라이드 가이드 핀 및 방진 부트입니다.',
      materialSpec:'FCD500 구상흑연주철 + 경질크롬 가이드 핀',
      oemRef:'GM J300 Floating Caliper Anchor Bracket',
      matingParts:['caliper_'+tag,front?'knuckle_'+tag:'wheelbearing_'+tag],
      fastening:'M12 고장력 캐리어 볼트 2개 체결',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });

    add('brake_pads_'+tag,label+' 내·외측 브레이크 패드 & 백킹 플레이트','brakes',G_BRK,C.pad,m=>{
      for(const side of [-1,1]){
        m.box([xDisc+side*.13,-1.80,zCal],[.09,.62,.68]);
        m.box([xDisc+side*.19,-1.80,zCal],[.035,.66,.74]);
      }
    },{
      description:'디스크 양면을 유압으로 압착해 운동에너지를 열에너지로 변환하는 로우-메탈릭 마찰 패드(내·외측 1세트)와 방진 심(Shim) 플레이트입니다.',
      materialSpec:'NAO 세라믹/로우메탈릭 마찰재 + SPCC 강판 백킹',
      oemRef:front?'GM 13412272 (Front Brake Pad Kit 참고)':'GM 13374966 (Rear Brake Pad Kit 참고)',
      matingParts:['brake_disc_'+tag,'caliper_'+tag,'r11_caliper_carrier_'+tag],
      fastening:'스테인리스 어버트먼트 클립 슬라이드 안착',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });

    add('caliper_bleeder_'+tag,label+' 캘리퍼 피스톤 · 블리더 밸브 & 밴조 볼트','brakes',G_BRK,C.chrome,m=>{
      m.cyl([xDisc-sign*.32,-1.80,zCal],.24,.22,0,22);
      m.cyl([xDisc-sign*.36,-1.44,zCal+.12],.045,.16,1,6);
      m.hexBolt([xDisc-sign*.42,-1.76,zCal-.24],.07,.16,0);
    },{
      description:'DOT 4 유압으로 패드를 밀어주는 캘리퍼 피스톤, 공기 빼기용 블리더 니플, 브레이크 호스 밴조 피팅 볼트입니다.',
      materialSpec:'페놀/경질크롬 피스톤 + 아연도금 스틸 밴조',
      oemRef:'GM J300 Hydraulic Disc Caliper Hardware',
      matingParts:['caliper_'+tag,'brakehose_'+tag],
      fastening:'M10 밴조 볼트 + 동 와셔 2매',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });

    add('abs_tone_ring_'+tag,label+' ABS 휠 스피드 톤링 (48치)','electrical',G_BRK,C.dark,m=>{
      m.gear([xDisc-sign*.26,-2.10,z],.34,.40,.08,24,0);
    },{
      description:'허브 베어링 내측과 함께 회전하며 휠 각속도 펄스를 생성하는 48극 자성 엔코더/릴럭터 톤링입니다.',
      materialSpec:'착자 페라이트 엘라스토머 + 스테인리스 캐리어',
      oemRef:'GM Delta II Active Wheel Speed Encoder Ring',
      matingParts:[front?'r10_hub_'+tag:'r11_hub_'+tag,'r11_abs_sensor_'+tag],
      fastening:'허브 베어링 내륜 압입 일체형',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });

    add('abs_sensor_'+tag,label+' ABS/ESC 휠 스피드 홀센서 & 배선','electrical',G_BRK,C.plastic,m=>{
      m.cyl([xDisc-sign*.36,-1.68,z-(front?.26:-.26)],.065,.22,1,12);
      m.tube([[xDisc-sign*.36,-1.58,z-(front?.26:-.26)],[xDisc-sign*.68,-1.20,z-(front?.45:-.45)],[sign*5.5,-1.05,z-(front?.60:-.60)]],.028,8);
    },{
      description:'ABS 톤링의 자속 변화를 검출해 ABS·ESC·TCS 모듈로 초당 수백 회 속도 신호를 전송하는 능동형 홀 이펙트 휠 스피드 센서입니다.',
      materialSpec:'PA66-GF30 몰드 센서 + EPDM 이중피복 배선',
      oemRef:front?'GM 13329258 (Front Wheel Speed Sensor 참고)':'GM 13346945 (Rear Wheel Speed Sensor 참고)',
      matingParts:['r11_abs_tone_ring_'+tag,front?'knuckle_'+tag:'wheelbearing_'+tag,'abs_unit'],
      fastening:'M6 볼트 1개 체결',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });
  }

  add('brake_line_clips','하부 이중 브레이크 유압 라인 분배 클립','brakes',G_BRK,C.plastic,m=>{
    for(const z of [-6.5,-11.5,-16.5,-21.5,-25.0]){
      m.box([3.2,-1.76,z],[.42,.12,.22]).box([-3.2,-1.76,z],[.42,.12,.22]);
    }
  },{
    description:'ABS 모듈에서 후륜 브레이크로 이어지는 대각선 분할(X-Split) 이중 유압 파이프를 플로어팬 하부에 고정하는 방진 멀티 클립입니다.',
    materialSpec:'POM 아세탈 내충격 클립',
    oemRef:'GM 13269390 (Underbody Brake Line Retainer Clips 참고)',
    matingParts:['brakeline_-1','brakeline_1','floorpan'],
    fastening:'차체 용접 스터드 스냅 체결'
  });

  // =========================================================================
  // 5. FRONT MACPHERSON, SUBFRAME & C-EPS STEERING PRECISION
  // =========================================================================
  const G_STR='전륜 맥퍼슨·C-EPS 조향';
  add('swaybar_bushings','전륜 스태빌라이저 바 D-부싱 · U-클램프','suspension',G_STR,C.rubber,m=>{
    for(const s of [-1,1]){
      m.cyl([s*3.85,-2.40,1.42],.20,.46,0,18);
      m.box([s*3.85,-2.42,1.42],[.38,.36,.44]);
      for(const z of [1.14,1.70]) m.hexBolt([s*3.85,-2.22,z],.055,.10,1);
    }
  },{
    description:'선회 시 차체 롤을 억제하는 중공 스태빌라이저 바를 전방 서브프레임에 탄성 지지하는 천연고무 D-부싱과 U-브래킷입니다.',
    materialSpec:'내마모 천연고무 + 아연도금 스틸 U-클램프',
    oemRef:'GM 13281781 (Front Stabilizer Bar Bushing 참고)',
    matingParts:['front_antiroll','front_subframe'],
    fastening:'M10 플랜지 볼트 4개 체결'
  });

  for(const sign of [-1,1]){
    const tag=sign>0?'FR':'FL';
    add('sway_link_joints_'+tag,'스태빌라이저 엔드링크 볼 조인트 '+tag,'suspension',G_STR,C.steel,m=>{
      m.cyl([sign*5.97,-1.05,1.00],.13,.22,0,16).cyl([sign*5.97,-2.35,1.00],.13,.22,0,16);
      m.tube([[sign*5.97,-1.05,1.00],[sign*6.35,-1.05,.25]],.05,10);
    },{
      description:'스태빌라이저 바 끝단과 맥퍼슨 스트럿 하우징 탭을 3차원 자유도로 연결하는 상·하부 볼 스터드 조인트입니다.',
      materialSpec:'단조 스틸 볼스터드 + CR 고무 부트',
      oemRef:'GM 13258052 (Front Stabilizer Shaft Link 참고)',
      matingParts:['antiroll_link_'+tag,'front_antiroll','damper_body_'+tag],
      fastening:'M10 록너트 체결',
      meta:{wheelTag:tag,suspensionMotion:'unsprung'}
    });
  }

  add('subframe_bushings','전방 서브프레임 4점 하이드로 마운트 · 크래시 브래킷','structure',G_STR,C.rubber,m=>{
    for(const s of [-1,1]) for(const z of [.55,-2.50]){
      m.cyl([s*4.75,-2.32,z],.34,.52,1,20).hexBolt([s*4.75,-2.62,z],.09,.16,1);
    }
  },{
    description:'전륜 서브프레임과 차체 메인 레일 사이에서 노면 진동을 차단하고 정면 충돌 시 서브프레임이 하방 분리되도록 설계된 4점 아이솔레이터 마운트입니다.',
    materialSpec:'천연고무/스틸 본딩 부싱 + M14 고장력 볼트',
    oemRef:'GM 13248540 (Front Suspension Cradle Mounts 참고)',
    matingParts:['front_subframe','rail_L','rail_R'],
    fastening:'M14×2.0 고장력 볼트 4개 체결'
  });

  add('steering_ishaft','조향 중간축 (2단 유니버설 조인트 · 방화벽 부트)','steering',G_STR,C.steel,m=>{
    m.tube([[3.48,.10,-4.45],[3.26,-.72,-3.22],[3.15,-1.32,-2.22]],.10,16);
    for(const p of [[3.48,.10,-4.45],[3.15,-1.32,-2.22]]){
      m.box(p,[.24,.26,.24]).cyl(p,.14,.28,0,14);
    }
    m.ring([3.52,.22,-4.62],.30,.08,2);
  },{
    description:'실내 조향 컬럼과 엔진룸 랙 피니언을 연결하는 2단 카단 유니버설 조인트 중간축과 방화벽 방음 고무 부트입니다.',
    materialSpec:'냉간단조 합금강 요크 + 니들 베어링 십자축',
    oemRef:'GM 13314002 (Intermediate Steering Shaft 참고)',
    matingParts:['steering_column','steering_rack','r11_steering_pinion','bay_firewall'],
    fastening:'스플라인 클램프 핀치 볼트 2개 체결',
    meta:{engineBay:true}
  });

  add('steering_pinion','랙 피니언 입력 하우징 · 랙 마운트 클램프','steering',G_STR,C.castAlu,m=>{
    m.cyl([3.15,-1.44,-2.20],.26,.48,1,22);
    for(const x of [-2.40,2.40]) m.box([x,-1.52,-2.20],[.38,.48,.48]).hexBolt([x,-1.82,-2.20],.07,.14,1);
  },{
    description:'조향 중간축 회전을 랙 바 직선 운동으로 변환하는 피니언 기어 하우징과 서브프레임 고정 클램프입니다.',
    materialSpec:'다이캐스트 알루미늄 하우징 + 침탄강 피니언',
    oemRef:'GM 13337961 (Rack & Pinion Input Housing 참고)',
    matingParts:['steering_rack','r11_steering_ishaft','front_subframe'],
    fastening:'M12 서브프레임 볼트 4개 체결'
  });

  add('eps_ecu','C-EPS 전동 조향 제어기 (히트싱크 모듈)','electrical',G_STR,C.alu,m=>{
    m.box([2.80,-.12,-2.68],[.72,.52,.28]);
    for(let i=0;i<6;i++) m.box([2.50+i*.12,-.12,-2.84],[.04,.46,.08]);
  },{
    description:'조향 토크 센서와 차속 CAN 신호를 연산해 컬럼 어시스트 모터 전류를 실시간 제어하는 C-EPS 전용 ECU입니다.',
    materialSpec:'압출 알루미늄 히트싱크 케이스 + 고전류 MOSFET 기판',
    oemRef:'GM Delta II C-EPS Power Steering Control Module',
    matingParts:['steering_motor','steering_column','r11_can_backbone'],
    fastening:'모터 하우징 일체 볼트 체결'
  });

  // =========================================================================
  // 6. EXHAUST, EMISSIONS & UNDERBODY THERMAL SHIELDING
  // =========================================================================
  const G_EXH='배기·촉매·열차폐';
  add('exhaust_vband','터보–다운파이프 V-밴드 클램프 · 메탈 가스켓','exhaust',G_EXH,C.stainless,m=>{
    m.ring([-.72,.44,-1.96],.34,.065,2).hexBolt([-.72,.82,-1.96],.055,.16,0);
  },{
    description:'터빈 출구와 배기 다운파이프를 고온(최대 900℃)에서 기밀 체결하는 스테인리스 V-밴드 클램프와 다층 메탈 가스켓입니다.',
    materialSpec:'SUS309 내열 스테인리스강',
    oemRef:'GM 55565351 (Turbo Outlet V-Band Clamp 참고)',
    matingParts:['turbo','downpipe'],
    fastening:'T-볼트 V-밴드 록너트 체결',
    meta:{engineBay:true}
  });

  add('exhaust_flexpipe','배기 주름 플렉스 파이프 (진동 절연 벨로즈)','exhaust',G_EXH,C.stainless,m=>{
    m.bellows([.15,-3.05,-4.45],[.38,-3.05,-5.22],.30,9);
  },{
    description:'가로배치 엔진의 피칭 진동이 하부 배기계와 실내로 전달되는 것을 차단하는 스테인리스 이중 편조 플렉스 벨로즈입니다.',
    materialSpec:'SUS321 이중 주름 벨로즈 + 스테인리스 와이어 브레이드',
    oemRef:'GM 13265369 (Front Exhaust Flex Pipe 참고)',
    matingParts:['downpipe','catalyst'],
    fastening:'전·후단 TIG 용접'
  });

  add('o2_upstream','전단 광대역 산소센서 (HO2S Bank 1 Sensor 1)','electrical',G_EXH,C.stainless,m=>{
    m.cyl([-.36,-.85,-2.95],.075,.34,0,12).tube([[-.55,-.85,-2.95],[-.95,-.35,-2.65],[-1.15,.55,-2.20]],.026,8);
  },{
    description:'촉매 전단 배기가스의 공연비(Lambda)를 실시간 측정해 ECU 폐루프 연료 분사 제어를 수행하는 광대역 산소센서입니다.',
    materialSpec:'지르코니아 세라믹 소자 + SUS310 보호 튜브',
    oemRef:'GM 55569903 (Upstream Wideband O2 Sensor 참고)',
    matingParts:['downpipe','ecu'],
    fastening:'M18×1.5 나사 보스 체결',
    meta:{engineBay:true}
  });

  add('o2_downstream','후단 촉매 감시 산소센서 (HO2S Bank 1 Sensor 2)','electrical',G_EXH,C.stainless,m=>{
    m.cyl([.58,-2.82,-8.65],.075,.32,1,12).tube([[.58,-2.62,-8.65],[.95,-2.15,-8.55],[1.35,-1.65,-8.20]],.026,8);
  },{
    description:'삼원촉매 통과 후 잔존 산소 농도를 모니터링해 촉매 정화 효율(OBD-II P0420 진단)을 판별하는 후단 산소센서입니다.',
    materialSpec:'지르코니아 세라믹 소자 + 내열 피복 하니스',
    oemRef:'GM 55572216 (Downstream Heated O2 Sensor 참고)',
    matingParts:['catalyst','underbody_exhaust'],
    fastening:'M18×1.5 나사 보스 체결'
  });

  add('exhaust_flange_mid','배기 중통 2볼트 플랜지 · 스프링 볼트','exhaust',G_EXH,C.iron,m=>{
    m.box([.40,-3.05,-8.55],[.82,.64,.16]);
    for(const s of [-1,1]) m.hexBolt([.40+s*.32,-3.05,-8.55],.055,.26,2);
  },{
    description:'촉매 컨버터와 하부 배기관을 분리 정비 가능하게 연결하는 2볼트 플랜지, 흑연 링 가스켓 및 스프링 장력 볼트입니다.',
    materialSpec:'SUS409 플랜지 + 팽창 흑연 가스켓',
    oemRef:'GM 13275797 (Exhaust Mid-Pipe Flange & Gasket 참고)',
    matingParts:['catalyst','underbody_exhaust'],
    fastening:'M10 스프링 볼트 2개 체결'
  });

  add('exhaust_hangers','배기 방진 고무 행거 아이솔레이터 (5개소)','exhaust',G_EXH,C.rubber,m=>{
    for(const [x,y,z] of [[.40,-2.35,-9.2],[.40,-2.35,-14.5],[1.85,-2.28,-24.5],[1.55,-1.85,-31.5],[4.45,-1.85,-32.5]]){
      m.box([x,y,z],[.18,.34,.22]).tube([[x,y-.22,z],[x,y-.52,z]],.038,8).tube([[x,y+.18,z],[x,y+.46,z]],.038,8);
    }
  },{
    description:'배기계 전체 하중을 차체 하부에 매달면서 배기 맥동 진동이 승객실로 전달되는 것을 차단하는 EPDM 방진 고무 행거 5개소입니다.',
    materialSpec:'고내열 EPDM 탄성체 + SUS409 행거 로드',
    oemRef:'GM 13276148 (Exhaust System Rubber Insulators 참고)',
    matingParts:['underbody_exhaust','resonator','muffler','floorpan','rear_floor'],
    fastening:'용접 행거 핀 압입 결합'
  });

  add('heatshield_cat','하부 촉매·센터터널 알루미늄 열차폐판','exhaust',G_EXH,C.alu,m=>{
    m.box([.40,-2.05,-11.5],[1.75,.06,11.6]);
    for(const s of [-1,1]) m.box([.40+s*.88,-2.28,-11.5],[.06,.48,11.4]);
  },{
    description:'고온의 삼원촉매 및 레조네이터 복사열이 센터터널 실내 바닥과 카펫으로 전도되는 것을 차단하는 엠보싱 알루미늄 방열판입니다.',
    materialSpec:'A1050 2중 엠보싱 알루미늄 시트 (0.6mm)',
    oemRef:'GM 13265805 (Center Tunnel Exhaust Heat Shield 참고)',
    matingParts:['catalyst','resonator','center_tunnel'],
    fastening:'차체 스터드 스틸 스피드 너트 8개'
  });

  add('heatshield_muffler','리어 머플러 트렁크 플로어 열차폐판','exhaust',G_EXH,C.alu,m=>{
    m.box([3.00,-1.72,-32.0],[3.75,.06,4.4]);
    m.box([1.15,-2.02,-32.0],[.06,.62,4.2]);
  },{
    description:'후방 소음기(머플러) 상부의 트렁크 적재공간 바닥과 스페어타이어 웰을 복사열로부터 보호하는 알루미늄 방열판입니다.',
    materialSpec:'A1050 엠보싱 알루미늄 시트',
    oemRef:'GM 13265809 (Rear Muffler Floor Heat Shield 참고)',
    matingParts:['muffler','rear_floor'],
    fastening:'스터드 와셔 너트 5개 체결'
  });

  add('tailpipe_tip','배기 테일파이프 크롬 피니셔 팁','exhaust',G_EXH,C.chrome,m=>{
    m.cyl([3.57,-2.45,-35.95],.34,.85,2,28).ring([3.57,-2.45,-36.38],.34,.04,2);
  },{
    description:'후방 머플러 출구에 장착되는 이중벽 스테인리스 크롬 피니셔 배기 팁입니다. 리어 범퍼 오버행(965mm) 내측에 정렬됩니다.',
    materialSpec:'SUS304 경면 연마 스테인리스강',
    oemRef:'GM 1.4T Sport Exhaust Finisher Tip',
    matingParts:['tailpipe','muffler'],
    fastening:'하부 셋스크류 클램프 체결'
  });

  // =========================================================================
  // 7. FUEL TANK, HARD LINES & EVAP EMISSIONS
  // =========================================================================
  const G_FUEL='연료·EVAP 시스템';
  add('fuel_straps','연료탱크 스틸 고정 스트랩 (2열 밴드)','fuel',G_FUEL,C.steel,m=>{
    for(const x of [-4.05,.45]){
      m.tube([[x,-1.68,-19.72],[x,-2.88,-19.95],[x,-2.88,-24.05],[x,-1.68,-24.28]],.075,12);
      m.hexBolt([x,-1.62,-24.32],.06,.12,1);
    }
  },{
    description:'HDPE 다층 수지 연료탱크(용량 60L) 하부를 감싸 리어 플로어 크로스멤버에 견고히 매다는 아연도금 강판 밴드 스트랩 2개입니다.',
    materialSpec:'GA 아연도금 고장력 강판 + 방진 고무 라이너',
    oemRef:'GM 13267375 / 13267376 (Fuel Tank Retaining Straps 참고)',
    matingParts:['fuel_tank','rear_floor'],
    fastening:'전단 힌지 후크 + 후단 M10 볼트 체결'
  });

  add('fuel_lockring','연료펌프 모듈 록링 · 퀵커넥트 커넥터','fuel',G_FUEL,C.stainless,m=>{
    m.ring([-2.00,-1.62,-22.00],.46,.045,1).box([-2.00,-1.44,-22.00],[.42,.18,.38]);
    m.tube([[-2.00,-1.44,-21.85],[-2.45,-1.48,-21.25]],.042,10);
  },{
    description:'리턴리스(Returnless) 인탱크 연료펌프·레벨센서 모듈을 연료탱크 상단에 밀봉 고정하는 회전식 록링과 SAE 연료 퀵커넥트 피팅입니다.',
    materialSpec:'SUS430 스틸 록링 + FKM 바이톤 O-링',
    oemRef:'GM 13587074 (Fuel Pump Module Lock Ring 참고)',
    matingParts:['fuel_pump','fuel_tank','r11_fuel_hardlines'],
    fastening:'바요넷 회전 잠금 방식'
  });

  add('ftp_sensor','연료탱크 압력 센서 (FTP) · 롤오버 밸브','fuel',G_FUEL,C.plastic,m=>{
    m.cyl([-3.20,-1.60,-21.80],.16,.24,1,16).box([-3.20,-1.44,-21.80],[.22,.14,.24]);
    m.cyl([-.45,-1.60,-22.40],.14,.22,1,16);
  },{
    description:'EVAP 증발가스 누설 자가진단용 탱크 내부 미세 압력 센서(FTP)와 차량 전복 시 연료 유출을 차단하는 롤오버 체크밸브입니다.',
    materialSpec:'POM 내연료 폴리머 + MEMS 압력 센서',
    oemRef:'GM 13502903 (Fuel Tank Pressure Sensor 참고)',
    matingParts:['fuel_tank','evap_canister'],
    fastening:'그로밋 압입 + 3핀 방수 커넥터'
  });

  add('evap_vent_valve','EVAP 캐니스터 벤트 솔레노이드 · 더스트 필터','fuel',G_FUEL,C.dark,m=>{
    m.cyl([-5.30,-2.42,-25.05],.18,.42,2,18).box([-5.75,-2.42,-25.05],[.34,.28,.36]);
    m.tube([[-5.30,-2.42,-24.80],[-5.30,-2.42,-25.00]],.065,10);
  },{
    description:'활성탄 캐니스터의 대기 연통구를 개폐해 연료 증발가스 누설 점검을 수행하는 벤트 솔레노이드 밸브와 외기 먼지 필터입니다.',
    materialSpec:'PA66-GF30 솔레노이드 + 발수 부직포 필터',
    oemRef:'GM 13575703 (Vapor Canister Vent Solenoid 참고)',
    matingParts:['evap_canister','fuel_tank'],
    fastening:'캐니스터 슬라이드 브래킷 + 퀵커넥트 호스'
  });

  add('fuel_hardlines','하부 연료 공급·EVAP 증발가스 이중 하드라인','fuel',G_FUEL,C.green,m=>{
    m.tube([[-2.45,-1.52,-21.25],[-4.85,-1.74,-19.20],[-4.85,-1.74,-5.40],[-3.85,-1.20,-4.45],[-2.35,1.45,1.65]],.042,10);
    m.tube([[-4.95,-2.15,-23.20],[-5.08,-1.74,-19.20],[-5.08,-1.74,-5.40],[-3.65,1.50,-3.95]],.038,10);
  },{
    description:'후방 연료탱크/캐니스터에서 엔진룸 연료 레일과 퍼지 밸브까지 플로어팬 하부 보호 채널을 따라 배선된 고압 연료·증발가스 이중 배관입니다.',
    materialSpec:'PA12 다층 전도성 나일론 + 코팅 스틸 파이프',
    oemRef:'GM 13265260 (Underbody Fuel & Vapor Feed Bundle 참고)',
    matingParts:['r11_fuel_lockring','fuelrail','evap_canister','bay_purge_valve'],
    fastening:'하부 멀티 클립 고정 + 퀵커넥트 피팅'
  });

  add('fuel_filler_door','주유구 하우징 · 힌지 도어 & 테더 연료캡','fuel',G_FUEL,C.dark,m=>{
    m.box([-8.36,1.08,-28.75],[.14,.84,.88]).cyl([-8.12,1.02,-28.75],.24,.22,0,20);
    m.tube([[-8.18,1.02,-28.75],[-8.28,.75,-28.55]],.025,8);
  },{
    description:'좌측 리어 쿼터패널(우측 진행 기준 좌/후측) 주유구 포켓, 푸시-오픈 도어 플랩, 분실 방지 테더가 연결된 압력 밀폐 연료캡입니다.',
    materialSpec:'PA66 하우징 + FKM 씰 압력 릴리프 캡',
    oemRef:'GM 95995094 (Tethered Fuel Filler Cap & Pocket 참고)',
    matingParts:['filler_neck','fuel_tank'],
    fastening:'쿼터패널 스냅 하우징 + 나사산 연료캡'
  });

  // =========================================================================
  // 8. GM DELTA II BODY-IN-WHITE (BIW) CRASH & SAFETY CAGE
  // =========================================================================
  const G_BIW='BIW 충돌 골격';
  for(const sign of [-1,1]){
    const tag=sign>0?'FR':'FL', side=sign>0?'R':'L';
    add('crashbox_'+tag,'전방 크래시 박스 (에너지 흡수 변형체) '+tag,'structure',G_BIW,C.boron,m=>{
      m.box([sign*5.70,-1.05,6.42],[.58,.68,.88]);
      for(const z of [6.18,6.42,6.66]) m.box([sign*5.70,-1.05,z],[.64,.74,.06]);
      m.box([sign*5.70,-1.05,6.88],[.74,.86,.08]);
    },{
      description:'저속 정면 충돌(15 km/h RCAR 기준) 시 주름 비드가 아코디언처럼 좌굴되어 메인 사이드 레일 손상을 방지하는 교체형 전방 크래시 박스입니다.',
      materialSpec:'DP600 이상복합조직 고장력강 (크러시 비드 성형)',
      oemRef:'GM 13265678 / 13265679 (Front Bumper Crash Box 참고)',
      matingParts:['front_crashrail_'+side,'front_bumper_beam'],
      fastening:'M10 플랜지 볼트 4개 체결',
      meta:{engineBay:true}
    });

    add('crashbox_R'+side,'후방 크래시 박스 (후면 충돌 흡수체) R'+side,'structure',G_BIW,C.boron,m=>{
      m.box([sign*5.70,-1.20,-35.35],[.56,.62,2.65]);
      for(const z of [-34.6,-35.35,-36.1]) m.box([sign*5.70,-1.20,z],[.62,.68,.07]);
    },{
      description:'후방 추돌 시 리어 범퍼 빔의 충격을 1차 흡수해 리어 레일과 연료탱크 구역을 보호하는 후방 크래시 박스입니다.',
      materialSpec:'DP600 고장력 강판',
      oemRef:'GM Delta II Rear Energy Absorber Crash Box',
      matingParts:['rail_'+side,'rear_bumper_beam'],
      fastening:'M10 볼트 4개 체결'
    });
  }

  add('pedestrian_beam','전방 하부 보행자 충돌 보호 서포트 빔','structure',G_BIW,C.steel,m=>{
    m.box([0,-2.02,7.10],[13.8,.22,.34]);
    for(const s of [-1,1]) m.tube([[s*5.70,-1.80,6.10],[s*5.70,-2.02,7.05]],.12,12);
  },{
    description:'보행자 충돌 시 다리 하부가 차량 밑으로 말려 들어가는 것을 방지하고 무릎 굽힘 각도를 완화하는 하부 임팩트 서포트 빔입니다.',
    materialSpec:'SAPH440 고장력 강판 + 에너지 흡수 폼 지지',
    oemRef:'GM Delta II Lower Pedestrian Impact Stiffener',
    matingParts:['front_crashrail_L','front_crashrail_R','front_bumper_beam'],
    fastening:'서브프레임 연장 브래킷 볼트 체결'
  });

  add('roof_bows','루프 크로스 보우 보강 멤버 (3열 전복 보호)','structure',G_BIW,C.boron,m=>{
    for(const z of [-11.35,-17.00,-22.65]){
      m.box([0,8.98,z],[14.1,.18,.34]);
    }
  },{
    description:'차량 전복(Roof Crush) 및 측면 충돌 시 캐빈 상부 공간을 유지하는 전방 헤더·중앙 B필러 보우·후방 헤더 3열 루프 크로스 멤버입니다.',
    materialSpec:'780~980 MPa 초고장력 냉연강판 (AHSS)',
    oemRef:'GM Delta II Roof Cross-Member Bows (Front/Center/Rear)',
    matingParts:['roof','A_pillar_L','A_pillar_R','B_pillar_L','B_pillar_R','C_pillar_L','C_pillar_R'],
    fastening:'스팟 용접 + 구조용 에폭시 접착',
    meta:{roofTrim:true}
  });

  add('cant_rails','루프 사이드 캔트레일 (좌·우 상부 종방향 보강재)','structure',G_BIW,C.boron,m=>{
    for(const s of [-1,1]) m.tube([[s*7.15,8.95,-11.0],[s*7.15,9.02,-17.0],[s*7.15,8.95,-23.0]],.16,12);
  },{
    description:'A·B·C 필러 상단을 일체 연결해 비틀림 강성과 전복 지지력을 확보하는 좌·우 루프 캔트레일입니다.',
    materialSpec:'980 MPa 초고장력 강판 폐단면',
    oemRef:'GM Delta II Roof Side Rail Outer/Inner',
    matingParts:['r11_roof_bows','A_pillar_L','A_pillar_R','C_pillar_L','C_pillar_R'],
    fastening:'레이저 브레이징 + 스팟 용접',
    meta:{roofTrim:true}
  });

  for(const sign of [-1,1]){
    for(const [type,z0,z1] of [['front',-6.2,-15.9],['rear',-16.8,-26.1]]){
      add('door_beam_'+type+'_'+sign,'도어 사이드 임팩트 보론강 가드 빔 '+type+' '+sign,'structure',G_BIW,C.boron,m=>{
        m.tube([[sign*8.12,.35,z0],[sign*8.12,-.15,(z0+z1)/2],[sign*8.12,-.45,z1]],.13,14);
        m.box([sign*8.12,.35,z0],[.14,.42,.42]).box([sign*8.12,-.45,z1],[.14,.42,.42]);
      },{
        description:'측면 충돌 시 승객 흉부·골반 침입을 억제하는 1500MPa 열간성형 보론강 도어 임팩트 빔입니다. 도어 열림 시 함께 회전합니다.',
        materialSpec:'22MnB5 핫스탬핑 초고장력 보론강 (1500 MPa)',
        oemRef:'GM J300 Door Side Impact Guard Beam',
        matingParts:['r10_door_frame_'+type+'_'+sign],
        fastening:'도어 전·후 인너패널 브래킷 스팟 용접',
        meta:{doorAssembly:type+':'+sign,doorInternal:true}
      });
    }
  }

  add('b_pillar_reinf','B필러 핫스탬핑 보론강 내부 보강재 (좌·우)','structure',G_BIW,C.boron,m=>{
    for(const s of [-1,1]){
      m.box([s*7.65,3.85,-17.00],[.28,10.2,.72]);
      m.box([s*7.65,-1.15,-17.00],[.46,.72,1.25]);
    }
  },{
    description:'GM Delta II 세이프티 케이지의 핵심으로, 측면 충돌 하중을 루프 보우와 플로어 크로스멤버로 분산시키는 B필러 핫스탬핑 보강재입니다.',
    materialSpec:'22MnB5 핫스탬핑 보론강 (테일러드 웰디드 블랭크)',
    oemRef:'GM Delta II B-Pillar Inner Reinforcement',
    matingParts:['B_pillar_L','B_pillar_R','sill_L','sill_R','r11_roof_bows'],
    fastening:'다점 스팟 용접'
  });

  add('floor_cross_braces','플로어팬 횡방향 시트 크로스 브레이스 (3열)','structure',G_BIW,C.steel,m=>{
    for(const z of [-10.6,-14.0,-19.8]){
      m.box([-4.2,-1.52,z],[6.4,.22,.42]).box([4.2,-1.52,z],[6.4,.22,.42]);
    }
  },{
    description:'좌·우 사이드 실과 센터 터널을 횡방향으로 결합해 측면 충돌 하중을 반대편 차체로 전달하고 시트 레일을 지지하는 3열 플로어 크로스 멤버입니다.',
    materialSpec:'DP780 고장력 강판 해트(Hat) 단면',
    oemRef:'GM Delta II Floor Pan Seat Crossmembers',
    matingParts:['floorpan','sill_L','sill_R','center_tunnel'],
    fastening:'스팟 용접'
  });

  add('tow_hook_boss','전방 범퍼 빔 견인 고리 소켓 · 토우 아이','structure',G_BIW,C.iron,m=>{
    m.cyl([-4.65,-.40,7.38],.16,.38,2,16).ring([-4.65,-.40,7.68],.22,.055,1);
  },{
    description:'전방 범퍼 빔 우측(차량 기준 우전방)에 용접된 견인 훅 나사 소켓과 착탈식 단조 견인 고리입니다.',
    materialSpec:'S45C 단조 탄소강',
    oemRef:'GM 13265685 (Front Tow Eye Socket 참고)',
    matingParts:['front_bumper_beam'],
    fastening:'역나사(LH Thread) 체결'
  });

  // =========================================================================
  // 9. 2014 CHEVROLET CRUZE ICONIC EXTERIOR IDENTITY (Within 4605x1790x1475mm)
  // =========================================================================
  const G_EXT='2014 크루즈 외장 아이덴티티';
  add('grille_upper','쉐보레 듀얼포트 상단 라디에이터 그릴','body',G_EXT,C.dark,m=>{
    m.box([0,1.98,9.44],[7.95,.72,.10]);
    for(let y=1.74;y<=2.22;y+=.16) m.box([0,y,9.49],[7.6,.045,.06]);
    for(let x=-3.6;x<=3.6;x+=.60) m.box([x,1.98,9.48],[.05,.62,.06]);
    // Chrome surround rim
    m.box([0,2.36,9.48],[8.08,.07,.09]).box([0,1.60,9.48],[8.08,.07,.09]);
  },{
    description:'2014 쉐보레 크루즈 페이스리프트 고유의 분할형 듀얼포트(Dual-Port) 상단 라디에이터 그릴과 크롬 서라운드 몰딩입니다.',
    materialSpec:'ASA 내후성 수지 + 크롬 도금 ABS 몰딩',
    oemRef:'GM 95225615 (2014 Cruze Upper Dual-Port Grille 참고)',
    matingParts:['front_fascia','r11_bowtie_emblem'],
    fastening:'범퍼 페시아 스냅 탭 체결'
  });

  add('grille_lower','쉐보레 듀얼포트 하단 허니콤 에어 인테이크 그릴','body',G_EXT,C.dark,m=>{
    m.box([0,.32,9.44],[9.20,1.24,.10]);
    for(let y=-.18;y<=.82;y+=.20) m.box([0,y,9.49],[8.8,.05,.06]);
    for(let x=-4.2;x<=4.2;x+=.60) m.box([x,.32,9.48],[.05,1.10,.06]);
    m.box([0,.96,9.48],[9.34,.07,.09]).box([0,-.32,9.48],[9.34,.07,.09]);
  },{
    description:'라디에이터와 인터쿨러로 주행풍을 대량 유입하는 대형 사다리꼴 하단 듀얼포트 그릴과 크롬 베젤입니다.',
    materialSpec:'ASA 허니콤 메쉬 + 크롬 ABS 트림',
    oemRef:'GM 95167964 (2014 Cruze Lower Bumper Grille 참고)',
    matingParts:['front_fascia','intercooler','radiator'],
    fastening:'범퍼 스냅 클립 체결'
  });

  add('bowtie_emblem','쉐보레 골드 보타이 엠블럼 · 센터 바','body',G_EXT,C.gold,m=>{
    m.box([0,1.28,9.48],[8.4,.28,.08]);
    m.box([0,1.28,9.54],[1.32,.36,.07]).box([0,1.28,9.55],[.52,.48,.07]);
  },{
    description:'듀얼포트 상·하단 그릴을 가로지르는 바디/다크 센터 바와 중앙 골드 보타이(Bowtie) 엠블럼입니다.',
    materialSpec:'PMMA 엠블럼 + 크롬 베이스 플레이트',
    oemRef:'GM 95032016 (Front Grille Bowtie Emblem 참고)',
    matingParts:['r11_grille_upper','r11_grille_lower','front_fascia'],
    fastening:'센터 바 클립 + 양면 폼 테이프'
  });

  for(const sign of [-1,1]){
    const side=sign>0?'L':'R';
    add('foglamp_'+side,'전방 안개등 하우징 · 크롬 베젤 '+side,'electrical',G_EXT,C.lens,m=>{
      m.box([sign*6.75,.28,9.44],[1.85,.78,.14]);
      m.cyl([sign*6.75,.28,9.48],.28,.12,2,20).ring([sign*6.75,.28,9.53],.31,.035,2);
    },{
      description:'전방 범퍼 좌·우 하단에 매립된 할로겐 안개등(H8) 반사경, 폴리카보네이트 렌즈 및 에어로 다크 베젤입니다.',
      materialSpec:'PC 투명 렌즈 + PBT 반사경 + ABS 베젤',
      oemRef:'GM 95169824 / 95169825 (Front Fog Lamp Assembly 참고)',
      matingParts:['front_fascia','plus_front_harness'],
      fastening:'범퍼 브래킷 스크류 3개 체결'
    });

    add('headlamp_projectors_'+side,'헤드램프 듀얼 옵틱 리플렉터 · 방향지시등 '+side,'electrical',G_EXT,C.amber,m=>{
      m.cyl([sign*5.35,1.82,8.12],.30,.22,2,20).cyl([sign*6.65,2.04,7.22],.26,.22,2,20);
      m.box([sign*7.92,2.24,6.12],[.48,.42,.26]);
    },{
      description:'크루즈 스웹트백 랩어라운드 헤드램프 내부의 상·하향등 듀얼 옵틱 배럴과 외측 앰버 턴시그널 반사부입니다.',
      materialSpec:'알루미늄 증착 BMC 리플렉터 + 앰버 아크릴 렌즈',
      oemRef:'GM 2014 Cruze Headlamp Internal Optics',
      matingParts:['headlight_'+(sign>0?'1':'-1'),'bay_headlamp_back_'+side],
      fastening:'헤드램프 하우징 내부 마운트'
    });
  }

  add('chin_spoiler','전방 범퍼 하부 에어로 에어댐 (친 스포일러)','body',G_EXT,C.rubber,m=>{
    const pts=[];
    for(let k=0;k<=16;k++){
      const u=-1+2*k/16, au=Math.abs(u);
      pts.push([u*8.10,-3.08-.24*Math.pow(au,1.8),8.95-2.15*Math.pow(au,2.3)]);
    }
    m.tube(pts,.14,10);
  },{
    description:'전방 범퍼 하단 공기 흐름을 정류해 하부 양력을 줄이고 라디에이터 냉각 압력차를 높이는 유연성 고무 에어댐입니다.',
    materialSpec:'TPO 내충격 열가소성 엘라스토머',
    oemRef:'GM 95212249 (Front Bumper Lower Air Deflector 참고)',
    matingParts:['front_fascia','bay_lower_support'],
    fastening:'푸시 리테이너 클립 10개'
  });

  // Windshield Wiper Assemblies (Driver +X, Passenger -X)
  add('wiper_L','운전석 앞유리 와이퍼 암 · 플랫 블레이드','body',G_EXT,C.dark,m=>{
    m.cyl([4.20,3.30,-4.90],.12,.22,1,14);
    m.tube([[4.20,3.42,-4.90],[2.35,3.72,-5.45],[.15,3.82,-5.62]],.055,10);
    m.box([2.25,3.78,-5.52],[4.85,.09,.12]);
  },{
    description:'카울 링크 모터에 의해 구동되는 운전석 측 에어로 플랫 와이퍼 암과 그라파이트 코팅 고무 블레이드입니다. 와이퍼 작동 시 앞유리 곡면을 따라 왕복합니다.',
    materialSpec:'스프링강 스파인 + 그라파이트 코팅 천연고무',
    oemRef:'GM 95971328 (Driver 24-inch Wiper Arm & Blade 참고)',
    matingParts:['bay_cowl','windshield'],
    fastening:'M10 스플라인 너트 체결',
    meta:{r11Wiper:{pivot:[4.20,3.42,-4.90],phase:0}}
  });

  add('wiper_R','조수석 앞유리 와이퍼 암 · 플랫 블레이드','body',G_EXT,C.dark,m=>{
    m.cyl([-.35,3.30,-4.90],.12,.22,1,14);
    m.tube([[-.35,3.42,-4.90],[-2.45,3.68,-5.45],[-4.65,3.74,-5.62]],.055,10);
    m.box([-2.55,3.72,-5.52],[4.20,.09,.12]);
  },{
    description:'운전석 와이퍼와 동기화된 병렬(Tandem) 방식의 조수석 측 플랫 와이퍼 암과 블레이드입니다.',
    materialSpec:'스프링강 스파인 + 천연고무 블레이드',
    oemRef:'GM 95971329 (Passenger 18-inch Wiper Arm & Blade 참고)',
    matingParts:['bay_cowl','windshield'],
    fastening:'M10 스플라인 너트 체결',
    meta:{r11Wiper:{pivot:[-.35,3.42,-4.90],phase:.08}}
  });

  // 4x Exterior Door Pull Handles (move with doors! aligned on sculpted shoulder crease)
  for(const sign of [-1,1]){
    for(const [type,z,yH,xH] of [['front',-14.2,2.02,8.92],['rear',-23.6,2.40,8.92]]){
      add('door_handle_'+type+'_'+sign,'외부 도어 풀 핸들 '+type+' '+sign,'body',G_EXT,C.chrome,m=>{
        m.box([sign*xH,yH,z],[.15,.26,1.52]);
        m.box([sign*(xH-.14),yH,z-.64],[.16,.28,.24]).box([sign*(xH-.14),yH,z+.64],[.16,.28,.24]);
      },{
        description:'그립형 외부 도어 풀 핸들 및 키 실린더 캡입니다. 도어 개폐 시 해당 도어 힌지 축을 기준으로 함께 회전합니다.',
        materialSpec:'도장/크롬 마감 PA66-GF30 + 내부 리턴 스프링',
        oemRef:'GM 13583894 (Exterior Pull Door Handle 참고)',
        matingParts:[type+'_door_'+(sign>0?'R':'L'),'r10_door_frame_'+type+'_'+sign],
        fastening:'도어 측면 T20 리테이닝 볼트 체결',
        meta:{doorAssembly:type+':'+sign}
      });
    }
  }

  add('roof_antenna','루프 후단 샤크핀 통합 안테나 (FM/DMB/GPS)','electrical',G_EXT,C.dark,m=>{
    m.box([0,9.14,-22.05],[.38,.20,1.05]).tube([[0,9.20,-21.75],[0,9.42,-22.45]],.07,10);
  },{
    description:'루프 후단 중앙에 장착되는 에어로 샤크핀 통합 안테나입니다. 차량 전고 1,475mm 제원 범위 내로 배치됩니다.',
    materialSpec:'ASA 내후성 커버 + PCB 증폭기',
    oemRef:'GM 13279184 (Roof Radio Antenna Base 참고)',
    matingParts:['roof','r9_roof_loom'],
    fastening:'루프 내측 M14 중공 너트 체결'
  });

  add('trunk_garnish','트렁크 리드 크롬 가니시 · 후방 엠블럼 & 번호판 포켓','body',G_EXT,C.chrome,m=>{
    m.box([0,2.88,-36.40],[5.60,.24,.10]);
    m.box([0,3.32,-36.34],[1.10,.32,.10]);
    m.box([0,2.10,-36.32],[3.40,.92,.08]);
  },{
    description:'후면 트렁크 리드의 크롬 장식 가니시 바, 쉐보레 후방 보타이 엠블럼, 번호판 장착 포켓 및 터치패드 스위치부입니다.',
    materialSpec:'크롬 도금 ABS + 방수 번호판 램프 하우징',
    oemRef:'GM 95961792 (Rear Decklid Chrome Applique 참고)',
    matingParts:['trunk_lid','rear_fascia','r9_trunk_latch'],
    fastening:'트렁크 인너패널 스터드 너트 4개'
  });

  add('rear_reflectors','리어 범퍼 반사경 (좌·우) · 하부 디퓨저 트림','body',G_EXT,C.red,m=>{
    for(const s of [-1,1]) m.box([s*6.45,-1.65,-35.82],[1.45,.24,.12]);
    const pts=[];
    for(let k=0;k<=14;k++){const u=-1+2*k/14,au=Math.abs(u);pts.push([u*7.4,-2.95-.12*au*au,-36.36+1.25*Math.pow(au,2.3)]);}
    m.tube(pts,.22,10);
  },{
    description:'야간 후방 시인성을 확보하는 리어 범퍼 좌·우 적색 리플렉터와 블랙 하부 디퓨저 스커트입니다.',
    materialSpec:'PMMA 프리즘 반사경 + 무광 PP 디퓨저',
    oemRef:'GM 95224815 / 95224816 (Rear Bumper Reflectors 참고)',
    matingParts:['rear_fascia'],
    fastening:'리어 범퍼 스냅 클립 체결'
  });

  add('chmsl_lamp','보조제동등 (CHMSL · 상단 중앙 LED 스톱램프)','electrical',G_EXT,C.red,m=>{
    m.box([0,8.58,-23.72],[2.45,.22,.28]);
  },{
    description:'리어 글라스 상단 내측에 장착되어 제동 시 후속 차량에 즉각적인 시그널을 전달하는 고휘도 LED 보조제동등입니다.',
    materialSpec:'적색 PMMA 렌즈 + LED 어레이 PCB',
    oemRef:'GM 95229983 (Center High Mount Stop Lamp 참고)',
    matingParts:['rear_glass','r7_headliner','r9_roof_loom'],
    fastening:'루프 헤더 스프링 클립 체결'
  });

  // =========================================================================
  // 10. ELECTRICAL, GM-LAN CAN-BUS & SAFETY ELECTRONICS
  // =========================================================================
  const G_ELC='전장·CAN-Bus·안전';
  add('battery_sensor','배터리 음극 지능형 전류·SOC 홀센서','electrical',G_ELC,C.dark,m=>{
    m.ring([3.10,1.72,-2.06],.17,.06,2).box([3.10,1.72,-2.18],[.24,.22,.16]);
  },{
    description:'배터리 충방전 전류와 충전상태(SOC)를 계측해 BCM·ECM의 지능형 발전기 전압 제어(RVC)를 지원하는 홀 이펙트 전류 센서입니다.',
    materialSpec:'PBT-GF30 몰드 코어 + LIN 버스 통신 IC',
    oemRef:'GM 13505369 (Battery Current Sensor 참고)',
    matingParts:['battery','bay_battery_negative','bay_ground_cable'],
    fastening:'음극 케이블 일체 압착 클램프',
    meta:{engineBay:true}
  });

  add('megafuse_block','배터리 양극 메가퓨즈 고전류 분배 블록','electrical',G_ELC,C.red,m=>{
    m.box([2.39,1.82,-1.28],[.66,.22,.46]);
    for(const dx of [-.18,0,.18]) m.hexBolt([2.39+dx,1.96,-1.28],.045,.07,1);
  },{
    description:'스타터(300A), 발전기(150A), EPS(80A), 엔진룸 퓨즈박스(100A)로 대전류를 분기·보호하는 배터리 상단 메가퓨즈 블록입니다.',
    materialSpec:'주석도금 구리 버스바 + 난연 PA66 커버',
    oemRef:'GM 13289599 (Battery Positive Distribution Fuse Block 참고)',
    matingParts:['battery','bay_battery_positive','bay_positive_cable','r9_starter_cable'],
    fastening:'배터리 포스트 M8 너트 + 3단 스터드',
    meta:{engineBay:true}
  });

  add('alt_pulley_clutch','발전기 오버러닝 디커플러 풀리 (OAD) · 정류기 캡','electrical',G_ELC,C.chrome,m=>{
    m.cyl([3.52,1.05,-1.24],.28,.22,0,24).ring([3.52,1.05,-1.24],.29,.03,0);
    m.cyl([2.56,1.05,-1.24],.34,.14,0,22);
  },{
    description:'크랭크축 회전 변동에 의한 보조벨트 플러터를 흡수하는 발전기 원웨이 오버러닝 풀리(OAD)와 후단 3상 브리지 정류기 보호 커버입니다.',
    materialSpec:'경화강 원웨이 클러치 풀리 + PA66 정류기 커버',
    oemRef:'GM 13500577 (Alternator 130A OAD Pulley 참고)',
    matingParts:['alternator','auxbelt'],
    fastening:'M16 스플라인 로터 축 체결',
    meta:{engineBay:true}
  });

  add('can_backbone','GM-LAN 고속 CAN-Bus 백본 통신 하니스','electrical',G_ELC,C.blue,m=>{
    m.tube([[4.30,1.45,-2.90],[4.80,.35,-3.00],[4.80,1.18,-6.25],[2.80,-.10,-2.65]],.055,10);
    m.tube([[4.80,1.18,-6.25],[4.40,2.30,-8.10],[.35,-.55,-12.85]],.050,10);
  },{
    description:'ECM(엔진), TCM(6T40), EBCM(ABS/ESC), C-EPS(조향), BCM(차체), SDM(에어백), 계기판을 500kbps 고속 이중 꼬임선으로 연결하는 GM-LAN CAN-Bus 백본입니다.',
    materialSpec:'주석도금 동선 트위스트 페어 + 주름 코루게이트 튜브',
    oemRef:'GM Delta II High-Speed GMLAN (500 kbps) Bus Architecture',
    matingParts:['ecu','abs_unit','bcm','r11_eps_ecu','r9_srs_ecu','instrument_cluster'],
    fastening:'차체 클립 및 방수 멀티 커넥터'
  });

  add('bcm_connectors','BCM 차체제어모듈 7색 멀티 커넥터 · 브래킷','electrical',G_ELC,C.yellow,m=>{
    m.box([4.80,1.20,-6.30],[1.08,.36,.78]);
    for(let i=0;i<5;i++) m.box([4.36+i*.22,1.42,-6.30],[.15,.16,.38]);
  },{
    description:'조명·도어락·와이퍼·이모빌라이저·게이트웨이 통신을 총괄하는 BCM(Body Control Module)과 오조립 방지 7색 키잉 커넥터 뱅크입니다.',
    materialSpec:'PA66 색상 코딩 커넥터 + 스틸 마운팅 브래킷',
    oemRef:'GM 13589894 (Body Control Module Connector Bank 참고)',
    matingParts:['bcm','r11_can_backbone','r7_dash_loom'],
    fastening:'운전석 킥패널 상부 스냅 브래킷'
  });

  add('ambient_temp_sensor','전방 외기 온도 센서 (그릴 배면)','electrical',G_ELC,C.dark,m=>{
    m.cyl([1.85,-.10,7.40],.075,.28,2,12).box([1.85,-.10,7.20],[.22,.16,.18]);
  },{
    description:'전방 범퍼 빔 뒤쪽 주행풍 유입부에 설치되어 계기판 외기온 표시 및 자동 공조(HVAC) 제어 기준 온도를 측정하는 NTC 서미스터 센서입니다.',
    materialSpec:'NTC 서미스터 + PA66 방수 몰딩',
    oemRef:'GM 13583411 (Ambient Air Temperature Sensor 참고)',
    matingParts:['front_bumper_beam','plus_front_harness'],
    fastening:'범퍼 브래킷 푸시 클립'
  });

  add('hood_switch','본네트 열림 감지 스위치 (도난경보 연동)','electrical',G_ELC,C.plastic,m=>{
    m.box([.38,2.70,4.84],[.20,.24,.24]).cyl([.38,2.86,4.84],.05,.12,1,10);
  },{
    description:'본네트 래치에 통합되어 본네트 개폐 상태를 BCM에 전달하고 원격시동·도난경보 안전 인터록을 수행하는 마이크로스위치입니다.',
    materialSpec:'방수 IP67 마이크로스위치 + 스테인리스 플런저',
    oemRef:'GM 13301757 (Hood Latch Ajar Switch 참고)',
    matingParts:['bay_latch','plus_front_harness'],
    fastening:'래치 바디 리벳/클립 체결',
    meta:{engineBay:true}
  });

  add('driver_airbag','운전석 스티어링 휠 에어백 모듈 (수납 상태)','interior',G_ELC,C.dark,m=>{
    m.cyl([4.40,3.10,-8.48],.54,.24,2,28).box([4.40,3.10,-8.60],[.72,.44,.08]);
  },{
    description:'운전석 스티어링 휠 중앙에 수납된 2단계(Dual-Stage) 전면 에어백 인플레이터와 혼 접점 플레이트입니다. 조향각에 맞춰 스티어링 휠과 함께 회전합니다.',
    materialSpec:'열가소성 엘라스토머(TPO) 테어심 커버 + 질소가스 인플레이터',
    oemRef:'GM 13322974 (Driver Steering Wheel Airbag Module - Stowed 참고)',
    matingParts:['steering_wheel','steering_center','r9_srs_ecu'],
    fastening:'스프링 록 핀 2개 + 클락스프링 2단 커넥터',
    meta:{r11SteerWheel:true}
  });

  add('side_impact_sensors','B필러 측면 충돌 가속도·압력 센서 (좌·우)','electrical',G_ELC,C.yellow,m=>{
    for(const s of [-1,1]) m.box([s*7.42,.25,-17.00],[.20,.32,.36]);
  },{
    description:'측면 충돌 발생 수 밀리초 이내에 충격 가속도를 감지해 사이드·커튼 에어백과 프리텐셔너 전개를 명령하는 좌·우 위성 충돌 센서입니다.',
    materialSpec:'고시인성 옐로우 PBT-GF30 SRS 안전 하우징',
    oemRef:'GM 13502578 (Side Impact Satellite Sensor 참고)',
    matingParts:['r11_b_pillar_reinf','r9_srs_ecu'],
    fastening:'B필러 하단 M6 볼트 체결'
  });

  add('rear_retractors','후석 3점식 안전벨트 ELR 리트랙터 (좌·우)','interior',G_ELC,C.iron,m=>{
    for(const s of [-1,1]) m.cyl([s*5.40,2.60,-24.85],.28,.40,0,20).box([s*5.40,2.45,-24.85],[.46,.52,.36]);
  },{
    description:'후석 파셀 쉘프 하부에 장착되어 급제동·충돌 시 관성 감지 잠금(ELR)으로 탑승객을 구속하는 후석 좌·우 안전벨트 리트랙터입니다.',
    materialSpec:'아연도금 스틸 프레임 + 고장력 폴리에스터 웨빙 스풀',
    oemRef:'GM 13275210 / 13275211 (Rear Outboard Belt Retractors 참고)',
    matingParts:['r7_parcel_shelf','r7_rear_belt_-4','r7_rear_belt_4'],
    fastening:'C필러/파셀 브래킷 M11 안전벨트 볼트 체결'
  });

  // =========================================================================
  // VERIFIED MECHANICAL INTERFACE CONNECTIONS (for R11 audit & test suite)
  // =========================================================================
  connections.push(
    {id:'cvvt-cam-intake',parts:['cam_in','r11_cvvt_phaser_in'],point:[2.64,2.16,.42],kind:'camshaft nose coaxial mount',toleranceMM:25},
    {id:'cvvt-cam-exhaust',parts:['cam_ex','r11_cvvt_phaser_ex'],point:[2.64,2.16,-.42],kind:'camshaft nose coaxial mount',toleranceMM:25},
    {id:'flexplate-crank',parts:['crank','r11_flywheel_flexplate'],point:[-2.32,-.86,0],kind:'crankshaft rear flange bolt circle',toleranceMM:15},
    {id:'flexplate-starter',parts:['r11_flywheel_flexplate','r9_starter'],point:[-2.24,-.65,-1.08],kind:'ring gear to starter pinion mesh envelope',toleranceMM:35},
    {id:'watts-center-pivot',parts:['rear_torsion_beam','r11_watts_pivot_bracket','r11_watts_bellcrank'],point:[0,-2.15,-25.62],kind:'torsion beam Watts center fulcrum',toleranceMM:25},
    {id:'watts-left-joint',parts:['r11_watts_bellcrank','r11_watts_link_L'],point:[0,-1.65,-25.72],kind:'Watts bellcrank upper eye joint',toleranceMM:10},
    {id:'watts-right-joint',parts:['r11_watts_bellcrank','r11_watts_link_R'],point:[0,-2.65,-25.72],kind:'Watts bellcrank lower eye joint',toleranceMM:10},
    {id:'rear-hub-disc-RL',parts:['brake_disc_RL','r11_hub_RL','r11_disc_hat_RL'],point:[-7.02,-2.10,-27.00],kind:'rear rotor hat to hub flange face',toleranceMM:15},
    {id:'rear-hub-disc-RR',parts:['brake_disc_RR','r11_hub_RR','r11_disc_hat_RR'],point:[7.02,-2.10,-27.00],kind:'rear rotor hat to hub flange face',toleranceMM:15},
    {id:'steering-ishaft-rack',parts:['steering_rack','r11_steering_pinion','r11_steering_ishaft'],point:[3.15,-1.40,-2.20],kind:'intermediate shaft lower U-joint to rack pinion',toleranceMM:25},
    {id:'crashbox-front-L',parts:['front_crashrail_L','r11_crashbox_FL','front_bumper_beam'],point:[-5.70,-1.05,6.80],kind:'front bumper crash energy path L',toleranceMM:55},
    {id:'crashbox-front-R',parts:['front_crashrail_R','r11_crashbox_FR','front_bumper_beam'],point:[5.70,-1.05,6.80],kind:'front bumper crash energy path R',toleranceMM:55},
    {id:'exhaust-vband-turbo',parts:['turbo','downpipe','r11_exhaust_vband'],point:[-.72,.44,-1.96],kind:'turbine outlet V-band seal',toleranceMM:35},
    {id:'fuel-lockring-pump',parts:['fuel_pump','fuel_tank','r11_fuel_lockring'],point:[-2.00,-1.62,-22.00],kind:'in-tank fuel module top flange',toleranceMM:25}
  );

  next.push(...added);

  // Apply Class-A 2014 Chevrolet Cruze (J300) sculpted exterior surfacing across all body panels
  const sculpted = applyCruze2014Exterior(next);
  const finalParts = sculpted.parts;
  for(const ep of sculpted.added){
    added.push(ep);
    groups[G_EXT]=(groups[G_EXT]||0)+1;
  }

  // Enrich all parts with R11 PBR materials and R11 service stages without altering existing R10 mechanical geometry
  for(const p of finalParts){
    p.meta.material=materialForR11(p);
    const svc=serviceGroupForR11(p);
    if(svc){p.meta.service=svc[0];p.meta.serviceStage=svc[1];}
  }

  return {
    parts:finalParts,
    added:added.map(p=>p.id),
    addedCount:added.length,
    groups,
    connections,
    dimensions:R11_DIMENSIONS,
    systemSpecs:R11_SYSTEM_SPECS,
    limits:[
      'R11 sculpts the 2014 Chevrolet Cruze 1.4T (J300 / Delta II) Class-A parametric exterior silhouette and expands internal assemblies to 1,020+ objects while preserving R4–R10 archives and calibrated 4605×1790×1475mm exterior envelope.',
      'Part numbers and material specs reference public GM J300/LUJ/6T40 technical literature and US replacement catalogs; Korean VIN/RPO fitment, CAD tolerances, FEA stress and full-mesh interference remain uncertified.'
    ]
  };
}

export function motionDescriptorR11(p,state){
  const u=p.meta||{}, ops=[];
  const travel=(state.travel||0)/SCALE.mmPerUnit;

  // Watts linkage bellcrank rotates around Z at center pivot during suspension travel
  if(u.r11WattsBellcrank){
    ops.push({kind:'translate',value:[0,travel,0]});
    ops.push({kind:'rotateZ',pivot:[WATTS_PIVOT[0],WATTS_PIVOT[1]+travel,WATTS_PIVOT[2]],angle:-travel*.38});
  }

  // Watts lateral link rods stay pinned at outer chassis mounts and articulate with bellcrank ends
  if(u.r11WattsLink){
    const {from,to,side}=u.r11WattsLink;
    const angle=-travel*.38;
    const dx=to[0]-WATTS_PIVOT[0], dy=to[1]-WATTS_PIVOT[1];
    const c=Math.cos(angle), s=Math.sin(angle);
    const target=[
      WATTS_PIVOT[0]+c*dx-s*dy,
      WATTS_PIVOT[1]+travel+s*dx+c*dy,
      to[2]
    ];
    ops.push({kind:'link',from,to,target});
  }

  // Rear torsion beam center bracket follows rear axle travel
  if(u.r11RearAxle && travel!==0){
    ops.push({kind:'translate',value:[0,travel,0]});
  }

  // Driver steering wheel airbag rotates with steering wheel
  if(u.r11SteerWheel){
    ops.push({kind:'rotateZ',pivot:[4.4,3.1,-8.4],angle:-(state.steer||0)*Math.PI/180*4});
  }

  // Windshield wipers sweep smoothly across windshield when enabled
  if(u.r11Wiper && state.wiperAngle){
    ops.push({kind:'rotateZ',pivot:u.r11Wiper.pivot,angle:state.wiperAngle*(1-u.r11Wiper.phase)});
  }

  return ops;
}

export function serviceOffsetR11(p,service,progress){
  if(p.meta?.service!==service||progress===0) return [0,0,0];
  const stage=p.meta.serviceStage||0, t=Math.max(0,Math.min(1,progress*4-stage)), c=center(p);
  if(service==='rear_susp'){
    return [Math.sign(c[0]||1)*(stage<2?2.4+stage*.8:stage===2?1.2:0)*t, (stage===2?-1.4:stage===3?-2.6:0)*t, (stage===2?-2.2:stage===3?-1.2:0)*t];
  }
  if(service==='exhaust_fuel'){
    return [(stage===3?-2.2:stage===1?1.2:0)*t, -(1.2+stage*1.05)*t, (stage===1?-2.4:stage===2?1.4:0)*t];
  }
  return [0,0,0];
}
