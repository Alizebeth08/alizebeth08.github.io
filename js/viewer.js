import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

/* Per-model settings.
   rig 'names'  : gear train worked out from part names (gearbox)
   rig 'groups' : rotating groups exported with the model (window.__RIGS)
   highlight    : parts that the "Highlight electronics" button picks out */
const CONFIG = {
  'frc-gearbox': { rig:'names', outputKeys:['72t 20dp','Shaft','Hub Sprocket'], pinionKey:'11t 20dp', followPinion:['CIM key'],
                   ratio:72/11, motorFreeRPM:5840, motorLabel:'MiniCIM', hideKey:'Minicim', hideLabel:'motors', custom:/^Drivetrain P0/ },
  'intake-offseason': { rig:'groups', custom:/^(Part 1|Piece|Roller Assembly)/ },
  'intake-early': { rig:'groups', hideKey:'NEO', hideLabel:'motors' },
  'intake-first': { hideKey:'NEO', hideLabel:'motors' },
  'climb': { custom:/^Part 1/, color:'#4F7CAC', rig:'arm', joints:[
      { label:'Arm', center:[-0.0797,0.0045,0.0720], axis:[0,1,0], nodes:[7,9,17,11,13], min:-85, max:5 },
      { label:'Upper arm', center:[-0.0955,0.0043,0.3821], axis:[0,1,0], nodes:[15,1], parent:0, min:0, max:150 } ] },
  'asu-bag-mount': {},
  'asu-bottle-clip': {},
  'ucla-arm': { yUp:true, color:'#7D8CA3', rig:'arm', demo:true, joints:[
      { label:'Base', center:[0.0232,-0.2654,0.0332], axis:[0,1,0], nodes:[7, 9, 68, 70, 74], min:-180, max:180, amp:60 },
      { label:'Shoulder', center:[0.0434,-0.1187,0.0322], axis:[1,0,0], nodes:[1, 27, 31, 72], parent:0, min:-90, max:90, amp:25 },
      { label:'Elbow', center:[-0.0071,0.0530,-0.1752], axis:[1,0,0], nodes:[18, 20, 22, 24, 29], parent:1, min:-120, max:120, amp:35 },
      { label:'Wrist', center:[0.0131,-0.0005,-0.3613], axis:[0,0,1], nodes:[34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64], parent:2, min:-180, max:180, amp:90 },
      { label:'Finger 1', grip:true, center:[0.03228, -0.03121, -0.43491], axis:[0.6482, 0.7615, 0.0], nodes:[52, 38, 50, 58], parent:3, min:-40, max:40 },
      { label:'Finger 2', grip:true, center:[-0.01088, -0.02678, -0.4337], axis:[0.446, -0.895, 0.0], nodes:[60, 40, 34, 36], parent:3, min:-40, max:40 },
      { label:'Finger 3', grip:true, center:[0.01408, 0.00741, -0.44861], axis:[-0.9964, 0.0845, 0.0], nodes:[62, 48, 42, 46], parent:3, min:-40, max:40 } ] },
  'fusion-chassis': { highlight:/Kutu Profil|16 inch 1x2|Belly Pan|intake/i, hlLabel:'Highlight my parts' },
  'chassis': { highlight:/Roborio|Battery|Power Module|PDP|Falcon|CANcoder|Talon/i }
};

const cache = {};
function loadData(key){
  if(cache[key]) return cache[key];
  cache[key] = new Promise((res,rej)=>{
    if(window.__MODELS && window.__MODELS[key]) return res(window.__MODELS[key]);
    const sc=document.createElement('script'); sc.src='models/'+key+'.js';
    sc.onload=()=>res(window.__MODELS[key]); sc.onerror=rej; document.head.appendChild(sc);
  }).then(b64=>{
    const bin=atob(b64); const buf=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) buf[i]=bin.charCodeAt(i);
    return buf.buffer;
  });
  return cache[key];
}
function el(tag, cls, html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }

async function mount(host){
  if(host.dataset.mounted) return; host.dataset.mounted='1';
  const full = host.dataset.ui==='full';
  const key=host.dataset.model, cfg=CONFIG[key]||{};
  const status=el('div','mv-status','Loading 3D model…'); host.appendChild(status);
  try{
    const buffer=await loadData(key);
    const gltf=await new Promise((res,rej)=>new GLTFLoader().parse(buffer,'',res,rej));
    status.remove();

    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.NeutralToneMapping||THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    const scene=new THREE.Scene();
    scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),0.04).texture;
    scene.add(new THREE.HemisphereLight(0xffffff,0x8a94a3,0.9));
    const dl=new THREE.DirectionalLight(0xffffff,1.4); dl.position.set(2,3,2); scene.add(dl);
    const dl2=new THREE.DirectionalLight(0xffffff,0.5); dl2.position.set(-2,1,-1.5); scene.add(dl2);

    const root=gltf.scene;
    const assoc=gltf.parser.associations, json=gltf.parser.json;
    const nodeObj={}; root.traverse(o=>{ const a=assoc.get(o); if(a&&a.nodes!=null) nodeObj[a.nodes]=o; });
    const occName=o=>{ for(let x=o;x;x=x.parent){ const a=assoc.get(x); if(a&&a.nodes!=null){ const n=json.nodes[a.nodes].name||''; if(n.startsWith('occurrence of ')) return n.slice(14); } } for(let x=o;x;x=x.parent){ const a=assoc.get(x); const n=a&&a.nodes!=null?(json.nodes[a.nodes].name||''):''; if(n) return n.replace(/:\d+$/,''); } return null; };
    const occPath=o=>{ const r=[]; for(let x=o;x;x=x.parent){ const a=assoc.get(x); if(a&&a.nodes!=null&&json.nodes[a.nodes].name) r.push(json.nodes[a.nodes].name); } return r.join('/'); };

    // Onshape-like shading: creased normals where the file has none, dark edge lines
    const geoCache=new Map(), edgeCache=new Map(), meshes=[];
    const edgeMat=new THREE.LineBasicMaterial({color:0x1b2330,transparent:true,opacity:0.5});
    root.traverse(o=>{
      if(!o.isMesh) return;
      meshes.push(o);
      if(!o.geometry.attributes.normal){
        if(!geoCache.has(o.geometry)) geoCache.set(o.geometry,toCreasedNormals(o.geometry,Math.PI/5));
        o.geometry=geoCache.get(o.geometry);
      }
      o.material=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{ m=m.clone(); if(cfg.color) m.color.set(cfg.color); else { const hsl={}; m.color.getHSL(hsl); if(hsl.l>0.6) m.color.setHSL(hsl.h,Math.min(hsl.s*1.2,1),0.6); } m.metalness=0.15; m.roughness=0.55; m.side=THREE.DoubleSide; m.polygonOffset=true; m.polygonOffsetFactor=1; m.polygonOffsetUnits=1; return m; });
      if(o.material.length===1) o.material=o.material[0];
      if(!edgeCache.has(o.geometry)) edgeCache.set(o.geometry,new THREE.EdgesGeometry(o.geometry,28));
      const lines=new THREE.LineSegments(edgeCache.get(o.geometry),edgeMat); lines.raycast=()=>{}; o.add(lines);
      o.userData.part=occName(o); o.userData.path=occPath(o);
    });

    const world=new THREE.Group(); scene.add(world); world.add(root); root.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(root), c=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3()).length();
    root.position.sub(c); root.updateMatrixWorld(true);

    /* --- moving parts --- */
    const movers=[]; // {pivot, axis, k}
    const makePivot=center=>{ const pv=new THREE.Group(); pv.position.copy(center); world.add(pv); pv.updateMatrixWorld(true); return pv; };
    if(cfg.rig==='names'){
      const occ=[]; root.traverse(o=>{ const a=assoc.get(o); if(a&&a.nodes!=null){ const n=json.nodes[a.nodes].name||''; if(n.startsWith('occurrence of ')) occ.push({o,n:n.slice(14)}); } });
      const bb=o=>new THREE.Box3().setFromObject(o);
      const gear=occ.find(x=>x.n.includes(cfg.outputKeys[0]));
      if(gear){
        const gb=bb(gear.o), ge=gb.getSize(new THREE.Vector3());
        const ai=[ge.x,ge.y,ge.z].indexOf(Math.min(ge.x,ge.y,ge.z)), axis=new THREE.Vector3().setComponent(ai,1);
        const flat=v=>{ const w=v.clone(); w.setComponent(ai,0); return w; };
        const oc=gb.getCenter(new THREE.Vector3());
        const out={pivot:makePivot(oc),axis,k:1}; movers.push(out);
        occ.filter(x=>cfg.outputKeys.some(k=>x.n.includes(k))).forEach(x=>out.pivot.attach(x.o));
        const pins=[];
        occ.filter(x=>x.n.includes(cfg.pinionKey)).forEach(x=>{ const pc=bb(x.o).getCenter(new THREE.Vector3()); const m={pivot:makePivot(pc),axis,k:-cfg.ratio,center:pc}; m.pivot.attach(x.o); pins.push(m); movers.push(m); });
        occ.filter(x=>cfg.followPinion.some(k=>x.n.includes(k))).forEach(x=>{ const kc=bb(x.o).getCenter(new THREE.Vector3()); let best=null,bd=1e9; pins.forEach(p=>{const d=flat(kc).distanceTo(flat(p.center)); if(d<bd){bd=d;best=p;}}); if(best&&bd<0.01) best.pivot.attach(x.o); });
      }
    } else if(cfg.rig==='groups' && window.__RIGS && window.__RIGS[key]){
      window.__RIGS[key].forEach(g=>{
        const center=new THREE.Vector3(...g.center).sub(c);
        const m={pivot:makePivot(center),axis:new THREE.Vector3(...g.axis),k:g.k};
        g.nodes.forEach(n=>{ if(nodeObj[n]) m.pivot.attach(nodeObj[n]); });
        movers.push(m);
      });
    }
    const joints=[];
    if(cfg.rig==='arm'){
      cfg.joints.forEach((j,ji)=>{
        const pv=makePivot(new THREE.Vector3(...j.center).sub(c));
        j.nodes.forEach(n=>{ if(nodeObj[n]) pv.attach(nodeObj[n]); });
        joints.push({pv,axis:new THREE.Vector3(...j.axis),j,angle:0});
        pv.userData.joint=ji;
      });
      cfg.joints.forEach((j,ji)=>{ if(j.parent!=null) joints[j.parent].pv.attach(joints[ji].pv); });
    }
    const setJoint=(ji,deg)=>{ const J=joints[ji]; J.angle=Math.max(J.j.min,Math.min(J.j.max,deg)); J.pv.quaternion.setFromAxisAngle(J.axis,THREE.MathUtils.degToRad(J.angle)); if(J.input) J.input.value=J.angle; };
    const jointOf=o=>{ for(let x=o;x;x=x.parent){ if(x.userData&&x.userData.joint!=null) return x.userData.joint; } return null; };
    movers.forEach(m=>m.pivot.userData.k=m.k);
    if(!cfg.yUp) world.rotation.x=-Math.PI/2; world.updateMatrixWorld(true);   // Onshape is Z-up, the viewer is Y-up
    let base=0;
    const setAngle=a=>{ base=a; movers.forEach(m=>m.pivot.quaternion.setFromAxisAngle(m.axis,a*m.k)); };
    const kOf=o=>{ for(let x=o;x;x=x.parent){ if(x.userData&&x.userData.k!=null) return x.userData.k; } return null; };

    /* --- camera --- */
    const cam=new THREE.PerspectiveCamera(32,1,size/100,size*100);
    const fitR=size/2/Math.sin(THREE.MathUtils.degToRad(16))*0.95; const home=new THREE.Vector3(1,0.6,1).normalize().multiplyScalar(fitR);
    // fit: move the camera until the whole model sits inside the frame
    const fitBox=new THREE.Box3().setFromObject(world), corners=[];
    for(const x of [fitBox.min.x,fitBox.max.x]) for(const y of [fitBox.min.y,fitBox.max.y]) for(const z of [fitBox.min.z,fitBox.max.z]) corners.push(new THREE.Vector3(x,y,z));
    const fit=()=>{ const w=host.clientWidth||600,h=host.clientHeight||400; cam.aspect=w/h; cam.updateProjectionMatrix();
      for(let i=0;i<40;i++){ cam.position.copy(home); cam.lookAt(0,0,0); cam.updateMatrixWorld(true);
        let m=0; corners.forEach(c=>{ const p=c.clone().project(cam); m=Math.max(m,Math.abs(p.x),Math.abs(p.y)); });
        if(m>0.9) home.multiplyScalar(1.06); else if(m<0.75) home.multiplyScalar(0.96); else break; } };
    fit();
    cam.position.copy(home);
    const ctl=new OrbitControls(cam,renderer.domElement);
    ctl.enableDamping=true; ctl.autoRotate=true; ctl.autoRotateSpeed=1.2; ctl.minDistance=size*0.15; ctl.maxDistance=size*4;
    ctl.addEventListener('start',()=>{ctl.autoRotate=false});
    if(host.hasAttribute('data-nozoom')) ctl.enableZoom=false;

    /* --- UI --- */
    let running=!full && movers.length>0, speed=full?0:0.6;
    const tip=el('div','mv-tip'); host.appendChild(tip);
    if(full){
      const bar=el('div','mv-bar');
      if(movers.length){
        const run=el('button','mv-btn',cfg.rig==='names'?'▶ Run motors':'▶ Run intake');
        const lbl=cfg.rig==='names'?'motors':'intake';
        run.onclick=()=>{ running=!running; speed=running?0.9:0; run.textContent=running?'❚❚ Stop '+lbl:'▶ Run '+lbl; };
        bar.append(run);
      }
      if(cfg.hideKey){
        const hid=[]; root.traverse(o=>{ const a=assoc.get(o); if(a&&a.nodes!=null&&(json.nodes[a.nodes].name||'').startsWith('occurrence of '+cfg.hideKey)) hid.push(o); });
        if(hid.length){ const b=el('button','mv-btn ghost','Hide '+cfg.hideLabel); b.onclick=()=>{ const v=!hid[0].visible; hid.forEach(m=>m.visible=v); b.textContent=(v?'Hide ':'Show ')+cfg.hideLabel; }; bar.append(b); }
      }
      if(cfg.highlight){
        const hl=cfg.hlLabel||'Highlight electronics'; const b=el('button','mv-btn',hl); let on=false;
        b.onclick=()=>{ on=!on; b.textContent=on?'Show everything':hl;
          meshes.forEach(o=>{ const isE=cfg.highlight.test((o.userData.part||'')+'/'+(o.userData.path||'')); (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(!m.userData.c0) m.userData.c0=m.color.clone(); m.transparent=on&&!isE; m.opacity=on&&!isE?0.12:1; m.depthWrite=!(on&&!isE); m.color.copy(m.userData.c0); if(on&&isE) m.color.lerp(new THREE.Color(0xffa733),0.35); }); o.children.forEach(l=>{ if(l.isLineSegments) l.visible=!(on&&!isE); }); });
        };
        bar.append(b);
      }
      if(joints.length){
        if(cfg.demo){ const pb=el('button','mv-btn','▶ Play motion'); let on=false, raf=null, t0=0;
          pb.onclick=()=>{ on=!on; pb.textContent=on?'❚❚ Stop':'▶ Play motion'; cancelAnimationFrame(raf); if(on){ t0=performance.now(); const start=joints.map(J=>J.angle);
            (function step(t){ const s=(t-t0)/1000; joints.forEach((J,i)=>setJoint(i, J.j.grip ? (cfg.gripSign||1)*J.j.max*(0.5+0.5*Math.sin(s*1.7)) : start[i]*Math.max(0,1-s)+(J.j.amp||30)*Math.sin(s*0.9+i*1.3)*Math.min(1,s))); raf=requestAnimationFrame(step); })(t0); } };
          bar.append(pb); }
        else {
        const mv=el('button','mv-btn','▼ Lower arm'); let down=false, anim=null;
        mv.onclick=()=>{ down=!down; mv.textContent=down?'▲ Raise arm':'▼ Lower arm'; const from=joints[0].angle, to=down?joints[0].j.min:0, t0=performance.now();
          cancelAnimationFrame(anim); (function step(t){ const k=Math.min(1,(t-t0)/1200), e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; setJoint(0,from+(to-from)*e); if(k<1) anim=requestAnimationFrame(step); })(t0); };
        bar.append(mv); }
        const grips=joints.filter(J=>J.j.grip);
        if(grips.length){ const w=el('label','mv-slider','Grip '); const r=document.createElement('input'); r.type='range'; r.min=0; r.max=100; r.value=0; r.oninput=()=>joints.forEach((J,ji)=>{ if(J.j.grip) setJoint(ji,(cfg.gripSign||1)*J.j.max*r.value/100); }); w.append(r); bar.append(w); }
        joints.forEach((J,ji)=>{ if(J.j.grip) return; const w=el('label','mv-slider',J.j.label+' '); const r=document.createElement('input'); r.type='range'; r.min=J.j.min; r.max=J.j.max; r.value=0; r.oninput=()=>setJoint(ji,+r.value); J.input=r; w.append(r); bar.append(w); });
      }
      const reset=el('button','mv-btn ghost','Reset view'); reset.onclick=()=>{ cam.position.copy(home); ctl.target.set(0,0,0); ctl.update(); };
      bar.append(reset);
      if(cfg.ratio){ const r=el('div','mv-read'); const o=Math.round(cfg.motorFreeRPM/cfg.ratio); r.innerHTML=`<b>${cfg.ratio.toFixed(2)} : 1</b> · ${cfg.motorLabel} ${cfg.motorFreeRPM.toLocaleString('en')} RPM → output <b>${o.toLocaleString('en')} RPM</b> <span>(free speed)</span>`; bar.append(r); }
      (host.parentNode&&host.parentNode.classList.contains('vbox')?host.parentNode:host).appendChild(bar);
      host.appendChild(el('div','mv-hint', joints.length?'Drag the arm or use the controls to move it':movers.length?'Drag a gear, pulley or roller to turn the mechanism · drag elsewhere to orbit · scroll to zoom':'Drag to orbit · scroll to zoom · hover a part to see its name'));
    }

    /* --- pointer: drag moving parts, hover names --- */
    const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
    const visible=o=>{ for(let x=o;x;x=x.parent){ if(!x.visible) return false; } return true; };
    const pick=e=>{ const r=renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(ndc,cam); const h=ray.intersectObjects(meshes,false).find(h=>visible(h.object)&&!(h.object.material.transparent&&h.object.material.opacity<0.5)); return h?h.object:null; };
    let drag=null;
    host.addEventListener('pointerdown',e=>{
      if((!movers.length&&!joints.length)||e.target.closest('.mv-bar')) return;
      const o=pick(e), jn=o&&jointOf(o);
      if(jn!=null){ e.stopPropagation(); ctl.autoRotate=false; drag={x:e.clientX,y:e.clientY,joint:jn,start:joints[jn].angle}; host.setPointerCapture(e.pointerId); host.style.cursor='grabbing'; return; }
      const k=o&&kOf(o);
      if(k){ e.stopPropagation(); ctl.autoRotate=false; drag={x:e.clientX,y:e.clientY,k,start:base}; host.setPointerCapture(e.pointerId); host.style.cursor='grabbing'; }
    },true);
    host.addEventListener('pointermove',e=>{
      if(drag){ const d=((e.clientX-drag.x)-(e.clientY-drag.y))*0.012; if(drag.joint!=null) setJoint(drag.joint,drag.start+THREE.MathUtils.radToDeg(d)*0.6); else setAngle(drag.start+d/drag.k); return; }
      if(e.buttons||!full&&!host.matches(':hover')){ tip.style.opacity=0; return; }
      const o=pick(e); const n=o&&o.userData.part;
      if(n){ tip.innerHTML=n+(cfg.custom&&cfg.custom.test(n)?' <em>· custom part</em>':'')+(kOf(o)?' <em>· drag to turn</em>':'')+(jointOf(o)!=null?' <em>· drag to move</em>':''); const r=host.getBoundingClientRect(); tip.style.left=Math.min(e.clientX-r.left+14,r.width-200)+'px'; tip.style.top=(e.clientY-r.top+14)+'px'; tip.style.opacity=1; }
      else tip.style.opacity=0;
      host.style.cursor=(o&&(kOf(o)||jointOf(o)!=null))?'grab':'';
    });
    host.addEventListener('pointerup',()=>{ if(drag){ drag=null; host.style.cursor=''; } });
    host.addEventListener('pointerleave',()=>{ tip.style.opacity=0; });

    function resize(){ const w=host.clientWidth,h=host.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    new ResizeObserver(resize).observe(host); resize();
    host.dataset.rig=movers.length;
    const clock=new THREE.Clock();
    (function loop(){ if(!host.isConnected){ renderer.dispose(); return; } requestAnimationFrame(loop); const dt=Math.min(clock.getDelta(),0.05); if(host.dataset.vis==='0') return; if(running&&!drag) setAngle(base+dt*speed); ctl.update(); renderer.render(scene,cam); })();
  }catch(e){ status.textContent='3D model could not be loaded.'; console.error(e); }
}
const io=new IntersectionObserver(es=>es.forEach(e=>{ e.target.dataset.vis=e.isIntersecting?'1':'0'; if(e.isIntersecting) mount(e.target); }),{rootMargin:'250px'});
document.querySelectorAll('.mv[data-model]').forEach(h=>io.observe(h));
