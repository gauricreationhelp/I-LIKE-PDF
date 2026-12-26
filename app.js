(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n>=1048576?(n/1048576).toFixed(2)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const web=/^https?:/.test(location.protocol);
const sb=window.supabase?supabase.createClient('https://dkldxxnixsyvowaypiec.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRrbGR4eG5peHN5dm93YXlwaWVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0OTQxMDYsImV4cCI6MjExMzA3MDEwNn0.dR5-udNhnt93AmJnq0XMyqZhjPRmxeZ62Fst3IBY9pQ'):null;
let user=null;

/* menu */
const bg=$('.burger');if(bg)bg.onclick=()=>bg.setAttribute('aria-expanded',$('.hd').classList.toggle('open'));

/* mega menu */
const ab=$('#allbtn'),mg=$('#mega');
if(ab){
  const t=o=>{mg.hidden=!o;ab.setAttribute('aria-expanded',o)};
  ab.onclick=e=>{e.stopPropagation();t(mg.hidden)};
  document.addEventListener('click',e=>{if(!mg.hidden&&!mg.contains(e.target))t(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mg.hidden){t(false);ab.focus()}});
}

/* home: category filter */
const pills=$('#pills');
if(pills)pills.onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('button',pills).forEach(x=>x.classList.toggle('on',x===b));$$('#tools .card').forEach(c=>c.hidden=b.dataset.c!=='all'&&c.dataset.c!==b.dataset.c)};

/* ---------- login ---------- */
const friendly=e=>{const m=String(e&&e.message||e).toLowerCase();
  if(m.includes('fetch')||m.includes('network'))return 'Cannot reach the server. Check your internet connection and open this site from its real web address, not from a preview window.';
  if(m.includes('rate limit'))return 'Too many emails were sent. Wait a few minutes and try again.';
  if(m.includes('already registered'))return 'This email already has an account. Log in instead.';
  if(m.includes('invalid login'))return 'Wrong email or password.';
  if(m.includes('not confirmed'))return 'Confirm your email first. Open the link we sent you.';
  if(m.includes('password'))return 'Use a password with at least 6 characters.';
  return e.message||'Something went wrong. Try again.'};
const dlg=document.createElement('dialog');
dlg.innerHTML='<form id="af"><h2 id="at"></h2><label class="f" id="nl" for="nm">Name</label><input id="nm" type="text" autocomplete="name"><label class="f" for="em">Email</label><input id="em" type="email" required autocomplete="email"><label class="f" for="pw">Password</label><input id="pw" type="password" required minlength="6"><p id="am" class="am" role="alert"></p><button class="btn pri lg" id="sbm"></button><p class="sw"><span id="st"></span> <button type="button" class="lnk" id="sw"></button> &middot; <button type="button" class="lnk" id="cx">Close</button></p></form>';
document.body.append(dlg);
let signup=false;
function setMode(s){signup=s;$('#at').textContent=s?'Create your account':'Log in';$('#nl').hidden=$('#nm').hidden=!s;$('#sbm').textContent=s?'Create account':'Log in';$('#st').textContent=s?'Already have an account?':'New here?';$('#sw').textContent=s?'Log in':'Create account';$('#am').textContent='';$('#pw').autocomplete=s?'new-password':'current-password'}
const who=$('#who');
function drawWho(){who.innerHTML=user?'<a class="btn" href="my-files.html">My files</a><button class="btn" id="out">Log out</button>':'<button class="btn pri" id="in">Log in</button>'}
who.onclick=e=>{if(e.target.id==='in'){setMode(false);dlg.showModal()}if(e.target.id==='out'&&sb)sb.auth.signOut()};
$('#sw').onclick=()=>setMode(!signup);
$('#cx').onclick=()=>dlg.close();
$('#af').onsubmit=async e=>{
  e.preventDefault();const b=$('#sbm'),am=$('#am');b.disabled=true;am.className='am';am.textContent='';
  try{
    if(!sb)throw Error('Failed to fetch');
    const email=$('#em').value.trim(),password=$('#pw').value;
    const r=signup?await sb.auth.signUp({email,password,options:{data:{full_name:$('#nm').value.trim()},...(web?{emailRedirectTo:location.href.replace(/[?#].*$|[^/]*$/g,'')}:{})}}):await sb.auth.signInWithPassword({email,password});
    if(r.error)throw r.error;
    if(signup&&r.data.user&&r.data.user.identities&&!r.data.user.identities.length)throw Error('User already registered');
    if(!r.data.session){am.className='am ok';am.textContent='Account created. We sent a confirmation link to your email. Open it, then log in.'}
    else{dlg.close();$('#pw').value=''}
  }catch(err){am.textContent=friendly(err)}
  b.disabled=false;
};
if(sb)sb.auth.onAuthStateChange((_e,s)=>{user=s?s.user:null;drawWho();if(window.onUser)setTimeout(window.onUser,0)});
drawWho();

/* ---------- My files ---------- */
const hl=$('#hlist');let hist=[];
async function loadHistory(){
  if(!user){hl.innerHTML='<div class="msg">Log in to see the files you have processed.</div>';return}
  const {data,error}=await sb.from('file_history').select('*').order('created_at',{ascending:false}).limit(100);
  if(error){hl.innerHTML=`<div class="msg err">${esc(error.message)}</div>`;return}
  hist=data;
  hl.innerHTML=data.length?data.map(h=>`<div class="row"><div><b>${esc(h.output_name)}</b><br><small class="mu">${esc(h.tool)} from ${esc(h.input_names.join(', '))}. ${fmt(h.input_size||0)} to ${fmt(h.output_size||0)}. ${new Date(h.created_at).toLocaleString()}</small></div><div><button class="btn" data-dl="${h.id}">Download</button><button class="btn" data-del="${h.id}">Delete</button></div></div>`).join(''):'<div class="msg">No files yet. Use any tool while logged in and the result is saved here.</div>';
}
if(hl){
  window.onUser=loadHistory;
  hl.onclick=async e=>{
    const b=e.target.closest('button');if(!b)return;
    const h=hist.find(x=>x.id===(b.dataset.dl||b.dataset.del));if(!h)return;
    if(b.dataset.dl){
      b.disabled=true;
      const {data,error}=await sb.storage.from('pdf-files').createSignedUrl(h.output_path,60,{download:h.output_name});
      if(error)alert(error.message);else{const a=document.createElement('a');a.href=data.signedUrl;a.click()}
      b.disabled=false;
    }else if(confirm('Delete this file from My files?')){
      b.disabled=true;
      await sb.storage.from('pdf-files').remove([h.output_path]);
      const {error}=await sb.from('file_history').delete().eq('id',h.id);
      if(error)alert(error.message);
      loadHistory();
    }
  };
}

/* ---------- PDF tools (run inside the browser) ---------- */
const ws=$('#ws');
if(ws){
  const key=ws.dataset.tool,multi=ws.dataset.multi==='1',exts=ws.dataset.accept.split(',');
  const {PDFDocument:PD,StandardFonts,rgb,degrees}=window.PDFLib||{};
  const status=m=>{$('#res').innerHTML=`<div class="msg" role="status">${esc(m)}</div>`};
  const base=f=>f.name.replace(/\.[^.]+$/,'');
  const load=async f=>{const d=await PD.load(await f.arrayBuffer(),{ignoreEncryption:true});if(d.isEncrypted)throw Error('This PDF is password protected. Remove the password first.');return d};
  const pdfOut=async(d,name)=>({blob:new Blob([await d.save()],{type:'application/pdf'}),name});
  const pages=(s,n,blank)=>{
    if(!s.trim()){if(blank)return[...Array(n).keys()];throw Error('Enter the page numbers, for example 1-3, 5.')}
    const out=[];
    for(const part of s.split(',')){
      const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if(!m)throw Error(`"${part.trim()}" is not a valid page range.`);
      const a=+m[1],b=+(m[2]||m[1]);
      if(a<1||b>n||a>b)throw Error(`This PDF has ${n} pages. Use numbers from 1 to ${n}.`);
      for(let i=a;i<=b;i++)out.push(i-1);
    }
    return out;
  };
  const render=async(pg,sc,q)=>{
    const vp=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    await pg.render({canvasContext:x,viewport:vp}).promise;
    return new Promise(r=>c.toBlob(r,'image/jpeg',q));
  };
  const GENERIC=/^(g_d\d+_f\d+|f\d+|font\d*)$/i;
  const wordFont=(raw,fb)=>{
    const n=String(raw||'').replace(/^[A-Z]{6}\+/,'').replace(/[-,_ ]?(bold|italic|oblique|regular|roman|semibold|black|light|medium|condensed|bd|it)+.*$/i,'').replace(/(PSMT|MT|PS)$/,'');
    if(/arial|helvet/i.test(n))return 'Arial';if(/times/i.test(n))return 'Times New Roman';if(/courier/i.test(n))return 'Courier New';
    if(!n||GENERIC.test(n))return fb==='serif'?'Times New Roman':fb==='monospace'?'Courier New':'Arial';
    return n.replace(/([a-z])([A-Z])/g,'$1 $2');
  };
  /* Chrome/Skia PDFs keep Hindi clusters in /ActualText, which pdf.js ignores. For those pages we read the text ourselves. */
  const AT=(()=>{
    const bytesOf=h=>{const b=[];for(let i=0;i+1<h.length;i+=2)b.push(parseInt(h.substr(i,2),16));return b};
    const utf16=h=>{const b=bytesOf(h);let s='';for(let i=b[0]===0xFE&&b[1]===0xFF?2:0;i+1<b.length;i+=2)s+=String.fromCharCode(b[i]<<8|b[i+1]);return s};
    const raw=st=>{const b=PDFLib.decodePDFRawStream(st).decode();let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return s};
    const unesc=t=>{let o='';for(let i=0;i<t.length;i++){const c=t[i];if(c!=='\\'){o+=c;continue}const n=t[++i];if(n==='n')o+='\n';else if(n==='r')o+='\r';else if(n==='t')o+='\t';else if(n==='b')o+='\b';else if(n==='f')o+='\f';else if(n>='0'&&n<='7'){let d=n;while(d.length<3&&t[i+1]>='0'&&t[i+1]<='7')d+=t[++i];o+=String.fromCharCode(parseInt(d,8)&255)}else if(n==='\n'||n==='\r'){if(n==='\r'&&t[i+1]==='\n')i++}else o+=n}return o};
    function cmap(txt){
      const m=new Map();
      for(const blk of txt.split('beginbfchar').slice(1))for(const x of blk.split('endbfchar')[0].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]*)>/g))m.set(parseInt(x[1],16),utf16(x[2]));
      for(const blk of txt.split('beginbfrange').slice(1))for(const x of blk.split('endbfrange')[0].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(<[0-9A-Fa-f]*>|\[[^\]]*\])/g)){
        const lo=parseInt(x[1],16),hi=parseInt(x[2],16);
        if(x[3][0]==='['){const a=[...x[3].matchAll(/<([0-9A-Fa-f]*)>/g)].map(y=>utf16(y[1]));for(let c=lo;c<=hi&&c-lo<a.length;c++)m.set(c,a[c-lo])}
        else{const d=utf16(x[3].slice(1,-1));for(let c=lo;c<=hi;c++)m.set(c,d.slice(0,-1)+String.fromCharCode(d.charCodeAt(d.length-1)+c-lo))}
      }
      return m;
    }
    function tokens(s){
      const T=[],n=s.length,D=/[\s\/<>\[\]()%]/;let i=0;
      while(i<n){
        const c=s[i];
        if(c===' '||c==='\n'||c==='\r'||c==='\t'||c==='\f'||c==='\0'){i++;continue}
        if(c==='%'){while(i<n&&s[i]!=='\n'&&s[i]!=='\r')i++;continue}
        if(c==='/'){let j=i+1;while(j<n&&!D.test(s[j]))j++;T.push({t:'n',v:s.slice(i+1,j)});i=j;continue}
        if(c==='<'){if(s[i+1]==='<'){T.push({t:'<<'});i+=2;continue}const j=s.indexOf('>',i);T.push({t:'h',v:s.slice(i+1,j).replace(/\s+/g,'')});i=j+1;continue}
        if(c==='>'){if(s[i+1]==='>'){T.push({t:'>>'});i+=2}else i++;continue}
        if(c==='['||c===']'){T.push({t:c});i++;continue}
        if(c==='('){let d=1,j=i+1;while(j<n&&d>0){if(s[j]==='\\')j++;else if(s[j]==='(')d++;else if(s[j]===')')d--;j++}T.push({t:'s',v:unesc(s.slice(i+1,j-1))});i=j;continue}
        let j=i;while(j<n&&!D.test(s[j]))j++;if(j===i){i++;continue}
        const w=s.slice(i,j);T.push(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)?{t:'#',v:+w}:{t:'o',v:w});i=j;
      }
      return T;
    }
    const nm=k=>PDFLib.PDFName.of(k),mul=(a,b)=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3],a[4]*b[0]+a[5]*b[2]+b[4],a[4]*b[1]+a[5]*b[3]+b[5]];
    function fontInfo(f){
      if(!(f instanceof PDFLib.PDFDict))return null;
      const sub=f.lookup(nm('Subtype')),base=f.lookup(nm('BaseFont')),bn=base&&base.asString?base.asString().slice(1):'';
      const tu=f.lookup(nm('ToUnicode')),info={map:tu?cmap(raw(tu)):null,b:/bold|black|heavy|semibold|demi/i.test(bn),i:/italic|oblique/i.test(bn),fam:wordFont(bn),two:false,w:()=>0};
      if(sub&&sub.asString()==='/Type0'){
        const enc=f.lookup(nm('Encoding'));if(!enc||!/^\/Identity-[HV]$/.test(enc.asString()))return null;
        const d=f.lookup(nm('DescendantFonts')).lookup(0),dw=d.lookup(nm('DW')),W=d.lookup(nm('W')),def=dw?dw.asNumber():1000,M=new Map();
        if(W instanceof PDFLib.PDFArray){let i=0;const n=W.size();while(i<n){const c=W.lookup(i).asNumber(),x=W.lookup(i+1);if(x instanceof PDFLib.PDFArray){for(let j=0;j<x.size();j++)M.set(c+j,x.lookup(j).asNumber());i+=2}else{const last=x.asNumber(),w=W.lookup(i+2).asNumber();for(let q=c;q<=last;q++)M.set(q,w);i+=3}}}
        info.two=true;info.w=c=>M.has(c)?M.get(c):def;
      }else{
        const fc=f.lookup(nm('FirstChar')),ws=f.lookup(nm('Widths'));
        if(!fc||!(ws instanceof PDFLib.PDFArray))return null;
        const first=fc.asNumber();info.w=c=>c-first>=0&&c-first<ws.size()?ws.lookup(c-first).asNumber():0;
      }
      return info;
    }
    /* text items (viewport coordinates) from the content stream, or null when we cannot be sure */
    function items(lib,idx,vp){
      try{
        const page=lib.getPage(idx),cs=page.node.Contents(),list=[];
        if(cs instanceof PDFLib.PDFArray)for(let i=0;i<cs.size();i++)list.push(cs.lookup(i));else if(cs)list.push(cs);
        const src=list.map(raw).join('\n').replace(/\bBI\b[\s\S]*?\bID\b[\s\S]*?\bEI\b/g,' ');
        if(!src.includes('ActualText'))return null;
        const res=page.node.Resources(),xo=res&&res.lookup(nm('XObject'));
        if(xo)for(const [k] of xo.entries()){const o=xo.lookup(k),st=o&&o.dict&&o.dict.lookup(nm('Subtype'));if(st&&st.asString()==='/Form')return null}
        const fonts={},fd=res&&res.lookup(nm('Font'));if(!fd)return null;
        for(const [k] of fd.entries())fonts[k.asString().slice(1)]=fontInfo(fd.lookup(k));
        const T=tokens(src),out=[];let lost=0;
        let ctm=[1,0,0,1,0,0],tm=[1,0,0,1,0,0],tlm=[1,0,0,1,0,0],fname='',fs=0,tc=0,tw=0,th=1,tl=0,rise=0;const gs=[],marks=[];let span=null;
        const VW=()=>mul(mul([1,0,0,1,0,rise],tm),ctm),V=()=>mul(VW(),vp.transform);
        const push=(s,v0,v1,f,size)=>out.push({s,x:v0[4],y:v0[5],w:v1[4]-v0[4],size,b:f.b,i:f.i,f:f.fam,rotated:Math.abs(v0[1])>.2*Math.hypot(v0[0],v0[1])});
        const show=b=>{
          const f=fonts[fname];if(!f)throw Error('font');
          const v0=V();let txt='',adv=0;const step=f.two?2:1;
          for(let p=0;p+step<=b.length;p+=step){
            const code=f.two?(b[p]<<8|b[p+1]):b[p];
            if(!span){const u=f.map&&f.map.get(code);if(u===undefined||u==='\0'||u==='')lost++;else txt+=u}
            adv+=((f.w(code)/1000)*fs+tc+(!f.two&&code===32?tw:0))*th;
          }
          tm=mul([1,0,0,1,adv,0],tm);const v1=V(),size=fs*Math.hypot(v0[2],v0[3]);
          if(span){if(!span.v0){span.v0=v0;span.size=size;span.f=f}span.v1=v1}
          else if(txt)push(txt,v0,v1,f,size);
        };
        const bytes=o=>o.hex!==undefined?bytesOf(o.hex):[...o.str].map(c=>c.charCodeAt(0)&255);
        let args=[];
        for(let k=0;k<T.length;k++){
          const t=T[k];
          if(t.t==='#')args.push(t.v);else if(t.t==='h')args.push({hex:t.v});else if(t.t==='s')args.push({str:t.v});else if(t.t==='n')args.push({name:t.v});
          else if(t.t==='['){const a=[];k++;while(k<T.length&&T[k].t!==']'){const u=T[k];a.push(u.t==='#'?u.v:u.t==='h'?{hex:u.v}:u.t==='s'?{str:u.v}:null);k++}args.push(a)}
          else if(t.t==='<<'){let d=1,actual=null;k++;while(k<T.length&&d>0){const u=T[k];if(u.t==='<<')d++;else if(u.t==='>>'){d--;if(!d)break}else if(u.t==='n'&&u.v==='ActualText'&&T[k+1]&&T[k+1].t==='h')actual=utf16(T[k+1].v);k++}args.push({dict:true,actual})}
          else if(t.t==='o'){
            const op=t.v,n=args.length;
            if(op==='q')gs.push({ctm,fname,fs,tc,tw,th,tl,rise});
            else if(op==='Q'){const g=gs.pop();if(g)({ctm,fname,fs,tc,tw,th,tl,rise}=g)}
            else if(op==='cm')ctm=mul(args.slice(n-6),ctm);
            else if(op==='BT'){tm=[1,0,0,1,0,0];tlm=[1,0,0,1,0,0]}
            else if(op==='Tf'){fname=args[n-2].name;fs=args[n-1]}
            else if(op==='Tm'){tm=args.slice(n-6);tlm=tm}
            else if(op==='Td'||op==='TD'){if(op==='TD')tl=-args[n-1];tlm=mul([1,0,0,1,args[n-2],args[n-1]],tlm);tm=tlm}
            else if(op==='T*'){tlm=mul([1,0,0,1,0,-tl],tlm);tm=tlm}
            else if(op==='TL')tl=args[n-1];else if(op==='Tc')tc=args[n-1];else if(op==='Tw')tw=args[n-1];else if(op==='Tz')th=args[n-1]/100;else if(op==='Ts')rise=args[n-1];
            else if(op==='Tj')show(bytes(args[n-1]));
            else if(op==="'"){tlm=mul([1,0,0,1,0,-tl],tlm);tm=tlm;show(bytes(args[n-1]))}
            else if(op==='"'){tw=args[n-3];tc=args[n-2];tlm=mul([1,0,0,1,0,-tl],tlm);tm=tlm;show(bytes(args[n-1]))}
            else if(op==='TJ'){for(const e of args[n-1]){if(typeof e==='number')tm=mul([1,0,0,1,-e/1000*fs*th,0],tm);else if(e)show(bytes(e))}}
            else if(op==='BMC')marks.push(null);
            else if(op==='BDC'){const d=args[n-1],m=d&&d.dict&&d.actual!==null?{actual:d.actual}:null;marks.push(m);if(m)span={actual:m.actual,v0:null,v1:null}}
            else if(op==='EMC'){const m=marks.pop();if(m&&span){if(span.v0)push(span.actual,span.v0,span.v1,span.f,span.size);span=null}}
            args=[];
          }
        }
        return{items:out,lost};
      }catch(e){return null}
    }
    return{items};
  })();
  /* PDF to Word: read the positioned text with pdf.js, then write the .docx by hand */
  const DW=(()=>{
    async function readPage(pg,lib,idx){
      const vp=pg.getViewport({scale:1}),items=[],rot=[];let lost=0;
      const own=lib?AT.items(lib,idx,vp):null;
      if(own){
        lost=own.lost;
        for(const r of own.items){const {rotated,...o}=r;o.s=o.s.replace(/[\t\r\n]+/g,' ');(rotated?rot:items).push(o)}
      }else{
        const tc=await pg.getTextContent();
        try{await pg.getOperatorList()}catch(e){}
        const fc={},fi=n=>fc[n]||(fc[n]=(()=>{
          let f=null;try{if(pg.commonObjs.has(n))f=pg.commonObjs.get(n)}catch(e){}
          const nm=String(f&&f.name||'');
          return{b:!!(f&&f.bold)||/bold|black|heavy|semibold|demi/i.test(nm),i:!!(f&&f.italic)||/italic|oblique/i.test(nm),f:wordFont(nm,f&&f.fallbackName)};
        })());
        for(const it of tc.items){
          if(!it.str)continue;
          lost+=(it.str.match(/\0/g)||[]).length;it.str=it.str.replace(/\0/g,'');
          if(!it.str.trim())continue;
          const t=pdfjsLib.Util.transform(vp.transform,it.transform),size=Math.max(Math.hypot(t[2],t[3])||Math.abs(t[0]),1),o=fi(it.fontName);
          const r={s:it.str.replace(/[\t\r\n]+/g,' '),x:t[4],y:t[5],w:it.width,size,b:o.b,i:o.i,f:o.f};
          (Math.abs(t[1])>.2*size?rot:items).push(r);
        }
      }
      items.sort((p,q)=>p.y-q.y||p.x-q.x);
      const lines=[];
      for(const it of items){
        const L=lines[lines.length-1];
        if(L&&Math.abs(it.y-L.y)<=.4*Math.max(it.size,L.size)){L.items.push(it);L.size=Math.max(L.size,it.size)}else lines.push({y:it.y,size:it.size,items:[it]});
      }
      for(const L of lines){
        L.items.sort((p,q)=>p.x-q.x);
        const segs=[];let seg=null,prev=null;
        for(const it of L.items){
          if(prev&&prev.s===it.s&&Math.abs(prev.x-it.x)<.5&&Math.abs(prev.y-it.y)<.5)continue;
          const gap=prev?it.x-(prev.x+prev.w):0,sz=Math.max(it.size,prev?prev.size:0);
          if(!seg||gap>Math.max(1.2*sz,10)){seg={x:it.x,x2:it.x+it.w,runs:[],size:it.size};segs.push(seg)}
          else if(gap>.15*sz&&!/\s$/.test(prev.s)&&!/^\s/.test(it.s))seg.runs.push({s:' ',b:prev.b,i:prev.i,f:prev.f,size:prev.size});
          seg.runs.push({s:it.s,b:it.b,i:it.i,f:it.f,size:it.size});
          seg.x2=Math.max(seg.x2,it.x+it.w);seg.size=Math.max(seg.size,it.size);prev=it;
        }
        L.segs=segs.map(s=>({...s,text:s.runs.map(r=>r.s).join('')}));L.y=L.items[0].y;
      }
      return{W:vp.width,H:vp.height,lines,rot,lost};
    }
    function layoutPage(P){
      const {W,H,lines}=P;
      const rotParas=P.rot.slice().sort((a,b)=>a.x-b.x||a.y-b.y).map(r=>({runs:[{s:r.s,b:r.b,i:r.i,f:r.f,size:r.size}],firstX:0,contX:0,n:1,y0:0,lastY:0,L:r.size*1.2,before:0,align:'left',x2:0}));
      if(!lines.length&&!rotParas.length)return{W,H,empty:true,lost:P.lost,top:36,left:36,right:36,margin:36,paras:[]};
      const margin=lines.length?Math.min(...lines.map(l=>l.segs[0].x)):0,right=lines.length?Math.max(...lines.map(l=>l.segs[l.segs.length-1].x2)):W;
      const paras=[];let cur=null;
      for(const L of lines){
        const segs=L.segs,multi=segs.length>1,x=segs[0].x,x2=segs[segs.length-1].x2,size=Math.max(...segs.map(s=>s.size)),text=segs.map(s=>s.text).join('');
        const bullet=/^\s*([•◦▪■□●○–—*-]|\d{1,3}[.)])\s/.test(text);
        let join=false;
        if(cur&&!multi&&!cur.segs&&!bullet&&Math.abs(size-cur.size)<=1){
          const gap=L.y-cur.lastY,tall=gap>=.8*size&&gap<=1.75*size,full=cur.lastX2>=right-.1*(right-margin);
          const aligned=Math.abs(x-cur.lastX)<=3||(cur.n===1&&x<cur.lastX&&cur.lastX-x<=3*size);
          join=tall&&full&&aligned;
        }
        if(join){
          const last=cur.runs[cur.runs.length-1];
          if(!/-$/.test(cur.lastText))cur.runs.push({s:' ',b:last.b,i:last.i,f:last.f,size:last.size});
          cur.runs.push(...segs[0].runs);
          if(cur.n===1)cur.contX=x;
          cur.n++;cur.lastX=x;cur.lastX2=x2;cur.lastY=L.y;cur.lastText=text;cur.size=Math.max(cur.size,size);
        }else{
          cur={segs:multi?segs:null,runs:multi?null:[...segs[0].runs],firstX:x,contX:x,lastX:x,lastX2:x2,x2,lastY:L.y,y0:L.y,size,n:1,lastText:text};
          paras.push(cur);
        }
      }
      paras.forEach((p,k)=>{
        p.L=p.segs||p.n===1?p.size*1.2:Math.max(p.size,(p.lastY-p.y0)/(p.n-1));
        p.before=k?Math.max(0,(p.y0-paras[k-1].lastY)-.2*paras[k-1].L-.8*p.L):0;
        p.align='left';
        if(!p.segs&&p.n===1){
          const c=(p.firstX+p.x2)/2;
          if(Math.abs(c-W/2)<=4&&p.firstX-margin>12&&right-p.x2>12)p.align='center';
          else if(p.x2>=right-2&&p.firstX-margin>.35*(right-margin))p.align='right';
        }
      });
      const top=paras.length?Math.max(0,paras[0].y0-.8*paras[0].L):36,rightM=Math.max(0,W-right-6);
      return{W,H,empty:false,lost:P.lost,top,left:margin,right:Math.min(rightM,Math.max(0,W-margin-40)),margin,paras:paras.concat(rotParas)};
    }
    const X=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const Q=s=>X(s).replace(/"/g,'&quot;'),tw=v=>Math.max(0,Math.round(v*20));
    function runsXml(runs){
      const m=[];
      for(const r of runs){
        const hs=Math.min(3276,Math.max(2,Math.round(r.size*2))),k=`${r.b?1:0}${r.i?1:0}|${r.f}|${hs}`,l=m[m.length-1];
        if(l&&l.k===k)l.s+=r.s;else m.push({k,s:r.s,b:r.b,i:r.i,f:r.f,hs});
      }
      return m.map(r=>`<w:r><w:rPr><w:rFonts w:ascii="${Q(r.f)}" w:hAnsi="${Q(r.f)}" w:eastAsia="${Q(r.f)}" w:cs="${Q(r.f)}"/>${r.b?'<w:b/><w:bCs/>':''}${r.i?'<w:i/><w:iCs/>':''}<w:sz w:val="${r.hs}"/><w:szCs w:val="${r.hs}"/></w:rPr><w:t xml:space="preserve">${X(r.s)}</w:t></w:r>`).join('');
    }
    function paraXml(p,P){
      const tabs=[];let ind='',jc='',inner='';
      const sp=`<w:spacing w:before="${tw(p.before)}" w:after="0" w:line="${tw(p.L)}" w:lineRule="atLeast"/>`;
      if(p.segs){
        p.segs.forEach((s,k)=>{
          if(k){const num=/^[\s₹$€£.,\d()%+\-]+$/.test(s.text);tabs.push(`<w:tab w:val="${num?'right':'left'}" w:pos="${tw((num?s.x2:s.x)-P.margin)}"/>`);inner+='<w:r><w:tab/></w:r>'}
          inner+=runsXml(s.runs);
        });
        ind=`<w:ind w:left="${tw(p.segs[0].x-P.margin)}"/>`;
      }else{
        inner=runsXml(p.runs);
        if(p.align==='center')jc='<w:jc w:val="center"/>';else if(p.align==='right')jc='<w:jc w:val="right"/>';
        else{const d=p.n>1?p.firstX-p.contX:0;ind=`<w:ind w:left="${tw((p.n>1?p.contX:p.firstX)-P.margin)}"${Math.abs(d)>1?(d>0?` w:firstLine="${tw(d)}"`:` w:hanging="${tw(-d)}"`):''}/>`}
      }
      return `<w:p><w:pPr>${tabs.length?`<w:tabs>${tabs.join('')}</w:tabs>`:''}${sp}${ind}${jc}</w:pPr>${inner}</w:p>`;
    }
    async function docxBlob(pages){
      const body=[];
      pages.forEach((P,pi)=>{
        const W=Math.min(P.W,1584),H=Math.min(P.H,1584);
        const sect=`<w:sectPr><w:pgSz w:w="${tw(W)}" w:h="${tw(H)}"${W>H?' w:orient="landscape"':''}/><w:pgMar w:top="${tw(P.top)}" w:right="${tw(P.right)}" w:bottom="0" w:left="${tw(P.left)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
        const ps=P.paras.map(p=>paraXml(p,P));
        if(!ps.length)ps.push('<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>');
        if(pi===pages.length-1)body.push(...ps,sect);
        else{ps[ps.length-1]=ps[ps.length-1].replace('</w:pPr>',sect+'</w:pPr>');body.push(...ps)}
      });
      const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
      const z=new JSZip();
      z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
      z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
      z.file('word/_rels/document.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
      z.file('word/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="hi-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`);
      z.file('word/document.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body.join('')}</w:body></w:document>`);
      return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
    }
    /* Exact look: page graphics become a background picture, every line of text an editable box at the same spot */
    async function drawPage(pg,sc,noText){
      const vp=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
      const x=c.getContext('2d',{willReadFrequently:true}),P=CanvasRenderingContext2D.prototype,keep=[P.fillText,P.strokeText];
      /* upright text is skipped; rotated text stays in the picture */
      const skip=fn=>function(...a){const m=this.getTransform();if(Math.abs(m.b)>.2*Math.hypot(m.a,m.b))fn.apply(this,a)};
      if(noText){P.fillText=skip(keep[0]);P.strokeText=skip(keep[1])}
      try{await pg.render({canvasContext:x,viewport:vp,intent:'print',background:'#fff'}).promise}
      finally{[P.fillText,P.strokeText]=keep}
      return c;
    }
    /* colour of the pixels that only the text painted; null means the text is not visible */
    function inkColor(a,b,W,box){
      let best=0,n=0,r=0,g=0,bl=0;const hit=[];
      for(let y=box.y0;y<box.y1;y++)for(let x=box.x0;x<box.x1;x++){
        const i=(y*W+x)*4,d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
        if(d>30){hit.push(i,d);if(d>best)best=d}
      }
      for(let k=0;k<hit.length;k+=2)if(hit[k+1]>=best*.8){const i=hit[k];r+=a[i];g+=a[i+1];bl+=a[i+2];n++}
      return n?[r,g,bl].map(v=>Math.round(v/n)).map(v=>v<24?0:v>240?255:v).map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase():null;
    }
    async function picture(c){
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let blank=true;for(let i=0;i<d.length;i+=4)if(d[i]<250||d[i+1]<250||d[i+2]<250){blank=false;break}
      if(blank)return null;
      const get=(t,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('This page is too large for this device.')),t,q));
      const png=await get('image/png'),jpg=await get('image/jpeg',.92),usePng=png.size<jpg.size*2,b=usePng?png:jpg;
      return{ext:usePng?'png':'jpeg',data:await b.arrayBuffer()};
    }
    async function exactPage(pg,lib,idx){
      const P=await readPage(pg,lib,idx),sc=Math.min(2.5,Math.sqrt(5e6/(P.W*P.H)));
      const full=await drawPage(pg,sc,false),W=full.width,H=full.height,texts=[];
      let bg=full;
      if(!P.lost){ /* unreadable letters: keep the whole page as a picture so nothing disappears */
        bg=await drawPage(pg,sc,true);
        const a=full.getContext('2d').getImageData(0,0,W,H).data,b=bg.getContext('2d').getImageData(0,0,W,H).data;
        for(const L of P.lines)for(const s of L.segs){
          const color=inkColor(a,b,W,{x0:Math.max(0,Math.floor(s.x*sc)),x1:Math.min(W,Math.ceil(s.x2*sc)),y0:Math.max(0,Math.floor((L.y-.9*s.size)*sc)),y1:Math.min(H,Math.ceil((L.y+.3*s.size)*sc))});
          if(color)texts.push({x:s.x,y:L.y,w:s.x2-s.x,size:s.size,runs:s.runs,color});
        }
      }
      const out={W:P.W,H:P.H,texts,img:await picture(bg),lost:P.lost};
      full.width=bg.width=0;return out;
    }
    const PUA={'\uF0B7':'•','\uF0A7':'▪','\uF0D8':'➢','\uF0FC':'✓'};
    async function exactDocx(pages){
      const z=new JSZip(),rels=[],body=[],meas=document.createElement('canvas').getContext('2d'),E=v=>Math.round(v*12700);
      let id=0;
      const anchor=(x,y,w,h,behind,graphic)=>{id++;return `<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="${behind?1:0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${E(x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${E(y)}</wp:posOffset></wp:positionV><wp:extent cx="${E(w)}" cy="${E(h)}"/><wp:wrapNone/><wp:docPr id="${id}" name="Object ${id}"/><a:graphic>${graphic}</a:graphic></wp:anchor>`};
      pages.forEach((P,pi)=>{
        const k=Math.min(1,1584/Math.max(P.W,P.H)),W=P.W*k,H=P.H*k;let runs='';
        if(P.img){
          const rid='img'+pi,name=`media/page${pi+1}.${P.img.ext}`;z.file('word/'+name,P.img.data);
          rels.push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${name}"/>`);
          runs+=`<w:r><w:drawing>${anchor(0,0,W,H,true,`<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="page${pi+1}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(W)}" cy="${E(H)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData>`)}</w:drawing></w:r>`;
        }
        for(const t of P.texts){
          const size=t.size*k,hs=Math.max(2,Math.round(size*2)),list=t.runs.map(r=>({...r,s:r.s.replace(/[\uF000-\uF0FF]/g,c=>PUA[c]||c)}));
          let natural=0;for(const r of list){meas.font=`${r.i?'italic ':''}${r.b?'bold ':''}100px "${r.f}"`;natural+=meas.measureText(r.s).width*hs/200}
          const scale=natural?Math.min(200,Math.max(50,Math.floor(t.w*k/natural*100))):100;
          const rx=list.map(r=>`<w:r><w:rPr><w:rFonts w:ascii="${Q(r.f)}" w:hAnsi="${Q(r.f)}" w:eastAsia="${Q(r.f)}" w:cs="${Q(r.f)}"/>${r.b?'<w:b/><w:bCs/>':''}${r.i?'<w:i/><w:iCs/>':''}<w:color w:val="${t.color}"/><w:w w:val="${scale}"/><w:sz w:val="${hs}"/><w:szCs w:val="${hs}"/></w:rPr><w:t xml:space="preserve">${X(r.s)}</w:t></w:r>`).join('');
          const L=size*1.2,bw=t.w*k*1.15+size,bh=L*1.25;
          runs+=`<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing>${anchor(t.x*k,t.y*k-.8*L,bw,bh,false,`<a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:cNvSpPr txBox="1"/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(bw)}" cy="${E(bh)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></wps:spPr><wps:txbx><w:txbxContent><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${tw(L)}" w:lineRule="exact"/></w:pPr>${rx}</w:p></w:txbxContent></wps:txbx><wps:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0"><a:noAutofit/></wps:bodyPr></wps:wsp></a:graphicData>`)}</w:drawing></mc:Choice></mc:AlternateContent></w:r>`;
        }
        const sect=`<w:sectPr><w:pgSz w:w="${tw(W)}" w:h="${tw(H)}"${W>H?' w:orient="landscape"':''}/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;
        body.push(`<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${pi<pages.length-1?sect:''}</w:pPr>${runs}</w:p>${pi<pages.length-1?'':sect}`);
      });
      const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',O='http://schemas.openxmlformats.org/',R=O+'package/2006/relationships';
      z.file('[Content_Types].xml',`${H}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
      z.file('_rels/.rels',`${H}<Relationships xmlns="${R}"><Relationship Id="rId1" Type="${O}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
      z.file('word/_rels/document.xml.rels',`${H}<Relationships xmlns="${R}">${rels.join('')}</Relationships>`);
      z.file('word/document.xml',`${H}<w:document xmlns:w="${O}wordprocessingml/2006/main" xmlns:r="${O}officeDocument/2006/relationships" xmlns:wp="${O}drawingml/2006/wordprocessingDrawing" xmlns:a="${O}drawingml/2006/main" xmlns:pic="${O}drawingml/2006/picture" xmlns:mc="${O}markup-compatibility/2006" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><w:body>${body.join('')}</w:body></w:document>`);
      return z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
    }
    return{readPage,layoutPage,docxBlob,exactPage,exactDocx,drawPage,inkColor};
  })();
  /* PDF to Excel: rebuild the grid from the ruled lines, fills and text positions of each page */
  const XL=(()=>{
    async function graphics(pg,vp){
      const O=pdfjsLib.OPS,U=pdfjsLib.Util,list=await pg.getOperatorList(),H=[],V=[],F=[],stack=[];
      let m=vp.transform.slice(),fill='000000',path=[],rects=[];
      const pt=(x,y)=>U.applyTransform([x,y],m);
      const line=(a,b)=>{if(Math.abs(a[1]-b[1])<1&&Math.abs(a[0]-b[0])>4)H.push({p:a[1],a:Math.min(a[0],b[0]),b:Math.max(a[0],b[0])});else if(Math.abs(a[0]-b[0])<1&&Math.abs(a[1]-b[1])>4)V.push({p:a[0],a:Math.min(a[1],b[1]),b:Math.max(a[1],b[1])})};
      list.fnArray.forEach((fn,i)=>{
        const g=list.argsArray[i];
        if(fn===O.save)stack.push([m,fill]);
        else if(fn===O.restore||fn===O.paintFormXObjectEnd){const s=stack.pop();if(s)[m,fill]=s}
        else if(fn===O.paintFormXObjectBegin){stack.push([m,fill]);if(g[0])m=U.transform(m,g[0])}
        else if(fn===O.transform)m=U.transform(m,g);
        else if(fn===O.setFillRGBColor)fill=[0,1,2].map(k=>g[k].toString(16).padStart(2,'0')).join('').toUpperCase();
        else if(fn===O.constructPath){
          const [ops,c]=g;let k=0,cur=null,start=null;
          for(const op of ops){
            if(op===O.moveTo){cur=start=pt(c[k++],c[k++])}
            else if(op===O.lineTo){const n=pt(c[k++],c[k++]);path.push([cur,n]);cur=n}
            else if(op===O.rectangle){const x=c[k++],y=c[k++],w=c[k++],h=c[k++],q=[pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)];q.forEach((p,j)=>path.push([p,q[(j+1)%4]]));
              const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]);rects.push({x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)})}
            else if(op===O.closePath){if(cur&&start)path.push([cur,start]);cur=start}
            else k+=op===O.curveTo?6:4;
          }
        }else{
          const stroke=[O.stroke,O.closeStroke,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke].includes(fn),
            filled=[O.fill,O.eoFill,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke].includes(fn);
          if(!stroke&&!filled&&fn!==O.endPath)return;
          if(stroke)path.forEach(s=>s[0]&&line(...s));
          if(filled)for(const r of rects){
            const w=r.x1-r.x0,h=r.y1-r.y0;
            if(h<2.5&&w>4)H.push({p:(r.y0+r.y1)/2,a:r.x0,b:r.x1});else if(w<2.5&&h>4)V.push({p:(r.x0+r.x1)/2,a:r.y0,b:r.y1});
            else if(fill!=='FFFFFF'&&w*h<vp.width*vp.height*.9)F.push({...r,c:fill});
          }
          path=[];rects=[];
        }
      });
      return{H,V,F};
    }
    const uniq=(a,t)=>a.sort((x,y)=>x-y).filter((v,i,s)=>!i||v-s[i-1]>t);
    function tables(H,V){
      const all=[...H.map(l=>({...l,h:1})),...V],par=all.map((_,i)=>i),find=i=>par[i]===i?i:par[i]=find(par[i]);
      all.forEach((a,i)=>{if(a.h)all.forEach((b,j)=>{if(!b.h&&b.p>=a.a-3&&b.p<=a.b+3&&a.p>=b.a-3&&a.p<=b.b+3)par[find(i)]=find(j)})});
      const groups={};all.forEach((l,i)=>(groups[find(i)]||=[]).push(l));
      return Object.values(groups).map(g=>{const h=g.filter(l=>l.h),v=g.filter(l=>!l.h);if(!h.length||!v.length)return null;
        return{xs:uniq([...v.map(l=>l.p),Math.min(...h.map(l=>l.a)),Math.max(...h.map(l=>l.b))],3),ys:uniq([...h.map(l=>l.p),Math.min(...v.map(l=>l.a)),Math.max(...v.map(l=>l.b))],3)}})
        .filter(t=>t&&(t.xs.length>2||t.ys.length>2));
    }
    const covered=(L,p,a,b)=>L.reduce((s,l)=>Math.abs(l.p-p)<3?s+Math.max(0,Math.min(b,l.b)-Math.max(a,l.a)):s,0)>(b-a)*.6;
    async function readSheetPage(pg){
      const vp=pg.getViewport({scale:1}),g=await graphics(pg,vp),tc=await pg.getTextContent(),items=[];
      const sc=Math.min(2,Math.sqrt(4e6/(vp.width*vp.height))),full=await DW.drawPage(pg,sc,false),bg=await DW.drawPage(pg,sc,true);
      const W=full.width,a=full.getContext('2d').getImageData(0,0,W,full.height).data,b=bg.getContext('2d').getImageData(0,0,W,full.height).data;
      for(const it of tc.items){
        if(!it.str||!it.str.trim())continue;
        const m=pdfjsLib.Util.transform(vp.transform,it.transform),x=m[4],y=m[5],size=Math.hypot(m[2],m[3]),w=it.width;
        if(items.some(o=>o.s===it.str&&Math.abs(o.x-x)<1.5&&Math.abs(o.y-y)<1.5))continue;
        let font='';try{font=pg.commonObjs.get(it.fontName).name||''}catch(e){}
        const color=DW.inkColor(a,b,W,{x0:Math.max(0,Math.floor(x*sc)),x1:Math.min(W,Math.ceil((x+w)*sc)),y0:Math.max(0,Math.floor((y-.9*size)*sc)),y1:Math.min(full.height,Math.ceil((y+.3*size)*sc))});
        items.push({s:it.str,x,y,w,size,color:color||'000000',b:/bold|black|heavy/i.test(font),i:/italic|oblique/i.test(font)});
      }
      full.width=bg.width=0;
      return{W:vp.width,Hh:vp.height,items,...g,T:tables(g.H,g.V)};
    }
    function join(items){
      const lines=[];
      for(const t of [...items].sort((p,q)=>p.y-q.y||p.x-q.x)){const l=lines.find(l=>Math.abs(l[0].y-t.y)<t.size*.5);l?l.push(t):lines.push([t])}
      return lines.map(l=>l.sort((p,q)=>p.x-q.x).reduce((s,t,k)=>s+(k&&t.x-(l[k-1].x+l[k-1].w)>t.size*.18&&!/\s$/.test(s)?' ':'')+t.s,'').trim()).join('\n');
    }
    /* stack pages downwards so "one sheet" uses the same grid logic */
    function combine(pages){
      const P={W:0,Hh:0,items:[],H:[],V:[],F:[],T:[]};
      for(const p of pages){const d=P.Hh;
        P.items.push(...p.items.map(t=>({...t,y:t.y+d})));
        P.H.push(...p.H.map(l=>({...l,p:l.p+d})));P.V.push(...p.V.map(l=>({...l,a:l.a+d,b:l.b+d})));
        P.F.push(...p.F.map(f=>({...f,y0:f.y0+d,y1:f.y1+d})));P.T.push(...p.T.map(t=>({xs:t.xs,ys:t.ys.map(y=>y+d)})));
        P.W=Math.max(P.W,p.W);P.Hh+=p.Hh}
      return P;
    }
    function layout(P){
      const inT=(t,T)=>{const cx=t.x+t.w/2,cy=t.y-t.size*.35;return cx>T.xs[0]&&cx<T.xs.at(-1)&&cy>T.ys[0]&&cy<T.ys.at(-1)};
      const free=P.items.filter(t=>!P.T.some(T=>inT(t,T))),lines=[];
      for(const t of free.sort((p,q)=>p.y-q.y||p.x-q.x)){const l=lines.find(l=>Math.abs(l.y-t.y)<t.size*.5);l?l.items.push(t):lines.push({y:t.y,items:[t]})}
      const segs=[],cols=[];
      for(const l of lines){const s=[];for(const t of l.items.sort((p,q)=>p.x-q.x)){const g=s.at(-1);g&&t.x-g.x1<t.size*1.2?(g.items.push(t),g.x1=Math.max(g.x1,t.x+t.w)):s.push({x0:t.x,x1:t.x+t.w,items:[t]})}
        s.forEach(g=>{g.top=Math.min(...g.items.map(t=>t.y-t.size));g.multi=s.length>1;segs.push(g)})}
      for(const g of segs.filter(g=>g.multi).sort((p,q)=>p.x0-q.x0)){const c=cols.at(-1);c&&g.x0<=c[1]?c[1]=Math.max(c[1],g.x1):cols.push([g.x0,g.x1])}
      const xs=[...P.T.flatMap(T=>T.xs),...cols.map(c=>c[0]-2)],ys=P.T.flatMap(T=>T.ys);
      for(const g of segs){if(!P.T.some(T=>g.top>T.ys[0]-3&&g.top<T.ys.at(-1)))ys.push(g.top)}
      if(!segs.every(g=>g.multi)||!xs.length)xs.push(Math.min(...segs.map(g=>g.x0-2),...P.T.map(T=>T.xs[0])));
      const right=Math.max(...xs,...P.items.map(t=>t.x+t.w)),bottom=Math.max(...ys,...P.items.map(t=>t.y+t.size*.4));
      const X=uniq(xs,3),Y=uniq(ys,3);if(right-X.at(-1)>3)X.push(right+4);if(bottom-Y.at(-1)>3)Y.push(bottom);
      const idx=(A,v)=>{let k=0;while(k<A.length-2&&A[k+1]<=v+3)k++;return k},near=(A,v)=>A.reduce((k,x,i)=>Math.abs(x-v)<Math.abs(A[k]-v)?i:k,0);
      const nc=X.length-1,nr=Y.length-1,cells=new Map(),merges=[],taken=new Set(),key=(r,c)=>r+','+c;
      const put=(r,c,items,al,va)=>{const k=key(r,c),o=cells.get(k);o?o.items.push(...items):cells.set(k,{items:[...items],al,va})};
      for(const T of P.T){
        const C=T.xs.length-1,R=T.ys.length-1,par=[...Array(C*R).keys()],find=i=>par[i]===i?i:par[i]=find(par[i]);
        for(let r=0;r<R;r++)for(let c=0;c<C;c++){
          if(c<C-1&&!covered(P.V,T.xs[c+1],T.ys[r],T.ys[r+1]))par[find(r*C+c)]=find(r*C+c+1);
          if(r<R-1&&!covered(P.H,T.ys[r+1],T.xs[c],T.xs[c+1]))par[find(r*C+c)]=find(r*C+C+c);
        }
        const G={};par.forEach((_,i)=>(G[find(i)]||=[]).push([Math.floor(i/C),i%C]));
        const regions=Object.values(G).flatMap(g=>{const rs=g.map(q=>q[0]),cs=g.map(q=>q[1]),b=[Math.min(...rs),Math.max(...rs),Math.min(...cs),Math.max(...cs)];
          return(b[1]-b[0]+1)*(b[3]-b[2]+1)===g.length?[b]:g.map(([r,c])=>[r,r,c,c])});
        for(const [r0,r1,c0,c1] of regions){
          const x0=T.xs[c0],x1=T.xs[c1+1],y0=T.ys[r0],y1=T.ys[r1+1],inside=P.items.filter(t=>inT(t,{xs:[x0,x1],ys:[y0,y1]}));
          const R0=near(Y,y0),R1=Math.max(R0,near(Y,y1)-1),C0=near(X,x0),C1=Math.max(C0,near(X,x1)-1);
          if(R1>R0||C1>C0){let clash=false;for(let r=R0;r<=R1;r++)for(let c=C0;c<=C1;c++){clash||=taken.has(key(r,c));taken.add(key(r,c))}if(!clash)merges.push([R0,R1,C0,C1])}
          if(!inside.length)continue;
          const L=Math.min(...inside.map(t=>t.x))-x0,Rg=x1-Math.max(...inside.map(t=>t.x+t.w));
          put(R0,C0,inside,L>4&&Math.abs(L-Rg)<Math.max(3,(x1-x0)*.1)?'center':Rg<L?'right':'left','center');
        }
      }
      for(const g of segs){
        const r=idx(Y,g.top),mid=(g.x0+g.x1)/2;
        if(!g.multi&&nc>1&&Math.abs(mid-P.W/2)<8&&g.x0-X[0]>20){const row=[...Array(nc).keys()].map(c=>key(r,c));
          if(!row.some(k=>taken.has(k)||cells.has(k))){row.forEach(k=>taken.add(k));merges.push([r,r,0,nc-1]);put(r,0,g.items,'center','top');continue}}
        const k=g.multi&&cols.find(c=>g.x0>=c[0]&&g.x0<=c[1]);put(r,idx(X,k?k[0]-2:g.x0),g.items,g.multi&&typed(join(g.items))?'right':'left','top');
      }
      return{X,Y,nc,nr,cells,merges,P};
    }
    function typed(s){
      const m=s.match(/^(-?)(\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d\d)*,\d{3}|\d+)(\.\d+)?(%?)$/);
      if(!m)return null;
      const digits=m[2].replace(/,/g,''),group=m[2].includes(','),dec=m[3]?m[3].length-1:0;
      if((digits.length>1&&digits[0]==='0')||digits.length+dec>15||(!group&&!dec&&digits.length>11))return null;
      const d=dec?'.'+'0'.repeat(dec):'',indian=group&&!/^\d{1,3}(,\d{3})+$/.test(m[2]);
      let fmt=indian?`[>=10000000]##\\,##\\,##\\,##0${d};[>=100000]##\\,##\\,##0${d};##,##0${d}`:(group?'#,##0':'0')+d;
      let v=Number(m[1]+digits+(m[3]||''));if(m[4]){v/=100;fmt='0'+d+'%'}
      return{v,fmt};
    }
    async function workbook(sheets){
      const z=new JSZip(),head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',O='http://schemas.openxmlformats.org/',S=O+'spreadsheetml/2006/main',RT=O+'officeDocument/2006/relationships/';
      const reg=first=>{const a=[first];return{a,id:x=>{let i=a.indexOf(x);return i<0?a.push(x)-1:i}}};
      const fonts=reg('<font><sz val="10"/><name val="Arial"/></font>'),fills=reg('<fill><patternFill patternType="none"/></fill>'),borders=reg('<border/>'),fmts=[],xfs=reg('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
      fills.a.push('<fill><patternFill patternType="gray125"/></fill>');
      const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
      sheets.forEach((L,si)=>{
        const {X,Y,nc,nr,cells,merges,P}=L;let rows='';
        for(let r=0;r<nr;r++){
          let row='';
          for(let c=0;c<nc;c++){
            const x0=X[c],x1=X[c+1],y0=Y[r],y1=Y[r+1],cell=cells.get(r+','+c),t=cell&&cell.items[0],mx=(x0+x1)/2,my=(y0+y1)/2;
            const f=[...P.F].reverse().find(f=>mx>f.x0&&mx<f.x1&&my>f.y0&&my<f.y1);
            const side=(n,on)=>on?`<${n} style="thin"><color rgb="FF000000"/></${n}>`:`<${n}/>`;
            const bd=borders.id(`<border>${side('left',covered(P.V,x0,y0,y1))}${side('right',covered(P.V,x1,y0,y1))}${side('top',covered(P.H,y0,x0,x1))}${side('bottom',covered(P.H,y1,x0,x1))}<diagonal/></border>`);
            const fi=f?fills.id(`<fill><patternFill patternType="solid"><fgColor rgb="FF${f.c}"/></patternFill></fill>`):0;
            let fo=0,nf=0,al='',text='',num=null;
            if(t){
              fo=fonts.id(`<font>${t.b?'<b/>':''}${t.i?'<i/>':''}<sz val="${Math.round(t.size*2)/2}"/><color rgb="FF${t.color}"/><name val="Arial"/></font>`);
              text=join(cell.items);num=typed(text);
              if(num){let i=fmts.indexOf(num.fmt);if(i<0)i=fmts.push(num.fmt)-1;nf=164+i}
              al=`<alignment horizontal="${cell.al}" vertical="${cell.va}"${text.includes('\n')?' wrapText="1"':''}/>`;
            }
            const s=xfs.id(`<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bd}" xfId="0" applyNumberFormat="1" applyAlignment="1">${al}</xf>`),ref=col(c)+(r+1);
            row+=num?`<c r="${ref}" s="${s}"><v>${num.v}</v></c>`:text?`<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${X_(text)}</t></is></c>`:s?`<c r="${ref}" s="${s}"/>`:'';
          }
          rows+=`<row r="${r+1}" ht="${Math.min(409,Y[r+1]-Y[r]).toFixed(2)}" customHeight="1">${row}</row>`;
        }
        const widths=X.slice(1).map((x,i)=>`<col min="${i+1}" max="${i+1}" width="${Math.min(255,Math.max(1,((x-X[i])*4/3*1.04)/7)).toFixed(2)}" customWidth="1"/>`).join('');
        z.file(`xl/worksheets/sheet${si+1}.xml`,`${head}<worksheet xmlns="${S}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><cols>${widths}</cols><sheetData>${rows}</sheetData>${merges.length?`<mergeCells count="${merges.length}">${merges.map(([a,b,c,d])=>`<mergeCell ref="${col(c)}${a+1}:${col(d)}${b+1}"/>`).join('')}</mergeCells>`:''}<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0" footer="0"/><pageSetup paperSize="9" orientation="${P.W>P.Hh&&sheets.length*0+P.W>600?'landscape':'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`);
      });
      const n=sheets.map((_,i)=>i+1),ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
      z.file('[Content_Types].xml',`${head}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/>${n.map(i=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="${ct}worksheet+xml"/>`).join('')}</Types>`);
      z.file('_rels/.rels',`${head}<Relationships xmlns="${O}package/2006/relationships"><Relationship Id="rId1" Type="${RT}officeDocument" Target="xl/workbook.xml"/></Relationships>`);
      z.file('xl/workbook.xml',`${head}<workbook xmlns="${S}" xmlns:r="${O}officeDocument/2006/relationships"><sheets>${n.map(i=>`<sheet name="${sheets.length>1?'Page '+i:'Sheet1'}" sheetId="${i}" r:id="rId${i}"/>`).join('')}</sheets></workbook>`);
      z.file('xl/_rels/workbook.xml.rels',`${head}<Relationships xmlns="${O}package/2006/relationships">${n.map(i=>`<Relationship Id="rId${i}" Type="${RT}worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId${n.length+1}" Type="${RT}styles" Target="styles.xml"/></Relationships>`);
      z.file('xl/styles.xml',`${head}<styleSheet xmlns="${S}">${fmts.length?`<numFmts count="${fmts.length}">${fmts.map((f,i)=>`<numFmt numFmtId="${164+i}" formatCode="${X_(f)}"/>`).join('')}</numFmts>`:''}<fonts count="${fonts.a.length}">${fonts.a.join('')}</fonts><fills count="${fills.a.length}">${fills.a.join('')}</fills><borders count="${borders.a.length}">${borders.a.join('')}</borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${xfs.a.length}">${xfs.a.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
      return z.generateAsync({type:'blob',mimeType:ct+'sheet',compression:'DEFLATE'});
    }
    const X_=s=>s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    async function convert(data,oneSheet,onPage){
      const pdf=await pdfjsLib.getDocument({data}).promise,pages=[];
      for(let i=1;i<=pdf.numPages;i++){onPage(i,pdf.numPages);pages.push(await readSheetPage(await pdf.getPage(i)))}
      const used=pages.filter(p=>p.items.length);
      if(!used.length)throw Error('No text found. This looks like a scanned PDF. This tool does not do OCR.');
      return{blob:await workbook((oneSheet?[combine(used)]:used).map(layout)),skipped:pages.length-used.length};
    }
    return{convert};
  })();

  /* Protect and Unlock: qpdf compiled to WebAssembly does the real encryption */
  async function qpdfRun(data,job){
    if(typeof window.Module!=='function')throw Error('ENGINE');
    const tag=document.querySelector('script[src*="qpdf-wasm"]'),wasm=window.__qpdfWasm||(tag?tag.src.replace(/qpdf\.js$/,'qpdf.wasm'):'');
    let m;try{m=await window.Module({noInitialRun:true,locateFile:f=>/\.wasm$/.test(f)?wasm:f,print:()=>{},printErr:()=>{}})}catch(e){throw Error('ENGINE')}
    m.FS.writeFile('/in.pdf',data);m.FS.writeFile('/job.json',new TextEncoder().encode(JSON.stringify({inputFile:'/in.pdf',outputFile:'/out.pdf',...job})));
    let code;try{code=m.callMain(['--job-json-file=/job.json'])}catch(e){code=e&&e.status!==undefined?e.status:2}
    let out=null;try{out=m.FS.readFile('/out.pdf')}catch(e){}
    return code===2?null:out;
  }
  /* ask pdf.js: does it open, does it need a password, and is the file encrypted at all */
  async function pdfProbe(data,pw){
    try{
      const d=await pdfjsLib.getDocument({data:data.slice(),password:pw||undefined}).promise,perms=await d.getPermissions();
      try{d.destroy()}catch(e){}
      return{state:'open',encrypted:perms!==null&&perms!==undefined};
    }catch(e){return e&&e.name==='PasswordException'?{state:e.code===2?'wrong':'need',encrypted:true}:{state:'bad',encrypted:false}}
  }
  const DAMAGED='This file could not be read. It may be damaged.';
  const LOSTMSG=n=>`${n} character${n>1?'s':''} could not be read from this PDF's fonts and ${n>1?'are':'is'} missing from the result. Please check the file before you use it.`;
  let pgs=[],tk=0,busy=false,cr={x0:.06,y0:.06,x1:.94,y1:.94},cropMode='drag',cpdf=null,cpage=1,ctk=0,rbusy=false,sig=null,sg={fx:.55,fy:.72,fw:.3};
  const R={
    async extract(fs){
      const s=await load(fs[0]),o=await PD.create();
      (await o.copyPages(s,pages($('#o1').value,s.getPageCount()))).forEach(p=>o.addPage(p));
      return pdfOut(o,base(fs[0])+'_extracted.pdf');
    },
    async crop(fs){
      const s=await load(fs[0]),n=s.getPageCount(),mm=cropMode==='mm';
      const idx=[...new Set($('#capply').value==='sel'?pages($('#cpages').value,n):[...Array(n).keys()])];
      let v=[];
      if(mm){
        v=[1,2,3,4].map(i=>parseFloat($('#o'+i).value)||0);
        if(v.some(x=>x<0))throw Error('Crop values cannot be negative.');
        if(!v.some(x=>x>0))throw Error('Enter how much to crop from at least one side.');
      }else if(cr.x0+cr.y0+(1-cr.x1)+(1-cr.y1)<.001)throw Error('Drag the box or its handles to choose the area to keep.');
      idx.forEach(i=>{
        const p=s.getPage(i),a=((p.getRotation().angle%360)+360)%360,B=p.getCropBox(),sw=a%180!==0;
        const vw=sw?B.height:B.width,vh=sw?B.width:B.height;
        const [t,r,b,l]=mm?v.map(x=>x*72):[cr.y0*vh,(1-cr.x1)*vw,(1-cr.y1)*vh,cr.x0*vw];
        const [up,rt,dn,lf]=a===90?[r,b,l,t]:a===180?[b,l,t,r]:a===270?[l,t,r,b]:[t,r,b,l];
        const w=B.width-lf-rt,h=B.height-up-dn;
        if(w<1||h<1)throw Error(`The crop is larger than page ${i+1}.`);
        p.setCropBox(B.x+lf,B.y+dn,w,h);
      });
      return pdfOut(s,base(fs[0])+'_cropped.pdf');
    },
    async sign(fs){
      if(!sig)throw Error('Create your signature first.');
      const s=await load(fs[0]),n=s.getPageCount(),ap=$('#sapply').value;
      const idx=ap==='all'?[...Array(n).keys()]:ap==='last'?[n-1]:ap==='cur'?[Math.min(Math.max(cpage,1),n)-1]:[...new Set(pages($('#spages').value,n))];
      const img=await s.embedPng(sig.bytes);
      idx.forEach(i=>{
        const p=s.getPage(i),a=((p.getRotation().angle%360)+360)%360,B=p.getCropBox(),sw=a%180!==0,vw=sw?B.height:B.width,vh=sw?B.width:B.height;
        let W=sg.fw*vw,H=W*sig.h/sig.w;
        if(W>vw||H>vh){const k=Math.min(vw/W,vh/H);W*=k;H*=k}
        const u=Math.min(Math.max(sg.fx*vw,0),vw-W),v=Math.min(Math.max(sg.fy*vh,0),vh-H)+H;
        const [X,Y]=a===90?[v,u]:a===180?[B.width-u,v]:a===270?[B.width-v,B.height-u]:[u,B.height-v];
        p.drawImage(img,{x:B.x+X,y:B.y+Y,width:W,height:H,rotate:degrees(a)});
      });
      return pdfOut(s,base(fs[0])+'_signed.pdf');
    },
    async protect(fs){
      const pw=$('#pw1').value,bytes=new TextEncoder().encode(pw).length;
      if(!pw)throw Error('Enter a password.');
      if([...pw].length<4)throw Error('Use a password with at least 4 characters.');
      if(bytes>127)throw Error('Use a shorter password. The limit is 127 bytes, about 127 letters or 42 Hindi letters.');
      if(pw!==$('#pw2').value)throw Error('The two passwords are not the same.');
      const data=new Uint8Array(await fs[0].arrayBuffer()),out=await qpdfRun(data,{encrypt:{userPassword:pw,ownerPassword:pw,'256bit':{}}});
      if(!out)throw Error((await pdfProbe(data,'')).state==='need'?'This PDF already has a password. Unlock it first, then protect it again.':DAMAGED);
      return{blob:new Blob([out],{type:'application/pdf'}),name:base(fs[0])+'_protected.pdf'};
    },
    async unlock(fs){
      const pw=$('#upw').value,data=new Uint8Array(await fs[0].arrayBuffer());
      const pr=await pdfProbe(data,pw);
      if(pr.state==='open'&&!pr.encrypted)throw Error('This PDF is not locked. There is nothing to unlock.');
      const out=await qpdfRun(data,{password:pw,decrypt:''});
      if(!out){const p=(await pdfProbe(data,pw)).state;throw Error(p==='need'?'This PDF needs a password to open. Type it in the password box, then try again.':p==='wrong'?'That password is not correct.':p==='bad'?DAMAGED:'This PDF could not be unlocked.')}
      return{blob:new Blob([out],{type:'application/pdf'}),name:base(fs[0])+'_unlocked.pdf'};
    },
    async pdf2word(fs){
      const b1=await fs[0].arrayBuffer(),b2=await fs[0].arrayBuffer(),pdf=await pdfjsLib.getDocument({data:b1}).promise,lib=await PD.load(b2,{ignoreEncryption:true}).catch(()=>null),out=[];
      if(!$('#m-flow')?.checked){
        for(let i=1;i<=pdf.numPages;i++){status(`Converting page ${i} of ${pdf.numPages}…`);out.push(await DW.exactPage(await pdf.getPage(i),lib,i-1))}
        const pics=out.filter(p=>!p.texts.length).length;
        return{blob:await DW.exactDocx(out),name:base(fs[0])+'.docx',warn:pics?`${pics} of ${out.length} page(s) have no editable text (scanned or unreadable letters). They are kept as pictures.`:''};
      }
      for(let i=1;i<=pdf.numPages;i++){status(`Converting page ${i} of ${pdf.numPages}…`);out.push(DW.layoutPage(await DW.readPage(await pdf.getPage(i),lib,i-1)))}
      if(out.every(p=>p.empty))throw Error('No text found. This looks like a scanned PDF, which holds only pictures of pages.');
      const lost=out.reduce((a,p)=>a+(p.lost||0),0);
      return{blob:await DW.docxBlob(out),name:base(fs[0])+'.docx',warn:lost?LOSTMSG(lost):''};
    },
    async pdf2xls(fs){
      const one=!!$('#x-one')?.checked,done=[];let skipped=0;
      for(const [n,f] of fs.entries()){
        const r=await XL.convert(new Uint8Array(await f.arrayBuffer()),one,(i,t)=>status(`File ${n+1} of ${fs.length}: page ${i} of ${t}…`));
        skipped+=r.skipped;done.push({blob:r.blob,name:base(f)+'.xlsx'});
      }
      const warn=skipped?`${skipped} page(s) had no text (scanned or blank) and were left out.`:'';
      if(done.length===1)return{...done[0],warn};
      const z=new JSZip();done.forEach((d,i)=>z.file((z.file(d.name)?i+1+'_':'')+d.name,d.blob));
      return{blob:await z.generateAsync({type:'blob'}),name:'excel_files.zip',warn};
    },
    async pdf2txt(fs){
      const b1=await fs[0].arrayBuffer(),b2=await fs[0].arrayBuffer(),pdf=await pdfjsLib.getDocument({data:b1}).promise,lib=await PD.load(b2,{ignoreEncryption:true}).catch(()=>null);let out='',lost=0;
      for(let i=1;i<=pdf.numPages;i++){
        status(`Reading page ${i} of ${pdf.numPages}…`);
        const P=await DW.readPage(await pdf.getPage(i),lib,i-1);lost+=P.lost;
        out+=(i>1?'\n\n':'')+`--- Page ${i} ---\n`+P.lines.map(l=>l.segs.map(g=>g.text).join('    ')).concat(P.rot.map(r=>r.s)).join('\n');
      }
      if(!out.replace(/--- Page \d+ ---|\s/g,''))throw Error('No text found. This looks like a scanned PDF, which holds only pictures of pages.');
      return{blob:new Blob(['\ufeff'+out],{type:'text/plain'}),name:base(fs[0])+'.txt',warn:lost?LOSTMSG(lost):''};
    },
    async organize(fs){
      if(busy)throw Error('The pages are still loading. Wait a moment.');
      if(!pgs.length)throw Error('Keep at least one page.');
      const s=await load(fs[0]),o=await PD.create(),cp=await o.copyPages(s,pgs.map(p=>p.i));
      cp.forEach((p,k)=>{p.setRotation(degrees((p.getRotation().angle+pgs[k].rot)%360));o.addPage(p)});
      return pdfOut(o,base(fs[0])+'_organized.pdf');
    },
    async merge(fs){const o=await PD.create();for(const f of fs){const s=await load(f);(await o.copyPages(s,s.getPageIndices())).forEach(p=>o.addPage(p))}return pdfOut(o,'merged.pdf')},
    async split(fs){
      const s=await load(fs[0]),n=s.getPageCount();
      if($('#o1').value==='each'){
        const z=new JSZip();
        for(let i=0;i<n;i++){const o=await PD.create();o.addPage((await o.copyPages(s,[i]))[0]);z.file(`${base(fs[0])}_page_${i+1}.pdf`,await o.save())}
        return{blob:await z.generateAsync({type:'blob',mimeType:'application/zip'}),name:base(fs[0])+'_pages.zip'};
      }
      const o=await PD.create();(await o.copyPages(s,pages($('#o2').value,n))).forEach(p=>o.addPage(p));
      return pdfOut(o,base(fs[0])+'_extracted.pdf');
    },
    async remove(fs){
      const s=await load(fs[0]),n=s.getPageCount(),del=[...new Set(pages($('#o1').value,n))];
      if(del.length>=n)throw Error('You cannot remove every page.');
      del.sort((a,b)=>b-a).forEach(i=>s.removePage(i));
      return pdfOut(s,base(fs[0])+'_edited.pdf');
    },
    async compress(fs){
      const [sc,ql]=$('#o1').value.split(',').map(Number);
      const pdf=await pdfjsLib.getDocument({data:await fs[0].arrayBuffer()}).promise,o=await PD.create();
      for(let i=1;i<=pdf.numPages;i++){
        status(`Compressing page ${i} of ${pdf.numPages}…`);
        const pg=await pdf.getPage(i),b=pg.getViewport({scale:1}),img=await o.embedJpg(await (await render(pg,sc,ql)).arrayBuffer());
        o.addPage([b.width,b.height]).drawImage(img,{x:0,y:0,width:b.width,height:b.height});
      }
      const out=await pdfOut(o,base(fs[0])+'_compressed.pdf');
      if(out.blob.size>=fs[0].size)throw Error('This PDF is already small. Compressing it would not make it smaller.');
      return out;
    },
    async rotate(fs){
      const s=await load(fs[0]),a=+$('#o1').value;
      pages($('#o2').value,s.getPageCount(),1).forEach(i=>{const p=s.getPage(i);p.setRotation(degrees((p.getRotation().angle+a)%360))});
      return pdfOut(s,base(fs[0])+'_rotated.pdf');
    },
    async watermark(fs){
      const t=$('#o1').value.trim();if(!t)throw Error('Enter the watermark text.');
      const s=await load(fs[0]),f=await s.embedFont(StandardFonts.HelveticaBold),op=+$('#o2').value,k=Math.SQRT1_2;
      try{s.getPages().forEach(p=>{
        const {width:W,height:H}=p.getSize(),sz=Math.min(120,.7*Math.hypot(W,H)/f.widthOfTextAtSize(t,1)),w=f.widthOfTextAtSize(t,sz);
        p.drawText(t,{x:W/2-w/2*k+.35*sz*k,y:H/2-w/2*k-.35*sz*k,size:sz,font:f,color:rgb(.45,.45,.45),opacity:op,rotate:degrees(45)});
      })}catch(e){if(/encode/i.test(e.message))throw Error('Watermark text supports English letters, numbers and common symbols only.');throw e}
      return pdfOut(s,base(fs[0])+'_watermarked.pdf');
    },
    async numbers(fs){
      const s=await load(fs[0]),f=await s.embedFont(StandardFonts.Helvetica),pos=$('#o1').value,st=$('#o2').value,n=s.getPageCount();
      s.getPages().forEach((p,i)=>{
        const W=p.getSize().width,t=st==='of'?`Page ${i+1} of ${n}`:String(i+1),w=f.widthOfTextAtSize(t,11);
        p.drawText(t,{x:pos==='l'?36:pos==='r'?W-36-w:(W-w)/2,y:24,size:11,font:f,color:rgb(.2,.2,.2)});
      });
      return pdfOut(s,base(fs[0])+'_numbered.pdf');
    },
    async jpg2pdf(fs){
      const o=await PD.create(),a4=$('#o1').value==='a4';
      for(const f of fs){
        let im;
        try{const b=await f.arrayBuffer();im=/\.png$/i.test(f.name)?await o.embedPng(b):await o.embedJpg(b)}
        catch(e){throw Error(`"${f.name}" could not be read. Use a valid JPG or PNG image.`)}
        if(a4){const W=595.28,H=841.89,m=28,k=Math.min((W-2*m)/im.width,(H-2*m)/im.height),w=im.width*k,h=im.height*k;o.addPage([W,H]).drawImage(im,{x:(W-w)/2,y:(H-h)/2,width:w,height:h})}
        else{const k=Math.min(1,842/Math.max(im.width,im.height)),w=im.width*k,h=im.height*k;o.addPage([w,h]).drawImage(im,{x:0,y:0,width:w,height:h})}
      }
      return pdfOut(o,'images.pdf');
    },
    async pdf2jpg(fs){
      const sc=+$('#o1').value,pdf=await pdfjsLib.getDocument({data:await fs[0].arrayBuffer()}).promise,z=new JSZip(),out=[];
      for(let i=1;i<=pdf.numPages;i++){
        status(`Converting page ${i} of ${pdf.numPages}…`);
        const b=await render(await pdf.getPage(i),sc,.92);out.push(b);z.file(`${base(fs[0])}_page_${i}.jpg`,b);
      }
      return out.length===1?{blob:out[0],name:base(fs[0])+'.jpg'}:{blob:await z.generateAsync({type:'blob',mimeType:'application/zip'}),name:base(fs[0])+'_jpg.zip'};
    }
  };
  if(window.__TEST__){window.__R=R;window.__P=v=>{pgs=v};window.__M=v=>{cropMode=v};window.__C=v=>{cr=v};window.__S=(a,b)=>{sig=a;sg=b};window.__Q=v=>{cpage=v}}

  const org=key==='organize',prevTool=key==='crop'||key==='sign',stageTool=org||prevTool;
  const perr=e=>e&&e.name==='PasswordException'?'This PDF is password protected. Remove the password first.':'This file could not be read. It may be damaged.';
  let files=[];const meta=new WeakMap();
  const ok=f=>exts.some(x=>f.name.toLowerCase().endsWith(x));

  /* workspace: preview cards on the left, options on the right */
  async function loadMeta(f){
    if(meta.has(f))return;meta.set(f,{});
    try{
      if(!/\.pdf$/i.test(f.name))meta.set(f,{src:URL.createObjectURL(f)});
      else if(window.pdfjsLib){
        const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,pg=await pdf.getPage(1),b=pg.getViewport({scale:1});
        meta.set(f,{src:URL.createObjectURL(await render(pg,Math.min(1.2,300/b.width),.7)),pages:pdf.numPages});
      }
    }catch(e){meta.set(f,{err:e.name==='PasswordException'?'Password protected':'Preview unavailable'})}
    drawCards();
  }
  function drawCards(){
    $('#flist').className='fcards'+(stageTool?' compact':files.length===1?' one':'');
    $('#flist').innerHTML=files.map((f,i)=>{
      const m=meta.get(f)||{};
      return `<div class="fcard"><div class="th2">${m.src?`<img src="${m.src}" alt="">`:`<span class="mu">${esc(m.err||'Loading…')}</span>`}</div><div class="fi"><span class="nm" title="${esc(f.name)}">${esc(f.name)}</span><span class="mu">${fmt(f.size)}${m.pages?` · ${m.pages} page${m.pages>1?'s':''}`:''}</span></div><div class="fa">${multi?`<button class="btn" data-up="${i}" aria-label="Move left">←</button><button class="btn" data-dn="${i}" aria-label="Move right">→</button>`:''}<button class="btn" data-rm="${i}" aria-label="Remove file">✕</button></div></div>`;
    }).join('');
    $('#pinfo').textContent=`${files.length} file${files.length===1?'':'s'}`;
  }
  function draw(){
    const w=files.length>0;
    $('#up').hidden=w;$('#work').hidden=!w;document.body.classList.toggle('working',w);
    files.forEach(loadMeta);drawCards();
    if(!w){$('#res').innerHTML='';$('#side').classList.remove('fin')}
  }
  const add=l=>{
    const n=[...l].filter(ok);
    if(!n.length){(files.length?$('#res'):$('#uperr')).innerHTML=`<div class="msg err" role="alert">Unsupported file. Please choose ${esc(exts.join(', '))} files.</div>`;return}
    $('#uperr').innerHTML='';$('#res').innerHTML='';$('#side').classList.remove('fin');
    files=multi?files.concat(n):[n[0]];draw();thumbs();cropInit();
  };
  $('#flist').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.rm!=null)files.splice(+d.rm,1);
    else{const i=+(d.up??d.dn),j=d.up!=null?i-1:i+1;if(j>=0&&j<files.length)[files[i],files[j]]=[files[j],files[i]]}
    draw();thumbs();cropInit();
  };
  const dz=$('#drop');
  ['dragover','dragenter'].forEach(v=>ws.addEventListener(v,e=>{e.preventDefault();dz.classList.add('over')}));
  ['dragleave','drop'].forEach(v=>ws.addEventListener(v,e=>{e.preventDefault();dz.classList.remove('over')}));
  ws.addEventListener('drop',e=>add(e.dataTransfer.files));
  $('#file').onchange=e=>{add(e.target.files);e.target.value=''};
  if($('#addbtn'))$('#addbtn').onclick=()=>$('#file').click();

  /* Organize PDF: page thumbnails */
  async function thumbs(){
    if(!org)return;
    const my=++tk;pgs=[];$('#stage').innerHTML='';busy=false;
    if(!files.length)return;
    busy=true;
    try{
      const pdf=await pdfjsLib.getDocument({data:await files[0].arrayBuffer()}).promise,out=[];
      for(let i=1;i<=pdf.numPages;i++){
        if(my!==tk)return;
        $('#stage').innerHTML=`<p class="mu">Loading page ${i} of ${pdf.numPages}…</p>`;
        out.push({i:i-1,rot:0,img:URL.createObjectURL(await render(await pdf.getPage(i),.35,.7))});
      }
      if(my!==tk)return;
      pgs=out;busy=false;drawPgs();
    }catch(e){
      if(my===tk){busy=false;$('#stage').innerHTML='';$('#res').innerHTML=`<div class="msg err" role="alert">${esc(perr(e))}</div>`}
    }
  }
  function drawPgs(){
    $('#stage').innerHTML=`<p class="mu">${pgs.length} page${pgs.length===1?'':'s'}</p><div class="pgs">`+pgs.map((p,k)=>`<div class="pg"><div class="th"><img src="${p.img}" alt="Page ${p.i+1}" style="transform:rotate(${p.rot}deg)"></div><span class="mu">Page ${p.i+1}</span><div class="pa"><button class="btn" data-m="${k}" data-d="-1" aria-label="Move page ${p.i+1} earlier"${k?'':' disabled'}>←</button><button class="btn" data-m="${k}" data-d="1" aria-label="Move page ${p.i+1} later"${k<pgs.length-1?'':' disabled'}>→</button><button class="btn" data-r="${k}" aria-label="Rotate page ${p.i+1}">↻</button><button class="btn" data-x="${k}" aria-label="Delete page ${p.i+1}">✕</button></div></div>`).join('')+'</div>';
  }
  if(org)$('#stage').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.m!=null){const k=+d.m,j=k+ +d.d;if(j>=0&&j<pgs.length)[pgs[k],pgs[j]]=[pgs[j],pgs[k]]}
    else if(d.r!=null)pgs[+d.r].rot=(pgs[+d.r].rot+90)%360;
    else if(d.x!=null)pgs.splice(+d.x,1);
    drawPgs();
  };

  /* Crop and Sign: one page preview, shown big */
  async function cropInit(){
    if(!prevTool)return;
    const my=++ctk;cpdf=null;$('#cdrag').hidden=true;drawSig();
    if(!files.length)return;
    try{
      const d=await pdfjsLib.getDocument({data:await files[0].arrayBuffer()}).promise;
      if(my!==ctk)return;
      cpdf=d;cpage=1;await cropShow(my);
    }catch(e){
      if(my===ctk)$('#res').innerHTML=`<div class="msg err" role="alert">${esc(perr(e))}</div>`;
    }
  }
  async function cropShow(my){
    rbusy=true;
    try{
      const pg=await cpdf.getPage(cpage),b=pg.getViewport({scale:1}),vp=pg.getViewport({scale:Math.min(2,900/b.width)}),cv=$('#cv'),x=cv.getContext('2d');
      cv.width=vp.width;cv.height=vp.height;x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);
      await pg.render({canvasContext:x,viewport:vp}).promise;
      if(my!==ctk)return;
      $('#cpg').textContent=`Page ${cpage} of ${cpdf.numPages}`;
      $('#cprev').disabled=cpage<2;$('#cnext').disabled=cpage>=cpdf.numPages;
      $('#cdrag').hidden=key==='crop'&&cropMode!=='drag';
      if(key==='crop')drawBox();else drawSig();
    }finally{rbusy=false}
  }
  function drawBox(){const s=$('#cbox').style;s.left=cr.x0*100+'%';s.top=cr.y0*100+'%';s.width=(cr.x1-cr.x0)*100+'%';s.height=(cr.y1-cr.y0)*100+'%'}
  function drawSig(){
    const b=$('#sbox');if(!b)return;
    if(!sig||!cpdf){b.hidden=true;return}
    b.hidden=false;$('#simg').src=sig.url;
    b.style.cssText=`left:${sg.fx*100}%;top:${sg.fy*100}%;width:${sg.fw*100}%;aspect-ratio:${sig.w}/${sig.h}`;
  }
  if(prevTool){
    const nav=async d=>{if(rbusy||!cpdf)return;const n=cpage+d;if(n<1||n>cpdf.numPages)return;cpage=n;await cropShow(ctk)};
    $('#cprev').onclick=()=>nav(-1);$('#cnext').onclick=()=>nav(1);
  }
  if(key==='crop'){
    const box=$('#cbox'),wrap=$('#cwrap');let drag=null;
    box.addEventListener('pointerdown',e=>{
      const h=e.target.dataset.h||(e.target===box?'move':'');if(!h)return;
      e.preventDefault();box.setPointerCapture(e.pointerId);
      drag={h,x:e.clientX,y:e.clientY,r:{...cr},w:wrap.getBoundingClientRect()};
    });
    box.addEventListener('pointermove',e=>{
      if(!drag)return;
      const dx=(e.clientX-drag.x)/drag.w.width,dy=(e.clientY-drag.y)/drag.w.height,M=.05,h=drag.h,c=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
      let {x0,y0,x1,y1}=drag.r;
      if(h==='move'){const w=x1-x0,t=y1-y0;x0=c(x0+dx,0,1-w);y0=c(y0+dy,0,1-t);x1=x0+w;y1=y0+t}
      else{
        if(h.includes('w'))x0=c(x0+dx,0,x1-M);
        if(h.includes('e'))x1=c(x1+dx,x0+M,1);
        if(h.includes('n'))y0=c(y0+dy,0,y1-M);
        if(h.includes('s'))y1=c(y1+dy,y0+M,1);
      }
      cr={x0,y0,x1,y1};drawBox();
    });
    const end=()=>{drag=null};box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
    $('#cseg').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      cropMode=b.dataset.mode;$$('#cseg button').forEach(x=>x.classList.toggle('on',x===b));
      $('#cmm').hidden=cropMode!=='mm';$('#cdrag').hidden=cropMode!=='drag'||!cpdf;
    };
  }

  /* Sign PDF: draw or type a signature, then drag it into place */
  if(key==='sign'){
    const pad=$('#pad'),px=pad.getContext('2d'),sb=$('#sbox'),wrap=$('#cwrap'),cv=$('#cv');
    let strokes=[],cur=null,ink='#111827',tab='draw',d=null;
    const trace=(x,list)=>{x.lineWidth=5;x.lineCap=x.lineJoin='round';for(const st of list){x.beginPath();st.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));if(st.length===1)x.lineTo(st[0][0]+.01,st[0][1]);x.stroke()}};
    const paint=()=>{px.clearRect(0,0,pad.width,pad.height);px.strokeStyle=ink;trace(px,strokes)};
    const pos=e=>{const r=pad.getBoundingClientRect();return[(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height]};
    pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);cur=[pos(e)];strokes.push(cur);paint()});
    pad.addEventListener('pointermove',e=>{if(!cur)return;cur.push(pos(e));paint()});
    const lift=()=>{cur=null};pad.addEventListener('pointerup',lift);pad.addEventListener('pointercancel',lift);
    $('#sclear').onclick=()=>{strokes=[];paint()};
    $('#sseg').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;$$('#sseg button').forEach(x=>x.classList.toggle('on',x===b));$('#sdraw').hidden=tab!=='draw';$('#stype').hidden=tab!=='type'};
    $('#scol').onclick=e=>{const b=e.target.closest('button');if(!b)return;ink=b.dataset.c;$$('#scol button').forEach(x=>x.classList.toggle('on',x===b));paint()};
    async function makeSig(){
      let c,w,h;
      if(tab==='draw'){
        const pts=strokes.flat();if(!pts.length)throw Error('Draw your signature first.');
        const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),m=10,x0=Math.min(...xs)-m,y0=Math.min(...ys)-m;
        w=Math.ceil(Math.max(...xs)-Math.min(...xs)+2*m);h=Math.ceil(Math.max(...ys)-Math.min(...ys)+2*m);
        c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.translate(-x0,-y0);x.strokeStyle=ink;trace(x,strokes);
      }else{
        const t=$('#stext').value.trim();if(!t)throw Error('Type your name first.');
        if(document.fonts&&document.fonts.load)await document.fonts.load('64px "Dancing Script"').catch(()=>{});
        const f='64px "Dancing Script",cursive',m=document.createElement('canvas').getContext('2d');m.font=f;
        w=Math.ceil(m.measureText(t).width)+24;h=110;c=document.createElement('canvas');c.width=w;c.height=h;
        const x=c.getContext('2d');x.font=f;x.fillStyle=ink;x.textBaseline='middle';x.fillText(t,12,h/2);
      }
      const blob=await new Promise(r=>c.toBlob(r,'image/png'));
      return{bytes:new Uint8Array(await blob.arrayBuffer()),w,h,url:URL.createObjectURL(blob)};
    }
    $('#suse').onclick=async()=>{
      try{
        sig=await makeSig();
        sg.fw=.28;sg.fx=1-sg.fw-.08;sg.fy=Math.max(0,.9-sg.fw*sig.h/sig.w*(cv.width/cv.height||1));
        $('#spad').hidden=true;$('#sready').hidden=false;$('#sprev').src=sig.url;$('#res').innerHTML='';
        $('#shint').textContent='Drag the signature to the right spot. Use the corners to resize it.';drawSig();
      }catch(e){$('#res').innerHTML=`<div class="msg err" role="alert">${esc(e.message)}</div>`}
    };
    $('#schange').onclick=()=>{sig=null;$('#spad').hidden=false;$('#sready').hidden=true;$('#shint').textContent='Create your signature on the right. Then drag it to the right spot on the page.';drawSig()};
    const hf=fw=>fw*sig.h/sig.w*(cv.width/cv.height),cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
    sb.addEventListener('pointerdown',e=>{
      if(!sig)return;e.preventDefault();sb.setPointerCapture(e.pointerId);
      d={h:e.target.dataset.h||'move',x:e.clientX,y:e.clientY,s:{...sg},w:wrap.getBoundingClientRect()};
    });
    sb.addEventListener('pointermove',e=>{
      if(!d)return;
      const dx=(e.clientX-d.x)/d.w.width,dy=(e.clientY-d.y)/d.w.height,s=d.s,H0=hf(s.fw);
      if(d.h==='move')sg={...sg,fx:cl(s.fx+dx,0,1-s.fw),fy:cl(s.fy+dy,0,1-H0)};
      else{
        const east=d.h.includes('e'),south=d.h.includes('s'),fw=cl(east?s.fw+dx:s.fw-dx,.06,Math.min(1,1/hf(1))),H=hf(fw);
        const ax=east?s.fx:s.fx+s.fw,ay=south?s.fy:s.fy+H0;
        sg={fw,fx:cl(east?ax:ax-fw,0,1-fw),fy:cl(south?ay:ay-H,0,1-H)};
      }
      drawSig();
    });
    const drop=()=>{d=null};sb.addEventListener('pointerup',drop);sb.addEventListener('pointercancel',drop);
  }

  /* run, save, result */
  async function save(r){
    if(!sb)return '';
    const path=`${user.id}/${crypto.randomUUID()}.${r.name.split('.').pop()}`;
    const up=await sb.storage.from('pdf-files').upload(path,r.blob,{contentType:(r.blob.type||'application/octet-stream').split(';')[0]});
    if(up.error)return 'Not saved to My files: '+up.error.message;
    const ins=await sb.from('file_history').insert({tool:key,input_names:files.map(f=>f.name),output_name:r.name,output_path:path,input_size:files.reduce((a,f)=>a+f.size,0),output_size:r.blob.size});
    if(ins.error){await sb.storage.from('pdf-files').remove([path]);return 'Not saved to My files: '+ins.error.message}
    return 'A copy is saved in My files.';
  }
  function showDone(r,note){
    $('#res').innerHTML=`<div class="done"><h2>Your file is ready</h2><p class="mu">${esc(r.name)} · ${fmt(r.blob.size)}</p><a class="btn pri lg" download="${esc(r.name)}" href="${URL.createObjectURL(r.blob)}">Download</a><p class="mu">${esc(note)}</p>${r.warn?`<p class="msg err" role="alert">${esc(r.warn)}</p>`:''}<div class="row2"><button class="btn" id="back">Back to options</button><button class="btn" id="again">Start over</button></div></div>`;
    $('#side').classList.add('fin');
  }
  $('#res').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='back'){$('#res').innerHTML='';$('#side').classList.remove('fin')}
    if(b.id==='again'){files=[];draw();thumbs();cropInit()}
  });
  $('#go').onclick=async()=>{
    const go=$('#go');
    try{
      if(!files.length)throw Error('Choose a file first.');
      if(key==='merge'&&files.length<2)throw Error('Choose at least 2 PDF files to merge.');
      go.disabled=true;status('Working…');
      const r=await R[key](files);
      showDone(r,user?await save(r):'Log in to keep a copy in My files.');
    }catch(e){
      let m=e.message||String(e);
      if(m==='ENGINE')m='Could not load the security engine. Check your internet connection, reload the page and try again.';
      else if(e.name==='PasswordException')m='This PDF is password protected. Remove the password first.';
      else if(/parse|Invalid PDF|No PDF header/i.test(m))m='This file could not be read. It may be damaged.';
      $('#res').innerHTML=`<div class="msg err" role="alert">${esc(m)}</div>`;
    }finally{go.disabled=false}
  };
  draw();
}
})();
