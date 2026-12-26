/* Edit PDF: objects are kept in screen units (PDF points, top-left origin) and written into the PDF on save */
window.PDFEditor=(()=>{
  const $=q=>document.querySelector(q),uid=()=>Math.random().toString(36).slice(2),RASTER=3;
  const TOOLS=[['select','Select / move'],['edit','Edit text'],['text','Add text'],['white','Erase'],['redact','Redact'],['highlight','Highlight'],['underline','Underline'],['strike','Strikeout'],['pen','Draw'],['line','Line'],['arrow','Arrow'],['rect','Rectangle'],['ellipse','Ellipse'],['image','Image'],['check','✓ Tick'],['cross','✗ Cross'],['stamp','Stamp'],['note','Note'],['link','Link']];
  let file=null,data,pdf,pages=[],n=0,zoom=1,tool='select',objs=[],undo=[],redo=[],sel=null,drag=null,images={},fields=[],values={},ticket=0,bg,ov,opening=null;
  const style={color:'#111111',fill:'none',size:14,width:2,font:'Helvetica',b:false,i:false,opacity:1,stamp:'APPROVED'};
  const fam=f=>f==='Times'?'"Times New Roman",serif':f==='Courier'?'"Courier New",monospace':'Arial,sans-serif';
  const snap=()=>{undo.push(JSON.stringify(objs));if(undo.length>100)undo.shift();redo=[]};
  const step=(from,to)=>{if(!from.length)return;to.push(JSON.stringify(objs));objs=JSON.parse(from.pop());sel=null;draw();props()};
  const css=o=>`${o.i?'italic ':''}${o.b?'bold ':''}${o.size}px ${fam(o.font)}`;
  function measure(o){const g=ov.getContext('2d');g.save();g.font=css(o);const l=o.text.split('\n');o.w=Math.max(8,...l.map(t=>g.measureText(t).width));o.h=l.length*o.size*1.2;g.restore()}

  /* one painter for the screen and for the raster copies */
  function paint(g,o){
    g.save();g.globalAlpha=o.opacity??1;g.strokeStyle=g.fillStyle=o.color;g.lineWidth=o.width||1;g.lineCap=g.lineJoin='round';
    const {x,y,w,h}=o;
    if(o.cover){g.fillStyle=o.cover.c;g.fillRect(o.cover.x,o.cover.y,o.cover.w,o.cover.h);g.fillStyle=o.color}
    if(o.type==='text'||o.type==='note'){if(o.type==='note'){g.fillStyle='#fff3a3';g.fillRect(x-4,y-4,w+8,h+8);g.fillStyle='#222'}
      g.font=css(o);g.textBaseline='alphabetic';o.text.split('\n').forEach((t,i)=>g.fillText(t,x,y+o.size*(.95+i*1.2)))}
    else if(o.type==='white'){g.fillStyle=o.color;g.fillRect(x,y,w,h)}
    else if(o.type==='redact'){g.globalAlpha=1;g.fillStyle='#000';g.fillRect(x,y,w,h)}
    else if(o.type==='highlight'){g.globalCompositeOperation='multiply';g.fillStyle=o.color;g.fillRect(x,y,w,h)}
    else if(o.type==='underline'||o.type==='strike'){const Y=o.type==='underline'?y+h:y+h/2;g.beginPath();g.moveTo(x,Y);g.lineTo(x+w,Y);g.stroke()}
    else if(o.type==='rect'||o.type==='ellipse'){g.beginPath();if(o.type==='rect')g.rect(x,y,w,h);else g.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,7);if(o.fill!=='none'){g.fillStyle=o.fill;g.fill()}g.stroke()}
    else if(o.pts){g.beginPath();o.pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](x+p[0]*w,y+p[1]*h));g.stroke();
      if(o.type==='arrow'){const [a,b]=o.pts.map(p=>[x+p[0]*w,y+p[1]*h]),t=Math.atan2(b[1]-a[1],b[0]-a[0]),L=6+o.width*3;g.beginPath();for(const d of[-.45,.45]){g.moveTo(b[0],b[1]);g.lineTo(b[0]-L*Math.cos(t+d),b[1]-L*Math.sin(t+d))}g.stroke()}}
    else if(o.type==='image'){const im=images[o.img].el;g.drawImage(im,x,y,w,h)}
    else if(o.type==='check'||o.type==='cross'){g.lineWidth=Math.max(1.5,w/8);g.beginPath();if(o.type==='check'){g.moveTo(x,y+h*.55);g.lineTo(x+w*.35,y+h);g.lineTo(x+w,y)}else{g.moveTo(x,y);g.lineTo(x+w,y+h);g.moveTo(x+w,y);g.lineTo(x,y+h)}g.stroke()}
    else if(o.type==='stamp'){g.lineWidth=Math.max(1,h/14);g.strokeRect(x,y,w,h);g.font=`bold ${h*.55}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(o.text,x+w/2,y+h/2,w*.9)}
    else if(o.type==='link'){g.setLineDash([4,3]);g.strokeStyle='#1a5fd0';g.lineWidth=1;g.strokeRect(x,y,w,h)}
    g.restore();
  }
  function draw(){
    if(!ov)return;const g=ov.getContext('2d'),k=ov.width/pages[n].w;g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,pages[n].w,pages[n].h);
    const here=objs.filter(o=>o.page===n);here.forEach(o=>paint(g,o));
    if(tool==='edit'){g.strokeStyle='#2b7de9';g.lineWidth=.6;g.setLineDash([3,2]);for(const s of pages[n].segs||[])if(!here.some(o=>o.src===s.id))g.strokeRect(s.x,s.y,s.w,s.h);g.setLineDash([])}
    const o=here.find(o=>o.id===sel);if(o){g.strokeStyle='#e0245e';g.lineWidth=1/zoom;g.strokeRect(o.x-2,o.y-2,o.w+4,o.h+4);g.fillStyle='#e0245e';g.fillRect(o.x+o.w-2,o.y+o.h-2,8/zoom,8/zoom)}
  }
  async function show(){
    const my=++ticket,p=pages[n],pg=await pdf.getPage(n+1);if(my!==ticket)return;
    const dpr=Math.min(2,window.devicePixelRatio||1),vp=pg.getViewport({scale:zoom*dpr}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
    await pg.render({canvasContext:c.getContext('2d'),viewport:vp,intent:'print',background:'#fff'}).promise;if(my!==ticket)return;
    bg.width=ov.width=c.width;bg.height=ov.height=c.height;bg.getContext('2d').drawImage(c,0,0);
    $('#ed-sheet').style.width=p.w*zoom+'px';$('#ed-page').textContent=`${n+1} / ${pages.length}`;$('#ed-zoom').textContent=Math.round(zoom*100)+'%';
    if(!p.segs){
      p.segs=[];const lib=await PDFLib.PDFDocument.load(data.slice(),{ignoreEncryption:true});const P=await window.DW.readPage(pg,lib,n);
      if(!P.lost)for(const L of P.lines)for(const s of L.segs)p.segs.push({id:uid(),x:s.x,y:L.y-s.size*.95,w:s.x2-s.x,h:s.size*1.25,size:s.size,text:s.text,run:s.runs[0]});
    }
    draw();
  }
  function colours(s){ /* background and text colour under a line of the original page */
    const k=bg.width/pages[n].w,d=bg.getContext('2d').getImageData(Math.max(0,s.x*k-2),Math.max(0,s.y*k),Math.max(1,s.w*k+4),Math.max(1,s.h*k)).data,count={};
    for(let i=0;i<d.length;i+=4){const c=[d[i],d[i+1],d[i+2]].map(v=>v>>3<<3).join();count[c]=(count[c]||0)+1}
    const hex=a=>'#'+a.map(v=>(v>=248?255:v).toString(16).padStart(2,'0')).join(''),list=Object.entries(count).sort((a,b)=>b[1]-a[1]).map(e=>[e[0].split(',').map(Number),e[1]]);
    const back=list[0][0],ink=list.filter(([c])=>c.reduce((t,v,i)=>t+Math.abs(v-back[i]),0)>120)[0]?.[0]||[0,0,0];
    return{back:hex(back),ink:hex(ink)};
  }
  const at=e=>{const r=ov.getBoundingClientRect();return[(e.clientX-r.left)/r.width*pages[n].w,(e.clientY-r.top)/r.height*pages[n].h]};
  const hit=(x,y)=>[...objs].reverse().find(o=>o.page===n&&x>=o.x-4&&x<=o.x+o.w+4&&y>=o.y-4&&y<=o.y+o.h+4);
  function add(o){o={id:uid(),page:n,opacity:style.opacity,color:style.color,width:style.width,fill:style.fill,...o};objs.push(o);sel=o.id;return o}
  function down(e){
    const [x,y]=at(e);ov.setPointerCapture(e.pointerId);
    const s=objs.find(o=>o.id===sel&&o.page===n);
    if(s&&Math.abs(x-s.x-s.w)<10/zoom&&Math.abs(y-s.y-s.h)<10/zoom){snap();drag={o:s,mode:'size'};return}
    let o=hit(x,y);
    if(tool==='edit'&&!o){const g=(pages[n].segs||[]).find(g=>x>=g.x&&x<=g.x+g.w&&y>=g.y&&y<=g.y+g.h);if(!g)return;snap();const c=colours(g),f=g.run.f||'';
      o=add({type:'text',src:g.id,x:g.x,y:g.y+g.size*.0,text:g.text,size:Math.round(g.size*10)/10,color:c.ink,font:/times|georgia|cambria/i.test(f)?'Times':/courier/i.test(f)?'Courier':'Helvetica',b:!!g.run.b,i:!!g.run.i,opacity:1,cover:{x:g.x-1,y:g.y,w:g.w+2,h:g.h,c:c.back}});measure(o);draw();props();return}
    if(tool==='select'||tool==='edit'||(o&&(tool==='text'||tool==='note')&&o.type===tool)){sel=o?.id||null;if(o){snap();drag={o,mode:'move',dx:x-o.x,dy:y-o.y}}draw();props();return}
    if(tool==='image'){$('#ed-file').dataset.at=x+','+y;$('#ed-file').click();return}
    snap();
    if(tool==='text'||tool==='note'){o=add({type:tool,x,y,text:tool==='note'?'Note':'Type here',size:style.size,font:style.font,b:style.b,i:style.i});measure(o)}
    else if(tool==='check'||tool==='cross')add({type:tool,x:x-8,y:y-8,w:16,h:16});
    else if(tool==='stamp')add({type:'stamp',x:x-70,y:y-18,w:140,h:36,text:style.stamp==='DATE'?new Date().toLocaleDateString('en-IN'):style.stamp});
    else if(tool==='pen'){o=add({type:'pen',x:0,y:0,w:1,h:1,pts:[[x,y]]});drag={o,mode:'pen'}}
    else{o=add({type:tool,x,y,w:0,h:0,color:tool==='highlight'&&style.color==='#111111'?'#ffe600':tool==='white'?'#ffffff':style.color});drag={o,mode:'new',sx:x,sy:y,ex:x,ey:y}}
    draw();props();
  }
  function move(e){
    if(!drag)return;const [x,y]=at(e),o=drag.o;
    if(drag.mode==='move'){const dx=x-drag.dx-o.x,dy=y-drag.dy-o.y;o.x+=dx;o.y+=dy}
    else if(drag.mode==='pen')o.pts.push([x,y]);
    else if(drag.mode==='new'){drag.ex=x;drag.ey=y;o.x=Math.min(x,drag.sx);o.y=Math.min(y,drag.sy);o.w=Math.abs(x-drag.sx);o.h=Math.abs(y-drag.sy)}
    else{const w=Math.max(6,x-o.x),h=Math.max(6,y-o.y);if(o.type==='text'||o.type==='note'){o.size=Math.max(4,Math.round(o.size*h/o.h));measure(o)}else{o.h=o.type==='image'?w*o.h/o.w:h;o.w=w}}
    draw();
    if(drag.mode==='pen'){const g=ov.getContext('2d');g.strokeStyle=o.color;g.lineWidth=o.width;g.beginPath();o.pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.stroke()}
  }
  function up(){
    if(!drag)return;const {o,mode}=drag;
    if(mode==='pen'){const X=o.pts.map(p=>p[0]),Y=o.pts.map(p=>p[1]);o.x=Math.min(...X);o.y=Math.min(...Y);o.w=Math.max(1,Math.max(...X)-o.x);o.h=Math.max(1,Math.max(...Y)-o.y);o.pts=o.pts.map(p=>[(p[0]-o.x)/o.w,(p[1]-o.y)/o.h])}
    else if(mode==='new'){
      if(o.type==='line'||o.type==='arrow'){if(Math.hypot(o.w,o.h)<4)objs.pop();else{o.w=o.w||1;o.h=o.h||1;o.pts=[[(drag.sx-o.x)/o.w,(drag.sy-o.y)/o.h],[(drag.ex-o.x)/o.w,(drag.ey-o.y)/o.h]]}}
      else if(o.w<4||o.h<4)objs.pop();
      else if(o.type==='link'){const u=prompt('Web address for this link','https://');if(u&&/^(https?:|mailto:)/i.test(u))o.url=u;else objs.pop()}
    }
    drag=null;draw();props();
  }
  function props(){
    const o=objs.find(o=>o.id===sel),box=$('#ed-sel');if(!box)return;box.style.visibility=o?'visible':'hidden';if(!o)return;
    const t=$('#ed-text');t.hidden=o.text===undefined;if(o.text!==undefined&&t.value!==o.text)t.value=o.text;
  }
  function set(key,val){
    style[key]=val;const o=objs.find(o=>o.id===sel);
    if(o&&key!=='stamp'){snap();o[key]=val;if(o.type==='text'||o.type==='note')measure(o);draw()}
  }
  function remove(){const o=objs.find(o=>o.id===sel);if(!o)return;snap();
    if(o.src&&o.text!==''){o.text='';measure(o)}else objs=objs.filter(x=>x!==o);sel=null;draw();props()}
  function build(){
    const color=(k,l,v)=>`<label>${l}<input type="color" data-k="${k}" value="${v}"></label>`;
    $('#stage').innerHTML=`<div class="ed"><div class="ed-tools" role="toolbar" aria-label="Editing tools">${TOOLS.map(([k,l])=>`<button type="button" data-t="${k}">${l}</button>`).join('')}</div>
    <div class="ed-bar">${color('color','Colour',style.color)}<label>Fill<select data-k="fill"><option value="none">None</option><option value="#ffffff">White</option><option value="#ffe600">Yellow</option><option value="#cfe3ff">Blue</option><option value="#d9f2d9">Green</option></select></label>
    <label>Text size<input type="number" data-k="size" min="4" max="200" value="${style.size}"></label><label>Line<input type="number" data-k="width" min="0.5" max="30" step="0.5" value="${style.width}"></label>
    <label>Font<select data-k="font"><option>Helvetica</option><option>Times</option><option>Courier</option></select></label><button type="button" data-tg="b"><b>B</b></button><button type="button" data-tg="i"><i>I</i></button>
    <label>Opacity<input type="range" data-k="opacity" min="0.1" max="1" step="0.1" value="1"></label><label>Stamp<select data-k="stamp">${['APPROVED','PAID','REJECTED','DRAFT','CONFIDENTIAL','COPY','URGENT','DATE'].map(s=>`<option>${s}</option>`).join('')}</select></label></div>
    <div class="ed-bar"><button type="button" data-a="undo">↶ Undo</button><button type="button" data-a="redo">↷ Redo</button><button type="button" data-a="prev">‹ Page</button><span id="ed-page"></span><button type="button" data-a="next">Page ›</button><button type="button" data-a="out">−</button><span id="ed-zoom"></span><button type="button" data-a="in">+</button><button type="button" data-a="fit">Fit</button></div>
    <div id="ed-sel" class="ed-bar" style="visibility:hidden"><textarea id="ed-text" rows="2" aria-label="Text of the selected item"></textarea><button type="button" data-a="dup">Duplicate</button><button type="button" data-a="del">Delete</button></div>
    <div id="ed-forms"></div><div class="ed-view"><div id="ed-sheet"><canvas></canvas><canvas></canvas></div></div><input type="file" id="ed-file" accept="image/png,image/jpeg" hidden></div>`;
    [bg,ov]=$('#ed-sheet').children;const root=$('.ed');
    const mark=()=>{root.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===tool));root.querySelectorAll('[data-tg]').forEach(b=>b.classList.toggle('on',!!style[b.dataset.tg]));ov.style.touchAction=tool==='select'?'pan-y':'none'};
    root.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.t){tool=d.t;sel=null;mark();draw();props();return}
      if(d.tg){const o=objs.find(o=>o.id===sel);set(d.tg,!(o?o[d.tg]:style[d.tg]));mark();return}
      const o=objs.find(o=>o.id===sel);
      ({undo:()=>step(undo,redo),redo:()=>step(redo,undo),del:remove,dup:()=>{if(o){snap();const c={...o,id:uid(),x:o.x+12,y:o.y+12};delete c.cover;delete c.src;objs.push(c);sel=c.id;draw()}},
        prev:()=>{if(n){n--;sel=null;props();show()}},next:()=>{if(n<pages.length-1){n++;sel=null;props();show()}},
        in:()=>{zoom=Math.min(4,zoom*1.25);show()},out:()=>{zoom=Math.max(.25,zoom/1.25);show()},fit:()=>{fit();show()}})[d.a]?.()};
    root.onchange=async e=>{const t=e.target;
      if(t.id==='ed-file'){const f=t.files[0];t.value='';if(!f)return;const url=await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)}),el=new Image();el.src=url;try{await el.decode()}catch{return}
        const id=uid(),[x,y]=t.dataset.at.split(',').map(Number),w=Math.min(200,pages[n].w/2);images[id]={el,url};snap();add({type:'image',img:id,x,y,w,h:w*el.naturalHeight/el.naturalWidth});draw();props();return}
      if(t.dataset.f){values[t.dataset.f]=t.type==='checkbox'?t.checked:t.value;return}
      if(t.dataset.k)set(t.dataset.k,t.type==='number'||t.type==='range'?Math.max(+t.min,Math.min(+t.max,+t.value||+t.min)):t.value)};
    $('#ed-text').oninput=e=>{const o=objs.find(o=>o.id===sel);if(!o)return;o.text=e.target.value;if(o.type!=='stamp')measure(o);draw()};
    $('#ed-text').onfocus=()=>snap();
    ov.onpointerdown=down;ov.onpointermove=move;ov.onpointerup=ov.onpointercancel=up;mark();
  }
  document.addEventListener('keydown',e=>{
    if(!file||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();step(undo,redo)}else if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();step(redo,undo)}
    else if(k==='delete'||k==='backspace'){if(sel){e.preventDefault();remove()}}
  });
  const fit=()=>{zoom=Math.max(.25,Math.min(2,($('.ed-view').clientWidth-24)/pages[n].w))};
  async function load(f){
    data=new Uint8Array(await f.arrayBuffer());pdf=await pdfjsLib.getDocument({data:data.slice()}).promise;
    pages=[];for(let i=1;i<=pdf.numPages;i++){const v=(await pdf.getPage(i)).getViewport({scale:1});pages.push({w:v.width,h:v.height})}
    n=0;tool='select';objs=[];undo=[];redo=[];sel=null;images={};values={};build();fit();await show();
    try{const lib=await PDFLib.PDFDocument.load(data.slice(),{ignoreEncryption:true});fields=lib.getForm().getFields().map(x=>({name:x.getName(),kind:x.constructor.name.replace(/^PDF/,''),value:x.getText?x.getText()||'':x.isChecked?x.isChecked():x.getSelected?x.getSelected()[0]||'':null,options:x.getOptions?.()}))}catch{fields=[]}
    const usable=fields.filter(x=>x.value!==null),E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    if(usable.length)$('#ed-forms').innerHTML=`<details class="ed-forms" open><summary>Fill form (${usable.length} fields)</summary>${usable.map(x=>`<label>${E(x.name)}${typeof x.value==='boolean'?`<input type="checkbox" data-f="${E(x.name)}"${x.value?' checked':''}>`:x.options?`<select data-f="${E(x.name)}"><option></option>${x.options.map(o=>`<option${o===x.value?' selected':''}>${E(o)}</option>`).join('')}</select>`:`<input type="text" data-f="${E(x.name)}" value="${E(x.value)}">`}</label>`).join('')}</details>`;
  }
  function open(f){
    if(f===file)return;file=f||null;ticket++;
    if(!f){objs=[];images={};values={};if($('#stage'))$('#stage').innerHTML='';ov=null;return}
    opening=load(f).catch(e=>{$('#stage').innerHTML=`<p class="msg err">${e.name==='PasswordException'?'This PDF is password protected. Unlock it first.':'This PDF could not be opened.'}</p>`;pdf=null});
  }
  async function save(){
    await opening;if(!pdf)throw Error('This PDF could not be opened.');
    if(!objs.length&&!Object.keys(values).length)throw Error('Nothing has been changed yet.');
    const {PDFDocument,rgb,BlendMode,PDFName,PDFString,pushGraphicsState,popGraphicsState,concatTransformationMatrix}=PDFLib;
    const doc=await PDFDocument.load(data.slice());
    if(Object.keys(values).length){const form=doc.getForm();for(const [k,v] of Object.entries(values)){const f=form.getField(k);try{if(f.check)v?f.check():f.uncheck();else if(f.setText)f.setText(v);else if(v)f.select(v);else f.clear()}catch{throw Error(`The form field "${k}" could not be filled. Use English letters and numbers.`)}}}
    const out=doc.getPages(),fontCache={};
    for(let i=0;i<out.length;i++){
      const list=objs.filter(o=>o.page===i);if(!list.length)continue;
      const page=out[i],pg=await pdf.getPage(i+1),vp=pg.getViewport({scale:1}),H=vp.height;
      if(list.some(o=>o.type==='redact')){ /* redaction: rebuild the page as a picture so hidden content is really gone */
        const big=pg.getViewport({scale:RASTER}),c=document.createElement('canvas');c.width=big.width;c.height=big.height;const g=c.getContext('2d');
        await pg.render({canvasContext:g,viewport:big,intent:'print',background:'#fff'}).promise;g.setTransform(RASTER,0,0,RASTER,0,0);list.filter(o=>o.type!=='link').forEach(o=>paint(g,o));
        doc.removePage(i);const fresh=doc.insertPage(i,[vp.width,H]);fresh.drawImage(await doc.embedJpg(c.toDataURL('image/jpeg',.92)),{x:0,y:0,width:vp.width,height:H});
        list.filter(o=>o.type==='link').forEach(o=>link(fresh,[o.x,H-o.y-o.h,o.x+o.w,H-o.y],o.url));continue}
      const O=vp.convertToPdfPoint(0,H),ex=vp.convertToPdfPoint(1,H),ey=vp.convertToPdfPoint(0,H-1);
      page.pushOperators(pushGraphicsState(),concatTransformationMatrix(ex[0]-O[0],ex[1]-O[1],ey[0]-O[0],ey[1]-O[1],O[0],O[1]));
      for(const o of list){
        if(o.type==='link'){const a=vp.convertToPdfPoint(o.x,o.y),b=vp.convertToPdfPoint(o.x+o.w,o.y+o.h);link(page,[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],o.url);continue}
        if(o.cover){const c=o.cover;page.drawRectangle({x:c.x,y:H-c.y-c.h,width:c.w,height:c.h,color:hex(c.c)})}
        if((o.type==='text'&&await vector(page,o,H))||(o.type==='text'&&!o.text))continue;
        if(o.type==='white'){page.drawRectangle({x:o.x,y:H-o.y-o.h,width:o.w,height:o.h,color:hex(o.color)});continue}
        /* everything else is drawn exactly as seen, as a sharp transparent picture */
        const pad=(o.width||1)*3+10,c=document.createElement('canvas'),bw=o.w+pad*2,bh=o.h+pad*2;c.width=Math.ceil(bw*RASTER);c.height=Math.ceil(bh*RASTER);const g=c.getContext('2d');
        g.scale(RASTER,RASTER);g.translate(pad-o.x,pad-o.y);const copy={...o,cover:null};if(o.type==='highlight'){copy.type='white';copy.opacity=1}paint(g,copy);
        page.drawImage(await doc.embedPng(c.toDataURL()),{x:o.x-pad,y:H-o.y+pad-c.height/RASTER,width:c.width/RASTER,height:c.height/RASTER,blendMode:o.type==='highlight'?BlendMode.Multiply:BlendMode.Normal,opacity:o.type==='highlight'?o.opacity:1});
      }
      page.pushOperators(popGraphicsState());
    }
    function hex(h){return rgb(...[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255))}
    function link(page,rect,url){const a=doc.context.register(doc.context.obj({Type:'Annot',Subtype:'Link',Rect:rect,Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PDFString.of(url)}}));let list=page.node.Annots();if(!list){list=doc.context.obj([]);page.node.set(PDFName.of('Annots'),list)}list.push(a)}
    async function vector(page,o,H){ /* real selectable text where the standard fonts can write it */
      const map={Helvetica:['Helvetica','HelveticaBold','HelveticaOblique','HelveticaBoldOblique'],Times:['TimesRoman','TimesRomanBold','TimesRomanItalic','TimesRomanBoldItalic'],Courier:['Courier','CourierBold','CourierOblique','CourierBoldOblique']};
      const key=map[o.font][(o.b?1:0)+(o.i?2:0)],font=fontCache[key]||=await doc.embedFont(PDFLib.StandardFonts[key]),lines=o.text.split('\n');
      try{lines.forEach(l=>font.encodeText(l))}catch{return false}
      lines.forEach((l,k)=>page.drawText(l,{x:o.x,y:H-o.y-o.size*(.95+k*1.2),size:o.size,font,color:hex(o.color),opacity:o.opacity}));return true;
    }
    const covered=objs.some(o=>o.cover||o.type==='white')&&!objs.some(o=>o.type==='redact');
    return{blob:new Blob([await doc.save()],{type:'application/pdf'}),covered};
  }
  return{open,save};
})();
