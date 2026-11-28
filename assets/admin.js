const API=localStorage.getItem('patmutyun_api')||'https://patmutyun-cms-api.araratavetisyan777999.workers.dev';
let token=sessionStorage.getItem('patmutyun_token')||'';
let setup=false;
let db={articles:[],archive:[],quotes:[],settings:{}};
const $=function(s){return document.querySelector(s)};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
async function api(path,options){
  options=options||{};
  const headers=Object.assign({},options.headers||{});
  if(options.body && !(options.body instanceof FormData)) headers['Content-Type']='application/json';
  if(token) headers.Authorization='Bearer '+token;
  const response=await fetch(API+path,{method:options.method||'GET',headers:headers,body:options.body});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error||'Հարցումը ձախողվեց');
  return data;
}
async function init(){
  try{
    const status=await api('/api/status');
    setup=!status.hasAdmin;
    $('#status').textContent='● API հասանելի է';
    $('#auth-title').textContent=setup?'Ստեղծել գլխավոր ադմինի հաշիվ':'Բարի վերադարձ';
    $('#auth-desc').textContent=setup?'Սա առաջին և միակ ադմինի գրանցումն է։ Ընտրիր առնվազն 12 նիշանոց գաղտնաբառ։':'Մուտք գործիր՝ կայքը կառավարելու համար։';
    $('#confirm-wrap').classList.toggle('hide',!setup);
    $('#submit').textContent=setup?'Ստեղծել ադմինի հաշիվ →':'Մուտք գործել →';
  }catch(error){
    $('#status').textContent='● API կապի սխալ';
    $('#error').textContent='Չհաջողվեց կապ հաստատել CMS API-ի հետ։ Թարմացրու էջը կամ ստուգիր API հասցեն Կարգավորումներում։';
  }
}
$('#auth').addEventListener('submit',async function(event){
  event.preventDefault();
  try{
    const password=$('#password').value;
    if(setup && password!==$('#confirm').value) throw new Error('Գաղտնաբառերը չեն համընկնում։');
    const data=await api(setup?'/api/setup':'/api/login',{method:'POST',body:JSON.stringify({email:$('#email').value,password:password})});
    token=data.token;
    sessionStorage.setItem('patmutyun_token',token);
    await enter();
  }catch(error){$('#error').textContent=error.message}
});
async function enter(){
  try{
    db=await api('/api/admin/content');
    if(!db.articles)db.articles=[];
    if(!db.archive)db.archive=[];
    if(!db.quotes)db.quotes=[];
    if(!db.settings)db.settings={};
    $('#login').classList.add('hide');
    $('#workspace').classList.remove('hide');
    $('#logout').classList.remove('hide');
    selectTab('overview');
  }catch(error){$('#error').textContent=error.message}
}
$('#logout').addEventListener('click',function(){
  sessionStorage.removeItem('patmutyun_token');
  location.reload();
});
const titles={overview:'Ընդհանուր պատկեր',articles:'Հոդվածներ և նյութեր',books:'Գրադարան / գրքեր',archive:'Պահոց',quotes:'Խոսքեր',design:'UI Studio',code:'Կոդային խմբագրում',settings:'Կարգավորումներ'};
document.querySelectorAll('aside button[data-tab]').forEach(function(button){
  button.addEventListener('click',function(){selectTab(button.dataset.tab)});
});
function selectTab(name){
  document.querySelectorAll('aside button[data-tab]').forEach(function(button){button.classList.toggle('active',button.dataset.tab===name)});
  $('#title').textContent=titles[name]||name;
  if(name==='overview')return overview();
  if(name==='design')return design();
  if(name==='code')return codeEditor();
  if(name==='settings')return settings();
  return collection(name);
}
function overview(){
  $('#workspace').innerHTML='<p class="muted">Բարի գալուստ պատմության նախագծի կառավարման կենտրոն։</p>'+
  '<div class="stats">'+
  '<div class="stat"><small>ՀՐԱՊԱՐԱԿՎԱԾ ՆՅՈՒԹԵՐ</small><strong>'+db.articles.filter(function(x){return x.status==='published'&&x.contentType!=='book'}).length+'</strong></div>'+
  '<div class="stat"><small>ԳՐՔԵՐ</small><strong>'+db.articles.filter(function(x){return x.contentType==='book'}).length+'</strong></div>'+
  '<div class="stat"><small>ՊԱՀՈՑ</small><strong>'+db.archive.length+'</strong></div>'+
  '<div class="stat"><small>ԽՈՍՔԵՐ</small><strong>'+db.quotes.length+'</strong></div>'+
  '<div class="stat"><small>ԿԱՅՔ</small><strong style="font-size:17px">Ակտիվ</strong></div></div>'+
  '<div class="panel"><h3>Արագ գործողություններ</h3><button class="action" id="quick-add">＋ Ավելացնել նյութ</button> <button class="action secondary" id="quick-design">Փոխել տեսքը</button></div>'+
  '<div class="panel"><b>Կառավարման հնարավորություններ</b><p class="muted">Բովանդակության տեսողական խմբագրում, JSON կոդային խմբագրում, գրքերի և ֆայլերի հղումներ, embed-ներ և պահուստային պատճեն։</p></div>';
  $('#quick-add').onclick=function(){selectTab('articles');edit('articles',null)};
  $('#quick-design').onclick=function(){selectTab('design')};
}
function collection(type){
  const items=type==='books'?db.articles.filter(x=>x.contentType==='book'):(db[type]||[]);
  const key=type==='quotes'?'text':'title';
  const label=type==='articles'?'նյութ':type==='archive'?'պահոցի նյութ':'խոսք';
  const categories=[...new Set(items.map(x=>x.category||x.kind||x.author).filter(Boolean))];
  $('#workspace').innerHTML='<div class="toolbar"><div><h2>'+titles[type]+'</h2><p class="muted">Կառավարիր '+items.length+' գրառում․ որոնիր, զտիր և խմբագրիր։</p></div><button class="action" id="add">＋ Ավելացնել</button></div>'+
  '<div class="panel"><div class="collection-tools" style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:14px"><input id="collection-search" type="search" placeholder="Որոնել վերնագրով կամ նկարագրությամբ…" style="flex:1;min-width:190px;padding:10px;border:1px solid #dce1d8;border-radius:6px"><select id="collection-filter" style="padding:10px;border:1px solid #dce1d8;border-radius:6px;background:#fff"><option value="">Բոլոր տեսակները</option>'+categories.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select>'+(type==='articles'?'<select id="status-filter" style="padding:10px;border:1px solid #dce1d8;border-radius:6px;background:#fff"><option value="">Բոլոր կարգավիճակները</option><option value="published">Հրապարակված</option><option value="draft">Սևագիր</option></select>':'')+'</div>'+
  '<p id="collection-count" class="muted" aria-live="polite"></p><div style="overflow-x:auto"><table class="data"><thead><tr><th>ՎԵՐՆԱԳԻՐ</th><th>ԿԱՏԵԳՈՐԻԱ / ՏԵՍԱԿ</th><th>ԿԱՐԳԱՎԻՃԱԿ</th><th>ԳՈՐԾՈՂՈՒԹՅՈՒՆ</th></tr></thead><tbody id="collection-rows"></tbody></table></div><p id="collection-empty" class="muted" hidden>Համապատասխան նյութեր չգտնվեցին։</p></div>';
  $('#add').onclick=function(){edit(type,null)};
  function draw(){
    const q=$('#collection-search').value.trim().toLocaleLowerCase('hy');
    const cat=$('#collection-filter').value;
    const status=$('#status-filter')?$('#status-filter').value:'';
    const visible=items.map((item,index)=>({item,index})).filter(({item})=>{
      const text=[item[key],item.summary,item.body,item.description,item.category,item.kind,item.author].join(' ').toLocaleLowerCase('hy');
      return (!q||text.includes(q))&&(!cat||(item.category||item.kind||item.author)===cat)&&(!status||item.status===status);
    });
    $('#collection-count').textContent='Ցուցադրված է '+visible.length+' / '+items.length+' գրառում';
    $('#collection-rows').innerHTML=visible.map(({item,index})=>'<tr><td>'+esc(item[key])+'</td><td>'+esc(item.category||item.kind||item.author||'—')+'</td><td>'+esc(item.status||(type==='quotes'?'Մեջբերում':'Ակտիվ'))+'</td><td><button class="secondary" data-edit="'+index+'">Խմբագրել</button> <button class="danger" data-delete="'+index+'">Ջնջել</button></td></tr>').join('');
    $('#collection-empty').hidden=visible.length>0;
    document.querySelectorAll('[data-edit]').forEach(button=>button.onclick=function(){edit(type,items[Number(button.dataset.edit)])});
    document.querySelectorAll('[data-delete]').forEach(button=>button.onclick=async function(){
      const index=Number(button.dataset.delete);
      if(!confirm('Ջնջե՞լ այս նյութը։ Այս գործողությունը հնարավոր չէ հետարկել։'))return;
      const item=items[index];
      const fileUrl=(type==='articles'||type==='books')?item.bookUrl:item.url;
      if(fileUrl&&fileUrl.includes('/files/')){
        const fileKey=fileUrl.split('/files/')[1];
        try{await api('/api/admin/delete-file',{method:'POST',body:JSON.stringify({key:fileKey})})}
        catch(error){alert('Ֆայլը չջնջվեց․ '+error.message);return}
      }
      if(type==='books'){const pos=db.articles.findIndex(x=>x.id===item.id);if(pos>=0)db.articles.splice(pos,1)}else db[type].splice(index,1);
      await save();
      collection(type);
    });
  }
  $('#collection-search').addEventListener('input',draw);
  $('#collection-filter').addEventListener('change',draw);
  if($('#status-filter'))$('#status-filter').addEventListener('change',draw);
  draw();
}
function edit(type,item){
  const isArticle=type==='articles';
  const isBook=type==='books';
  const isArchive=type==='archive';
  const value=item||{};
  let fields='';
  if(isBook){
    fields='<label class="field">Հեղինակ<input id="f-author" value="'+esc(value.author)+'"></label>'+
    '<label class="field">Կատեգորիա<input id="f-category" value="'+esc(value.category||'Պատմություն')+'"></label>'+
    '<label class="field">Հրատարակման տարի<input id="f-year" type="number" value="'+esc(value.year)+'"></label>'+
    '<label class="field">Լեզու<input id="f-language" value="'+esc(value.language||'Հայերեն')+'"></label>'+
    '<label class="field">Կարգավիճակ<select id="f-status"><option value="draft">Սևագիր</option><option value="published">Հրապարակված</option></select></label>'+
    '<label class="field full">Նկարագրություն<textarea id="f-summary">'+esc(value.summary)+'</textarea></label>'+
    '<label class="field full">Շապիկի նկարի հղում<input id="f-image" value="'+esc(value.image)+'"></label>'+
    '<label class="field full">Embed URL (FlipHTML5 / PDF viewer)<input id="f-embed" value="'+esc(value.embedUrl)+'" placeholder="Տեղադրիր iframe-ի src հղումը"></label>'+
    '<label class="field full">Աղբյուրի հղում (միայն ադմինի համար)<input id="f-book" value="'+esc(value.bookUrl)+'"></label>';
  }else if(isArticle){
    fields='<label class="field">Կատեգորիա<input id="f-category" value="'+esc(value.category||'Քաղաքներ')+'"></label>'+
    '<label class="field">Կարգավիճակ<select id="f-status"><option value="draft">Սևագիր</option><option value="published">Հրապարակված</option></select></label>'+
    '<label class="field full">Կարճ նկարագրություն<textarea id="f-summary">'+esc(value.summary)+'</textarea></label>'+
    '<label class="field full">Ամբողջական նյութ<textarea id="f-body">'+esc(value.body)+'</textarea></label>'+
    '<label class="field full">Նկարի հղում<input id="f-image" value="'+esc(value.image)+'"></label>'+
    '<label class="field full">Գրքի կամ PDF-ի հղում<input id="f-book" value="'+esc(value.bookUrl)+'"></label>'+
    '<label class="field full">Embed URL (PDF viewer / Google Drive preview)<input id="f-embed" value="'+esc(value.embedUrl)+'"></label>'+
    '<label class="field full">Կամ վերբեռնել գիրք / PDF / ֆայլ<input id="f-upload" type="file" accept=".pdf,.epub,.doc,.docx,.txt,.jpg,.png,.webp"></label>';
  }else if(isArchive){
    fields='<label class="field">Տեսակ<input id="f-kind" value="'+esc(value.kind||'Փաստաթուղթ')+'"></label>'+
    '<label class="field full">Նկարագրություն<textarea id="f-description">'+esc(value.description)+'</textarea></label>'+
    '<label class="field full">Ֆայլի կամ արտաքին հղում<input id="f-url" value="'+esc(value.url)+'"></label>'+
    '<label class="field full">Embed URL (PDF viewer / քարտեզ / վիդեո)<input id="f-embed" value="'+esc(value.embedUrl)+'"></label>'+
    '<label class="field full">Կամ վերբեռնել ֆայլ<input id="f-upload" type="file" accept=".pdf,.epub,.doc,.docx,.txt,.jpg,.jpeg,.png,.webp,.mp4"></label>';
  }else{
    fields='<label class="field full">Հեղինակ / Աղբյուր<input id="f-author" value="'+esc(value.author)+'"></label>';
  }
  $('#workspace').innerHTML='<div class="toolbar"><h2>'+(item?'Խմբագրել':'Նոր նյութ')+'</h2><button class="action secondary" id="back">← Վերադառնալ</button></div>'+
  '<div class="panel"><div class="grid"><label class="field full">'+(type==='quotes'?'Խոսք':'Վերնագիր')+'<input id="f-title" value="'+esc(value.title||value.text)+'"></label>'+fields+'</div>'+
  '<p class="muted" id="upload-state">Արտաքին հղումները կարող ես տեղադրել անմիջապես։ Ֆայլի վերբեռնումը կաշխատի R2 պահոցը միացնելուց հետո։</p>'+
  '<div class="form-actions"><button class="action" id="save">Պահպանել</button><button class="action secondary" id="cancel">Չեղարկել</button></div></div>';
  $('#back').onclick=function(){collection(type)};
  $('#cancel').onclick=function(){collection(type)};
  if(isArticle||isBook)$('#f-status').value=value.status||(isBook?'published':'draft');
  if((isArticle||isArchive)&&$('#f-upload')){
    $('#f-upload').onchange=async function(event){
      const file=event.target.files[0];
      if(!file)return;
      $('#upload-state').textContent='Վերբեռնվում է…';
      try{
        const form=new FormData();
        form.append('file',file);
        const result=await api('/api/admin/upload',{method:'POST',body:form});
        if(isArticle)$('#f-book').value=result.url;
        else $('#f-url').value=result.url;
        $('#upload-state').textContent='Վերբեռնվեց․ '+result.name;
      }catch(error){$('#upload-state').textContent=error.message}
    };
  }
  $('#save').onclick=async function(){
    const title=$('#f-title').value.trim();
    if(!title){alert('Վերնագիրը պարտադիր է։');return}
    const next=Object.assign({},value,{id:value.id||crypto.randomUUID()});
    if(isBook){
      Object.assign(next,{contentType:'book',title:title,author:$('#f-author').value,category:$('#f-category').value,year:$('#f-year').value,language:$('#f-language').value,status:$('#f-status').value,summary:$('#f-summary').value,image:$('#f-image').value,bookUrl:$('#f-book').value,embedUrl:$('#f-embed').value});
    }else if(isArticle){
      Object.assign(next,{title:title,category:$('#f-category').value,status:$('#f-status').value,summary:$('#f-summary').value,body:$('#f-body').value,image:$('#f-image').value,bookUrl:$('#f-book').value,embedUrl:$('#f-embed').value});
    }else if(isArchive){
      Object.assign(next,{title:title,kind:$('#f-kind').value,description:$('#f-description').value,url:$('#f-url').value,embedUrl:$('#f-embed').value});
    }else{
      Object.assign(next,{text:title,author:$('#f-author').value});
    }
    if(type==='books'){
      const position=db.articles.findIndex(x=>x.id===item?.id);
      if(position>=0)db.articles[position]=next;else db.articles.push(next);
    }else if(item){
      const position=db[type].findIndex(function(x){return x.id===item.id});
      db[type][position]=next;
    }else db[type].push(next);
    await save();
    collection(type);
  };
}
async function save(){
  try{await api('/api/admin/content',{method:'PUT',body:JSON.stringify(db)});alert('Պահպանվեց։')}
  catch(error){alert(error.message)}
}
function design(){
  $('#workspace').innerHTML='<div class="toolbar"><h2>UI Studio</h2></div><div class="panel"><div class="grid">'+
  '<label class="field">Գլխավոր վերնագիր<input id="hero-title" value="'+esc(db.settings.heroTitle||'Պատմությունը մեր հիշողության կենդանի ձայնն է')+'"></label>'+
  '<label class="field">Շեշտադրման գույն<input id="gold" type="color" value="'+esc(db.settings.gold||'#c4a36b')+'"></label>'+
  '<label class="field full">Գլխավոր նկարագրություն<textarea id="hero-copy">'+esc(db.settings.heroCopy||'')+'</textarea></label>'+
  '</div><button class="action" id="save-ui">Պահպանել UI-ն</button><p class="notice">Այս բաժնից կարող ես փոխել գլխավոր էջի հիմնական տեքստերն ու գույնը։</p></div>';
  $('#save-ui').onclick=async function(){
    db.settings.heroTitle=$('#hero-title').value;
    db.settings.gold=$('#gold').value;
    db.settings.heroCopy=$('#hero-copy').value;
    await save();
  };
}
function codeEditor(){
  $('#workspace').innerHTML='<div class="toolbar"><div><h2>Բովանդակության կոդային խմբագրում</h2><p class="muted">Խմբագրիր բոլոր CMS տվյալները JSON ձևաչափով։</p></div></div>'+
  '<div class="panel"><textarea id="json-code" spellcheck="false" style="width:100%;min-height:65vh;font:12px/1.6 monospace;padding:16px;border:1px solid #dce1d8;background:#fbfcf9">'+esc(JSON.stringify(db,null,2))+'</textarea>'+
  '<div class="form-actions"><button class="action" id="code-save">Ստուգել և պահպանել</button><button class="action secondary" id="code-reset">Վերականգնել վերջին պահվածը</button></div>'+
  '<p class="notice">Կոդային ռեժիմը խմբագրում է բովանդակության JSON-ը։ HTML/CSS/JS ծրագրային աղբյուրները պահպանվում են GitHub-ում՝ տարբերակների պատմությամբ։</p></div>';
  $('#code-save').onclick=async function(){
    try{
      const next=JSON.parse($('#json-code').value);
      if(!Array.isArray(next.articles)||!Array.isArray(next.archive)||!Array.isArray(next.quotes))throw new Error('articles, archive և quotes դաշտերը պետք է լինեն զանգվածներ։');
      if(!next.settings||typeof next.settings!=='object')next.settings={};
      db=next;
      await save();
      selectTab('overview');
    }catch(error){alert('JSON սխալ․ '+error.message)}
  };
  $('#code-reset').onclick=function(){codeEditor()};
}
function settings(){
  $('#workspace').innerHTML='<div class="toolbar"><h2>Կարգավորումներ</h2></div>'+
  '<div class="panel"><label class="field">Cloudflare CMS API հասցե<input id="api-url" value="'+esc(API)+'"></label><button class="action" id="set-api">Պահպանել հասցեն</button></div>'+
  '<div class="panel"><h3>Պահուստավորում</h3><p class="muted">Ներբեռնիր բոլոր նյութերի JSON պատճենը։</p><button class="action secondary" id="backup">Ներբեռնել պահուստային պատճենը</button></div>'+
  '<div class="panel"><p class="notice">Գաղտնաբառը պահվում է PBKDF2 հեշով։ Մուտքի սեսիան ժամկետային է։ Գաղտնաբառերը երբեք չեն պահվում GitHub ֆայլերում։</p></div>';
  $('#set-api').onclick=function(){localStorage.setItem('patmutyun_api',$('#api-url').value.replace(/\/$/,''));location.reload()};
  $('#backup').onclick=function(){
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));
    link.href=url;link.download='patmutyun-backup.json';link.click();URL.revokeObjectURL(url);
  };
}
if(token)enter();else init();
