const $=s=>document.querySelector(s),stage=$('#stage');let sb,user,room,rows=new Map(),selected,channel,drag,resize;
function msg(t){$('#status').textContent=t}
async function connect(){const u=$('#url').value.trim(),k=$('#key').value.trim();if(!u||!k)throw Error('Введи Project URL и anon/publishable key');sb=supabase.createClient(u,k);localStorage.setItem('so_url',u);localStorage.setItem('so_key',k);const {data}=await sb.auth.getSession();user=data.session?.user||null;msg(user?'Вошёл: '+user.email:'Supabase подключён');}
$('#connect').onclick=async()=>{try{await connect();alert('Supabase подключён. Теперь войди или зарегистрируйся.')}catch(e){alert(e.message)}};

$('#login').onclick = async () => {
  try {
    if (!sb) {
      await connect();
    }

    const email = $('#email').value.trim();
    const password = $('#password').value;

    if (!email || !password) {
      alert('Введи email и пароль');
      return;
    }

    const { data, error } = await sb.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    user = data.user;
    msg('Успешный вход: ' + user.email);

    alert('Ты успешно вошёл в SasaOverlay!');
  } catch (error) {
    console.error('SasaOverlay login:', error);
    alert('Ошибка входа: ' + error.message);
  }
};

$('#logout').onclick=async()=>{if(sb)await sb.auth.signOut();user=null;room=null;msg('Вы вышли');clearScene()};
function requireReady(){if(!sb||!user)throw Error('Сначала подключи Supabase и войди.')}
$('#create').onclick=async()=>{try{requireReady();const name=$('#roomName').value.trim()||'sasa',code='sasa-'+crypto.randomUUID().slice(0,8);const {data,error}=await sb.from('rooms').insert({name,code,owner_id:user.id}).select().single();if(error)throw error;room=data;$('#roomId').value=data.id;startRoom();}catch(e){alert(e.message)}};
$('#open').onclick=async()=>{try{requireReady();const {data,error}=await sb.from('rooms').select('*').eq('id',$('#roomId').value.trim()).single();if(error)throw error;room=data;startRoom()}catch(e){alert(e.message)}};
function clearScene(){rows.clear();stage.querySelectorAll('.item').forEach(x=>x.remove());count()}
function count(){$('#empty').style.display=rows.size?'none':'grid';$('#count').textContent=rows.size+' объектов'}
function draw(d){const p=d.payload||{};let el=stage.querySelector('[data-id="'+d.id+'"]');if(!el){el=document.createElement('div');el.dataset.id=d.id;stage.append(el)}el.className='item'+(p.type==='text'?' text':'');el.style.left=(p.x??760)/1920*100+'%';el.style.top=(p.y??360)/1080*100+'%';el.style.width=(p.w??360)/1920*100+'%';el.style.height=(p.h??240)/1080*100+'%';el.style.transform='rotate('+(p.r||0)+'deg)';el.style.opacity=(p.o??100)/100;el.replaceChildren();if(p.type==='text')el.textContent=p.text||'';else if(p.url&&p.type!=='audio'){let m=document.createElement(p.type==='video'?'video':'img');m.src=p.url;if(p.type==='video'){m.autoplay=true;m.loop=true;m.muted=true;m.playsInline=true}el.append(m)}else if(p.type==='audio')el.textContent='♪ '+(p.name||'Звук');let h=document.createElement('i');h.className='handle';el.append(h);
el.onpointerdown=e=>{if(e.target===h)resize={el,x:e.clientX,y:e.clientY,w:el.offsetWidth,h:el.offsetHeight};else{choose(el);drag={el,x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop}}el.setPointerCapture(e.pointerId);e.stopPropagation()};
el.onpointermove=e=>{if(drag?.el===el){el.style.left=(drag.l+e.clientX-drag.x)/stage.clientWidth*100+'%';el.style.top=(drag.t+e.clientY-drag.y)/stage.clientHeight*100+'%'}if(resize?.el===el){el.style.width=Math.max(20,resize.w+e.clientX-resize.x)+'px';el.style.height=Math.max(20,resize.h+e.clientY-resize.y)+'px'}};
el.onpointerup=async()=>{let q={...p};if(drag?.el===el){q.x=el.offsetLeft/stage.clientWidth*1920;q.y=el.offsetTop/stage.clientHeight*1080;drag=null}if(resize?.el===el){q.w=el.offsetWidth/stage.clientWidth*1920;q.h=el.offsetHeight/stage.clientHeight*1080;resize=null}await update(d.id,q)};
el.onclick=e=>{e.stopPropagation();choose(el)};count()}
function choose(el){stage.querySelectorAll('.item').forEach(x=>x.classList.remove('sel'));selected=el;if(!el)return;el.classList.add('sel');const p=rows.get(el.dataset.id).payload;$('#w').value=p.w||360;$('#h').value=p.h||240;$('#r').value=p.r||0;$('#o').value=p.o??100;$('#duration').value=p.duration||'';$('#hint').textContent=p.type}
async function update(id,payload){const {data,error}=await sb.from('overlay_items').update({payload}).eq('id',id).select().single();if(error){alert(error.message);return}rows.set(id,data);draw(data)}
function startRoom(){if(channel)sb.removeChannel(channel);clearScene();$('#roomInfo').textContent='Комната '+room.name+' · '+room.id;sb.from('overlay_items').select('*').eq('room_id',room.id).then(({data,error})=>{if(error){alert(error.message);return}data.forEach(d=>{rows.set(d.id,d);draw(d)})});channel=sb.channel('admin-'+room.id).on('postgres_changes',{event:'*',schema:'public',table:'overlay_items',filter:'room_id=eq.'+room.id},({eventType,new:n,old:o})=>{if(eventType==='DELETE'){rows.delete(o.id);stage.querySelector('[data-id="'+o.id+'"]')?.remove();count()}else{rows.set(n.id,n);draw(n)}}).subscribe();msg('LIVE · '+room.name)}
async function add(type,file,text){try{requireReady();if(!room)throw Error('Сначала создай или открой комнату');let p={type,x:760,y:360,w:type==='text'?420:360,h:type==='text'?90:240,r:0,o:100,duration:0};if(type==='text')p.text=text;else{const ext=file.name.split('.').pop().replace(/[^a-z0-9]/gi,'');const path=room.id+'/'+crypto.randomUUID()+'.'+ext;const {error}=await sb.storage.from('overlay-media').upload(path,file,{contentType:file.type});if(error)throw error;p.url=sb.storage.from('overlay-media').getPublicUrl(path).data.publicUrl;p.name=file.name}const {data,error}=await sb.from('overlay_items').insert({room_id:room.id,type,payload:p,created_by:user.id}).select().single();if(error)throw error;rows.set(data.id,data);draw(data)}catch(e){alert(e.message)}}
$('#image').onchange=e=>{const f=e.target.files[0];if(f)add(f.type==='image/gif'?'gif':'image',f);e.target.value=''};$('#video').onchange=e=>{const f=e.target.files[0];if(f)add('video',f);e.target.value=''};$('#audio').onchange=e=>{const f=e.target.files[0];if(f)add('audio',f);e.target.value=''};function textAdd(){const t=prompt('Текст:','Привет, чат!');if(t)add('text',null,t)}$('#text').onclick=textAdd;stage.onclick=()=>choose(null);
$('#delete').onclick=async()=>{if(selected){const {error}=await sb.from('overlay_items').delete().eq('id',selected.dataset.id);if(error)alert(error.message);selected=null}};
$('#clear').onclick=async()=>{if(room&&confirm('Очистить комнату?')){const {error}=await sb.from('overlay_items').delete().eq('room_id',room.id);if(error)alert(error.message)}};
[['w','w'],['h','h'],['r','r'],['o','o'],['duration','duration']].forEach(([id,k])=>$('#'+id).onchange=()=>{if(selected){const d=rows.get(selected.dataset.id);update(d.id,{...d.payload,[k]:Number($('#'+id).value)})}});
$('#copy').onclick=()=>{if(!room)return alert('Сначала открой комнату');const link=location.href.replace(/index\.html$/,'').replace(/\/$/,'/')+'overlay.html?room='+room.id+'&url='+encodeURIComponent($('#url').value.trim())+'&key='+encodeURIComponent($('#key').value.trim());navigator.clipboard.writeText(link).then(()=>alert('OBS URL скопирован. Вставь его в OBS Browser Source.'))};
$('#url').value=localStorage.getItem('so_url')||'';$('#key').value=localStorage.getItem('so_key')||'';
