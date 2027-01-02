const key='rv-priser-v1'
const root=document.querySelector('#saved')
let saved={}
try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
for(const f of document.querySelectorAll('form[data-watch]')){
 const id=f.dataset.watch,input=f.querySelector('input'),status=f.querySelector('p')
 if(saved[id]){input.value=saved[id];status.textContent='Bevakas i den här webbläsaren'}
 f.querySelector('button').disabled=false
 f.onsubmit=e=>{
  e.preventDefault()
  try{saved[id]=input.valueAsNumber;localStorage.setItem(key,JSON.stringify(saved));status.textContent='Sparat i Mina bevakningar'}catch{status.textContent='Tillåt lokal lagring för att spara.'}
 }
}
if(root)fetch('/produkter.json').then(r=>r.json()).then(rows=>{
 const data=new Map(rows.map(p=>[p.id,p]))
 function draw(){
  root.replaceChildren()
  if(!Object.keys(saved).length)root.textContent='Du har inga bevakningar ännu. Välj Pris och bevakning vid en väska.'
  for(const [id,target] of Object.entries(saved)){
   const p=data.get(id),item=document.createElement('article')
   function add(tag,text){const el=document.createElement(tag);el.textContent=text;item.append(el);return el}
   if(p){
    add('a',p.name).href=p.model+'#'+id
    add('p',(p.store||'Väskkompaniet')+' · '+p.checked)
    add('strong',(p.price<=target?'Målpris uppnått! ':'')+(p.from?'Från ':'')+p.price+' kr')
   }else add('p','Produkten finns inte kvar i katalogen.')
   add('p','Målpris '+target+' kr')
   add('button','Ta bort bevakning').onclick=()=>{delete saved[id];localStorage.setItem(key,JSON.stringify(saved));draw()}
   root.append(item)
  }
 }
 draw()
}).catch(()=>root.textContent='Kunde inte läsa priser. Försök igen senare.')

