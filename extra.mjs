export const sources={
 'Biltema':'www.biltema.se/fritid/resa/resvaskor/',
 'XXL':'www.xxl.se/sport/ovrig-sport/vaskor-ryggsackar/resvaskor/c/1616008',
 'Travelaway':'travelaway.se/collections/resvaskor',
 'Åhléns':'www.ahlens.se/dam/vaskor-planbocker/resvaskor',
 'Rusta':'www.rusta.com/sv-se/fritid-och-resa/resa/resvaskor',
 'Outnorth':'www.outnorth.com/se/utrustning/bara-forvara/vaskor/resvaskor',
 'EPIC':'www.epictravelgear.com/collections/alla-resvaskor',
 'Cavalet':'www.cavalet.se/collections/resvaskor',
 'Stadium':'www.stadium.se/category/sport/vaskor-ryggsackar/resvaskor',
 'Clas Ohlson':'www.clasohlson.com/se/Fritid/Resa/Resv%C3%A4skor/c/1775',
 'NK':'www.nk.se/herr/vaskor/resvaskor',
 'Wardow':'se.wardow.com/collections/resvaskor'
}
function extract(store){
 const links=[...document.links], rows=[],text=document.body.innerText,clean=t=>t.trim().split(/\n+/).map(x=>x.trim()).filter(Boolean)
 const image=e=>{let i=e?.querySelector('img');return i?.getAttribute('data-src')||(i?.currentSrc?.startsWith('https:')?i.currentSrc:i?.src)||''}
 function add(url,name,img,price,info='',brand=''){
  if(/Knirps|luggage tag|webbing handle|bagagerem|luggage strap|packkub|paraply|necessär|passfodral|bagagevåg|bagageband|luggage cover|bagagetagg|adresslapp|reselås|hänglås|foldable shopper|bagagebricka|sovmask|nackkudde/i.test(name))return
  if(!price||!name||!img||!url||!Number.isFinite(+price)||price<1||price>100000)return
  img=new URL(img,location.href).href
  if(!img.startsWith('https://')||!url.startsWith(location.origin+'/'))return
  if(/cdn.shopify.com|\/cdn\/shop\//.test(img))img=img.replace(/width=\d+/,'width=500')
  if(img.includes('fjellsport.no/assets/'))img=img.split('?')[0]
  rows.push({name:name.trim(),info:info||'Resväska',store,url,img,price:+price,...(brand?{brand}:{})})
 }
 const money=t=>Number(t.replace(/\s/g,'').replace(/,(?=\d{3}\b)/g,'').replace(',','.'))
 if(['Åhléns','Rusta'].includes(store)){
  const list=[...document.querySelectorAll('script[type="application/ld+json"]')].map(e=>JSON.parse(e.textContent)).find(x=>x.mainEntity?.itemListElement).mainEntity.itemListElement
  for(const {item:x,url} of list){
   let o=x.offers.find(y=>y.priceCurrency==='SEK'&&y.availability.endsWith('InStock'));if(!o)continue
   if(store==='Rusta'){
    const a=links.find(a=>a.href===url&&a.innerText.trim())
    if(a)add(url,x.name,image(a.parentElement.parentElement),o.price,clean(a.innerText)[1])
   }else if(x.category==='Resväskor'||/resväska|kabinväska|spinner|trolley|check.in|carry.on|resväskset/i.test(x.name)){
    add(x.url,[x.brand?.name,x.name].filter(Boolean).join(' '),x.image,o.price,x.color,x.brand?.name)
   }
  }
  return {rows,raw:list.length,total:Number(text.match(/(\d+) produkter/i)?.[1])}
 }
 for(let a of links){
  let t=a.innerText.trim(),l=clean(t),p=a.parentElement,m
  if(store==='XXL'&&a.pathname.includes('/p/')&&(m=t.match(/([\d \u00a0]+):-/))&&l.length>=3){
   add(a.href,l[0]+' '+l[1],image(links.find(k=>k.href===a.href&&image(k))),money(m[1]),'',l[0])
  }
  if(store==='Biltema'&&/-2\d{9}$/.test(a.pathname)&&t){
   let e=p
   for(let i=0;i<6&&e;i++,e=e.parentElement){
    if(e.innerText.length>260)break
    if((m=e.innerText.match(/^(\d+)(:-|\d{2})\s*\n/))){
     add(a.href,t,image(links.find(k=>k.href===a.href&&image(k))),money(m[1])+(m[2]===':-'?0:Number(m[2])/100),'','Biltema')
     break
    }
   }
  }
  if(store==='Travelaway'&&a.pathname.includes('/products/')&&t.includes('kr')&&!/slut i lager/i.test(p.innerText)){
   const active=t.split('Reapris').at(-1)
   const price=active.match(/(från )?([\d \u00a0,]+) kr/i)
   if(price&&l[1]){
    let before=rows.length
    add(a.href,l[0],image(p),money(price[2]),l.slice(2).filter(x=>/kg| cm| L\b/.test(x)).join(' · '),l[1])
    if(rows.length>before)rows.at(-1).from=!!price[1]
   }
  }
  if(store==='Stadium'&&a.pathname.includes('/product/')&&(m=t.match(/([\d \u00a0]+):-/))){
   if(/resväs|kabinväs|kabinväsk|spinner|trolley|roller bag|wheeled|wheelie|carry.on|rolling|cabin|check.in|resvask|underseat|suitcase|väskset|travel bag/i.test(l[0]))add(a.href,l[0],image(a),money(m[1]))
  }
  if(store==='Clas Ohlson'&&a.pathname.includes('/p/')&&a.closest('h3')&&/väska|trolley/i.test(t)&&!/^packkuber/i.test(t)){
   let e=a;for(let i=0;i<6&&e;i++,e=e.parentElement)if(image(e)&&(m=e.innerText.match(/pris ([\d\s,]+) kronor/i))){add(a.href,t,image(e),money(m[1]));break}
  }
  if(store==='Outnorth'&&/-(?:P|FS?)\d/i.test(a.pathname)&&image(a)){
   let b=clean(p.innerText);if((m=p.innerText.match(/([\d \u00a0,]+)\s*kr/i))&&b[1]&&!/luggage tag|packing cube|rain cover/i.test(b[1]))add(a.href,b[0]+' '+b[1],image(a),money(m[1]),'',b[0])
  }
  if(store==='NK'&&/-v\d+\/?$/i.test(a.pathname)&&l.length>=2){
   let e=a;for(let i=0;i<6&&e;i++,e=e.parentElement)if(e.innerText.length<400&&image(e)&&(m=e.innerText.match(/([\d \u00a0,]+)\s*kr/i))){add(a.href,l.join(' '),image(e),money(m[1]),'',l[0]);break}
  }
  if(['EPIC','Cavalet','Wardow'].includes(store)&&a.pathname.includes('/products/')&&(store==='Wardow'||image(a))){
   let e=a
   if(store==='Wardow'&&(!t.includes('kr')||!a.closest('main')))continue
   for(let i=0;i<8&&e;i++,e=e.parentElement){
    if(e.innerText.length>450)break
    if(!(m=e.innerText.match(/(\d[\d ,.\u00a0]*)\s*kr/i)))continue
    if(store!=='Wardow'&&e.querySelector('a[href*="/products/"]')?.href!==a.href)break
    let lines=clean(e.innerText).filter(x=>!/^nytt$|^exklusivt$|^nyhet$|%|kr$|lägg i|ordinarie pris|slutsåld|rabatt|försäljningspris/i.test(x))
    if(/slutsåld/i.test(e.innerText)||!lines.length)break
    const brand=store==='Wardow'?lines.shift():store
    if(lines.length)add(a.href,brand+' '+lines[0],store==='Wardow'?image(links.find(k=>k.href===a.href&&image(k))):image(a),money(m[1]),'',brand)
    break
   }
  }
 }
 return {rows,raw:rows.length,total:Number(text.match(/(?:av )?(\d[\d\u00a0 ]*) (?:produkter|träffar)/i)?.[1]?.replace(/\s/g,'')),more:links.some(a=>a.href.includes('page='))}
}
export async function collect(browser,store){
 const base='https://'+sources[store], page=await browser.newPage({locale:'sv-SE'}), batch=new Map()
 try{
  const sub=store==='Biltema'?['kabinvaskor/','mellanstora-resvaskor/','stora-resvaskor/','resvaskor-for-barn/','resebags/']:null
  let pages=sub?.length||1,total,seen=0
  for(let n=1;n<=pages;n++){
   const r=await page.goto(base+(sub?sub[n-1]:n>1?'?page='+n:''),{waitUntil:'domcontentloaded',timeout:75000})
   if(!r?.ok())throw Error('HTTP '+r?.status())
   await page.waitForTimeout(store==='Wardow'?1300:1700)
   if(['Stadium','NK'].includes(store)){
    for(let i=0;i<45;i++){
     let btn=page.getByRole('button',{name:/^(ladda fler|visa fler)$/i}).first()
     if(!await btn.isVisible())break
     await btn.evaluate(b=>b.click());await page.waitForTimeout(1300)
    }
   }
   if(store==='NK'){
    for(let i=0;i<80;i++){
     if(await page.evaluate(i=>{window.scrollTo(0,i*540);return i*540>document.body.scrollHeight},i))break
     await page.waitForTimeout(140)
    }
    await page.waitForTimeout(900)
   }
   if(store==='Wardow')await page.waitForFunction(()=>[...document.querySelectorAll('main a[href*="/products/"]')].filter(a=>a.innerText.includes('kr')).length>=30,null,{timeout:5500}).catch(()=>{})
   let data=await page.evaluate(extract,store)
   if(store==='Wardow'&&data.raw<40){
    await page.evaluate(async()=>{
     const links=[...document.querySelectorAll('main a[href*="/products/"]')].filter(a=>a.innerText.includes('kr'))
     for(let i=0;i<links.length;i+=3){links[i].scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,140))}
    })
    await page.waitForTimeout(500)
    data=await page.evaluate(extract,store)
   }
   if(store==='Wardow'&&data.raw<20){
    for(let i=0;i<18;i++){
     if(await page.evaluate(i=>{window.scrollTo(0,i*580);return i*580>document.body.scrollHeight},i))break
     await page.waitForTimeout(100)
    }
    await page.waitForTimeout(850)
    data=await page.evaluate(extract,store)
   }
   if(sub&&data.total!==data.raw)throw Error('Antal i '+sub[n-1]+' '+data.raw+'/'+data.total)
   total??=data.total
   if(n===1&&total&&['Åhléns','EPIC','Outnorth','Wardow'].includes(store))pages=Math.ceil(total/({'Åhléns':48,EPIC:20,Outnorth:24,Wardow:36}[store]))
   if(store==='Wardow'&&!(total>0))throw Error('Antal produkter saknas')
   if(store==='Travelaway'&&n===1)pages=await page.evaluate(()=>Math.max(1,...[...document.links].filter(a=>a.pathname===location.pathname).map(a=>Number(new URL(a).searchParams.get('page'))||1)))
   if(pages>110)throw Error('Kontrollera sidantal')
   if(store==='Wardow'&&!data.raw&&batch.size>=total*.85){console.warn('::warning::Wardow slut på sidindelning',n,batch.size,total);break}
   const before=batch.size
   for(let x of data.rows){
    if(!eligible(x))continue
    let s=x.name,tag=/underseat/i.test(s)?'underseater':/väskset|[23]-set/i.test(s)?'vaskset':/kabin|cabin|carry.on|\b5[0-5]\s*cm/i.test(s)?'kabinvaskor':/mellanstor|medium|\b6\d\s*cm/i.test(s)?'mellanstora-resvaskor':/\bstor\b|large|\b[78]\d\s*cm/i.test(s)?'stora-resvaskor':'resvaskor'
    if(sub&&n<=3)tag=sub[n-1].slice(0,-1)
    batch.set(x.url,{...x,tags:[tag],checked:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'})})
   }
   seen+=data.raw
   if(n===1||n===pages||n%10===0)console.log(store,n,pages,total,seen,batch.size)
   if(n>1&&data.rows.length&&batch.size===before&&store!=='Wardow')throw Error('Upprepad sida '+n)
   if(store==='Wardow'&&n===pages&&batch.size<total*.85)throw Error('Ofullständig Wardow '+batch.size)
   if(!data.raw&&store!=='Åhléns')throw Error('Tom sida '+n)
  }
  if(['Åhléns','Rusta','Travelaway'].includes(store)&&(!total||seen!==total))throw Error('Fel antal '+seen+'/'+total)
  if(!batch.size)throw Error('Inga produkter')
  if(store==='Biltema')return uniqueBiltema([...batch.values()])
  return [...batch.values()]
 }finally{await page.close()}
}


export function eligible(x){
 if(x.store==='Åhléns')return /resväs|kabinväs|spinner|trolley|check.in|carry.on|suitcase|wheel|hjul|resväskset|phantom sl|kabinbagage|cabin|underseat|väskset/i.test(x.name)&&!/skydd för|överdrag|rem till|tag för/i.test(x.name)
 return !/dramaten|shoppingvagn|webbing handle|luggage tag|bagagerem/i.test(x.name)
}


export function uniqueBiltema(rows){
 const seen=new Set()
 return rows.filter(x=>{
  const id=x.url.split('-').at(-1)
  if(seen.has(id))return false
  seen.add(id)
  return true
 })
}

