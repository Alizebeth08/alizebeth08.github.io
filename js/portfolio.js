/* small helpers for the portfolio pages */
(function(){
  const svg=document.getElementById('iaPlot'); if(!svg) return;
  const W=320,H=180,L=28,R=8,T=24,B=22, N=100;
  const s=t=>10*t**3-15*t**4+6*t**5, v=t=>30*t*t*(1-t)**2, a=t=>60*t*(1-t)*(1-2*t);
  const X=t=>L+t*(W-L-R), Y=(y,min,max)=>T+(1-(y-min)/(max-min))*(H-T-B);
  const path=(f,min,max)=>Array.from({length:N+1},(_,i)=>{const t=i/N;return (i?'L':'M')+X(t).toFixed(1)+','+Y(f(t),min,max).toFixed(1)}).join('');
  const grid=`<line x1="${L}" y1="${Y(0,-6,6)}" x2="${W-R}" y2="${Y(0,-6,6)}" stroke="#DDE3EB"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H-B}" stroke="#DDE3EB"/>`;
  svg.innerHTML=grid+
    `<path d="${path(t=>s(t)*6,-6,6)}" fill="none" stroke="#1F3A5F" stroke-width="2"/>`+
    `<path d="${path(t=>v(t)*3.2,-6,6)}" fill="none" stroke="#2A7F80" stroke-width="2"/>`+
    `<path d="${path(a,-6,6)}" fill="none" stroke="#E08A2B" stroke-width="2" stroke-dasharray="4 3"/>`+
    `<text x="${W-R}" y="${H-6}" font-size="10" text-anchor="end" fill="#5B6878">normalised time τ</text>`+
    `<text x="${L+6}" y="14" font-size="10" fill="#1F3A5F">● position s</text>`+
    `<text x="${L+80}" y="14" font-size="10" fill="#2A7F80">● velocity s′</text>`+
    `<text x="${L+158}" y="14" font-size="10" fill="#E08A2B">● acceleration s″</text>`;
  const D=1.920, w=3.61, Tw=15*D/(8*w), aCrit=128*w*w/(45*Math.sqrt(3)*D), Ts=D/w;
  const inp=document.getElementById('iaAlpha'), out=document.getElementById('iaOut'), vv=document.getElementById('iaAlphaV');
  const upd=()=>{ const al=+inp.value, Ta=Math.sqrt(10*D/(Math.sqrt(3)*al)), Tm=Math.max(Ta,Tw);
    vv.textContent=al.toFixed(1)+' rad/s²';
    out.innerHTML=`Minimum duration <b>${Tm.toFixed(2)} s</b> · decided by the <b>${Ta>Tw?'acceleration':'velocity'} limit</b><br>`+
      `${(Tm/Ts).toFixed(2)}× the bound T* = ${Ts.toFixed(2)} s · critical α ≈ ${aCrit.toFixed(1)} rad/s²`; };
  inp.addEventListener('input',upd); upd();
})();
document.querySelectorAll('.tl-fig.tabs').forEach(f=>{const b=f.querySelectorAll('.tabbar button'),p=f.querySelectorAll('.tabp');b.forEach(x=>x.onclick=()=>{b.forEach(y=>y.classList.remove('on'));p.forEach(y=>y.classList.remove('on'));x.classList.add('on');p[+x.dataset.t].classList.add('on');});});
document.querySelectorAll('.tl-fig img').forEach(im=>im.addEventListener('click',()=>{const d=document.createElement('div');d.className='lightbox';d.innerHTML='<img alt="">';d.firstChild.src=im.src;d.onclick=()=>d.remove();document.body.append(d);}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.lightbox').forEach(x=>x.remove());});
