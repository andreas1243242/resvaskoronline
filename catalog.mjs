import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {sources} from './extra.mjs'
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16)
export function prepare({products,slug,shop,date,esc}){
 const groups=new Map(),brands=new Map(),stores=new Map(),urls=new Set()
 const known=[...new Set(['EPIC','Db','Printisso','Rimowa','Thule','Dakine','Eagle Creek','Northix','The North Face','Delsey','Tumi','Roncato','Bric’s','Hedgren','Titan',...products.map(p=>p.brand).filter(Boolean)])].sort((a,b)=>b.length-a.length)
 for(const p of products){
  if(urls.has(p.url)||!p.name||!p.url.startsWith('https://')||!p.img.startsWith('https://')||!(p.price>0))throw Error('Felaktig produkt '+p.url)
  urls.add(p.url)
  p.id=hash(p.url)
  p.checked ||= date
  stores.set(shop(p),new URL(p.url).hostname)
  const title=p.name.replace(/^(mjuk |stor |liten |mellanstor |hård |xl )?(kabinväsk[ao]r?|resväsk[ao]r?|väskset|ryggsäck) /i,'')
  const brand=p.brand||known.find(k=>title.toLowerCase().startsWith(k.toLowerCase()+' '))
  if(brand&&slug(brand)){
   const k=slug(brand)
   if(!brands.has(k))brands.set(k,{name:known.find(x=>slug(x)===k)||brand,rows:[]})
   const b=brands.get(k);p.brand=b.name;b.rows.push(p)
  }
  let key=p.name.replace(/^(Cavalet .+ \d{2})$/i,'$1cm')
  if(/^Cavalet /i.test(key)&&!/[0-9]/.test(key)&&!p.tags.includes('vaskset')){
   const cm=p.info.match(/\b(\d{2})\s*cm/i)?.[1]
   if(cm)key+=' '+cm+'cm'
  }
  if(['NEYE','Case of Sweden','WeCarry','Adriatik'].includes(p.store)&&!/(set|pack|expander|utökbar)/i.test(key)){
   const sizeKey=key.match(/^Cavalet (?:- |Resväska |Kabinväska )?([a-zåäö]+) (\d{2})(?: *cm)?(?: (?:kabinväsk[ao]|resväsk[ao]))?(?:, [^,]+)?$/i)
   if(sizeKey)key='Cavalet '+sizeKey[1]+' '+sizeKey[2]+'cm'
  }
  const k=slug(key)||p.id
  if(!groups.has(k))groups.set(k,{name:key,rows:[]})
  p.model='/modeller/'+k+'/'
  groups.get(k).rows.push(p)
 }
 const hosts=[...new Set(stores.values())]
 const shops=[...stores].sort(([a],[b])=>a.localeCompare(b,'sv')).map(([name,host])=>'<a class="shop" href="https://'+esc(sources[name]||host) + '"><strong>'+esc(name)+'</strong><span>Besök butik ↗</span></a>').join('')
 return {groups,brands,shops,hosts}
}
export function details({groups,brands,card,page,esc,price,shop,slug}){
 const hist=JSON.parse(fs.readFileSync('historik.json'))
 fs.copyFileSync('watch.js','dist/watch.js')
 const js='<script defer src="/watch.js"></script>'
 page('/bevakningar/','Mina prisbevakningar','Dina målpriser sparas på den här enheten. Priserna jämförs när du öppnar sidan. Inga mejl skickas.','<div id="saved" class="cards">Hämtar priser…</div><p><a href="/#katalog">Hitta fler väskor</a></p>'+js)
 const list=[...brands].sort((a,b)=>a[1].name.localeCompare(b[1].name,'sv'))
 page('/varumarken/','Hitta ditt varumärke','Välj ett märke för att se modeller, färger och priser.','<div class="links">'+list.map(([k,b])=>'<a href="/varumarken/'+k+'/">'+esc(b.name)+' ('+b.rows.length+')</a>').join('')+'</div>')
 for(const [k,b] of list){
  const path='/varumarken/'+k+'/',to=n=>path+(n?'sida/'+(n+1)+'/':'')
  const pages=Math.ceil(b.rows.length/36)
  const nav='<div class="links">'+Array.from({length:pages},(_,i)=>'<a href="'+to(i)+'">'+(i+1)+'</a>').join('')+'</div>'
  for(let n=0;n<pages;n++)page(to(n),b.name+(n?' – sida '+(n+1):''),b.rows.length+' produkter och varianter från '+b.name+'. Jämför priser och välj storlek.',nav+'<div class="cards">'+b.rows.slice(n*36,n*36+36).map(card).join('')+'</div>'+nav)
 }
 let cross=0
 for(const {name,rows} of groups.values()){
  rows.sort((a,b)=>a.price-b.price)
  const stores=new Set(rows.map(shop))
  if(stores.size>1)cross++
  const brand=rows[0].brand
  const body=rows.map(p=>{
   const changes=hist[p.url]||[]
   return '<article id="'+p.id+'" style="scroll-margin-top:100px"><img loading="lazy" src="'+esc(p.img)+'" alt="'+esc(p.name)+'"><h2>'+esc(shop(p))+'</h2><p>'+esc(p.name)+' · '+esc(p.info)+'</p><strong>'+esc(price(p))+'</strong><p>Kontrollerat '+esc(p.checked)+'</p><p><a href="'+esc(p.url)+'">Se hos '+esc(shop(p))+' ↗</a></p><details><summary>Prishistorik</summary>'+changes.slice(-30).reverse().map(([d,v])=>'<p>'+esc(d)+' · '+v.toLocaleString('sv-SE')+' kr</p>').join('')+'<small>Första observationen och därefter prisändringar, upp till 30 poster.</small></details><form data-watch="'+p.id+'"><label>Målpris i kr <input style="width:7em" required type="number" step="0.01" min="0.01" value="'+Math.max(1,Math.floor(p.price*.9))+'"></label> <button disabled>Spara</button><p role="status"></p></form></article>'
  }).join('')
  page(rows[0].model,name,rows.length+' alternativ hos '+stores.size+' '+(stores.size===1?'butik':'butiker')+'. Från '+price({price:rows[0].price})+'.', (brand&&brands.has(slug(brand))?'<a href="/varumarken/'+slug(brand)+'/">Mer från '+esc(brand)+'</a> · ':'')+'<a href="/bevakningar/">Mina bevakningar</a><p>Vi grupperar liknande modellnamn. Kontrollera storlek, färg och antal före köp. Målpriser sparas i din webbläsare och jämförs vid besök.</p><div class="cards">'+body+'</div>'+js)
 }
 console.log(groups.size,'modellgrupper',brands.size,'märken',cross,'grupper med flera butiker')
}

