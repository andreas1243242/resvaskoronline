import {sources as extras,collect} from './extra.mjs';
import {mergeJula} from './jula.mjs';
import fs from 'node:fs';
import {chromium} from 'playwright';
const browser=await chromium.launch();const page=await browser.newPage();const products=new Map();
const sources=["https://xn--vskkompaniet-gcb.se/kategorier/kabinvaskor","https://xn--vskkompaniet-gcb.se/kategorier/mellanstora-resvaskor","https://xn--vskkompaniet-gcb.se/kategorier/stora-resvaskor","https://xn--vskkompaniet-gcb.se/kategorier/vaskset","https://xn--vskkompaniet-gcb.se/kategorier/harda-resvaskor","https://xn--vskkompaniet-gcb.se/kategorier/mjuka-resvaskor","https://xn--vskkompaniet-gcb.se/kategorier/underseater","https://xn--vskkompaniet-gcb.se/kategorier/latta-kabinvaskor","https://xn--vskkompaniet-gcb.se/kategorier/necessarer-for-herr","https://xn--vskkompaniet-gcb.se/kategorier/packkuber-organisering","https://xn--resvskor-3za.se/kabinvaska/","https://xn--resvskor-3za.se/mellanstor-resvaska/","https://xn--resvskor-3za.se/stor-resvaska/","https://xn--resvskor-3za.se/xl-resvaska/","https://xn--resvskor-3za.se/vaskset/","https://xn--resvskor-3za.se/underseater/","https://xn--resvskor-3za.se/barnvaskor/","https://xn--resvskor-3za.se/ryggsack/","https://xn--resvskor-3za.se/resetillbehor/"];
async function readCategory(url) {
  const first = url.includes('kompaniet');
  const tag = new URL(url).pathname.split('/').filter(Boolean).pop();
  const isDina = new URL(url).hostname === 'dinavaskor.se';
  const selector = isDina ? '.product' : first ? 'a[href*="/produkter/"] img' : '.product-item__body h3';
  for (let attempt = 1; attempt <= 3; attempt++) {
    const page = await browser.newPage();
    try {
      console.log('Hämtar', url, 'försök', attempt);
      const response = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 45000});
      if (!response?.ok()) throw Error('HTTP ' + response?.status());
      await page.waitForSelector(selector + ':visible', {timeout: 15000 * attempt});
      const rows = isDina ? await page.evaluate(()=>Array.from(document.querySelectorAll('.product.instock')).flatMap(card=>{const a=card.querySelector('.woocommerce-loop-product__link'),im=card.querySelector('img'),pr=card.querySelector('ins .amount')||card.querySelector('.amount');if(!a||!im||!pr)return [];const name=a.innerText.trim(),price=Number(pr.textContent.replace(/[^\d.]/g,''));if(!name||!price)return [];const tag=/kabin/i.test(name)?'kabinvaskor':/mellanstor|medium/i.test(name)?'mellanstora-resvaskor':/\bstor\b/i.test(name)?'stora-resvaskor':/underseater/i.test(name)?'underseater':'resvaskor';return [{name,price,img:im.getAttribute('data-src')||im.currentSrc||im.src,url:a.href,info:name.match(/\d+\s*cm/i)?.[0]||'Reseväska',store:'Dina Väskor',tags:[tag]}]})) : await page.evaluate(({first,tag})=>{if(first)return [...document.querySelectorAll('a[href*="/produkter/"]')].map(a=>{const im=a.querySelector('img');if(!im||!im.alt)return;const t=a.parentElement.innerText,lines=t.split(/\n+/),idx=lines.indexOf(im.alt),m=t.match(/(?:fr\.\s*)?([\d][\d ]*)\s*kr/i);if(idx<1||!m||/slut i lager/i.test(t))return;return {name:im.alt,info:lines[idx+1],brand:lines[idx-1],img:im.currentSrc||im.src,url:a.href,price:Number(m[1].replace(/\s/g,'')),from:m[0].startsWith('fr.'),tags:[tag]}}).filter(Boolean);return [...document.querySelectorAll('.product-item__body h3')].map(h=>{const li=h.closest('li'),a=li?.querySelector('a[href]'),im=li?.querySelector('img.js-product-item-img');if(!a||!im)return;const name=h.innerText.trim(),s=li.innerText.split(name).pop(),ms=[...s.matchAll(/(?:\d{1,3}[ \u00a0])?\d{1,3}\s*kr/g)];if(!ms.length)return;return {name,info:s.slice(0,ms[0].index).trim().replace(/\n+/g,' · ').replace(/kg(?=\d)/g,' kg · ').replace(/L(?=\d)/g,' L · '),url:a.href,img:new URL(im.getAttribute('data-src')||im.src,location.href).href,price:Number(ms.at(-1)[0].replace(/\D/g,'')),store:'Resväskor.se',tags:[tag]}}).filter(Boolean)},{first,tag});
      if (isDina) {
        const {count, stock, summary, next} = await page.evaluate(() => ({
          count: document.querySelectorAll('.product').length,
          stock: document.querySelectorAll('.product.instock').length,
          summary: document.querySelector('.woocommerce-result-count')?.innerText,
          next: document.querySelector('a.next.page-number, a.next.page-numbers')?.href
        }));
        const range = summary?.match(/(\d+)\s*[–-]\s*(\d+)\s+av\s+(\d+)/);
        if (!range || count !== +range[2] - +range[1] + 1 || stock !== rows.length ||
            rows.some(p => !p.img.startsWith('https://') || !(p.price > 0))) {
          throw Error('Inga giltiga produkter eller ofullständig sida hos Dina Väskor');
        }
        return {rows, start:+range[1], end:+range[2], total:+range[3], next};
      }
      if (!rows.some(row => row.price > 0 && row.img?.startsWith('https://'))) {
        throw Error('Inga giltiga produkter');
      }
      if(first)rows.next=await page.evaluate(()=>[...document.links].find(a=>a.textContent.trim()==='Next')?.href);
      return rows;
    } catch (error) {
      if (error.name !== 'TimeoutError' && !/^(HTTP |Inga giltiga|page\.goto:|page\.evaluate: Execution context)/.test(error.message)) throw error;
      console.warn(url, page.url(), await page.title().catch(() => ''), error.message);
      if (attempt === 3) throw new Error('Kunde inte läsa ' + url, {cause: error});
    } finally {
      await page.close();
    }
    await new Promise(resolve => setTimeout(resolve, 5000 * attempt));
  }
}

async function readDina(base) {
  const all = [];
  let url = base, end = 0, total;
  while (url) {
    const part = await readCategory(url);
    total ??= part.total;

    console.log(url, part.start, part.end, part.total, part.rows.length);
    if (part.start !== end + 1 || part.end < part.start || part.total !== total || part.end > total ||
        (part.end < total && !part.next) || (part.next && !part.next.startsWith(base+'page/'))) {
      throw Error('Ofullständig sidindelning hos Dina Väskor', {cause: new Error(url)});
    }
    end = part.end;
    all.push(...part.rows);
    url = part.next;
  }
  const rows = all;
  if (!rows.length || new Set(rows.map(p=>p.url)).size !== rows.length) throw Error('Kontrollera Dina Väskor', {cause:new Error(base)});
  return rows;
}

const old = JSON.parse(fs.readFileSync('produkter.json'));
const previousDate = fs.readFileSync('kontrolldatum.txt', 'utf8').trim();

async function importStore(urls, store) {
  const batch = new Map();
  try {
    for (const base of urls) {
      let url=base,n=1;
      while(url){
      const rows = store === 'Dina Väskor' ? await readDina(url) : await readCategory(url);
      for (const row of rows) {
        if (!row.price || !row.img.startsWith('https://')) continue;
        if (store === 'Dina Väskor') row.checked = new Date().toISOString().slice(0, 10);
        const previous = batch.get(row.url);
        if (previous) row.tags = [...new Set([...previous.tags, ...row.tags])];
        batch.set(row.url, row);
      }
      url=rows.next;
      if(url&&(!url.startsWith(base+'?')||Number(new URL(url).searchParams.get('page'))!==++n||n>60))throw Error('Fel sidföljd',{cause:base});
      await new Promise(resolve => setTimeout(resolve, 900));
      }
    }
    if (batch.size < old.filter(p => p.store === store).length * 0.75) {
      throw new Error('Ovanligt få produkter hos ' + (store||'Väskkompaniet')+'', {cause: new Error(String(batch.size))});
    }
  } catch (error) {
    if (!error.cause) throw error;
    const saved = old.filter(row => row.store === store);
    if (!saved.length || saved.some(row => {
      const age = Date.now() - Date.parse(row.checked || previousDate);
      return !(age >= 0 && age < 7 * 86400000);
    })) throw error;
    console.warn('::warning::' + error.message + '. Behåller ' + saved.length + ' tidigare daterade produkter.');
    for (const row of saved) products.set(row.url, {...row, checked: row.checked || previousDate});
    return;
  }
  console.log(store || 'Väskkompaniet', batch.size, 'uppdaterade produkter');
  for (const row of batch.values()) products.set(row.url, row);
}

try {
  await importStore(sources.filter(url => url.includes('kompaniet')), undefined);
  await importStore(sources.filter(url => !url.includes('kompaniet')), 'Resväskor.se');
  await importStore(['https://dinavaskor.se/sortiment/vaskor/resvaskor/'], 'Dina Väskor');
for(const [store,url] of [["Jula","https://www.jula.se/catalog/fritid/vaskor-och-resetillbehor/resvaskor-och-tillbehor/resvaskor/"] ]){
try {await page.goto(url,{waitUntil:'domcontentloaded',timeout:18000});const selector=store==='Jula'?'article a[href*="/resvaskor/"]':store==='NK'?'a[href*="-v00"]':'a[href*="/produkter/"]';await page.waitForSelector(selector,{state:'attached',timeout:12000});
if(store==='NK') await page.waitForLoadState('load',{timeout:18000});
let results=await page.evaluate(store=>{const out=new Map;for(const a of document.querySelectorAll('a[href]')){const product=store==='Jula'?/\/resvaskor\/[^/]+-\d+\/$/.test(a.pathname):store==='NK'?/-v\d+\/?$/i.test(a.pathname):a.pathname.startsWith('/produkter/');if(!product||!a.innerText.trim())continue;let e=a;for(let i=0;i<5&&e;i++,e=e.parentElement){const im=e.querySelector('img');const t=e.innerText;const pr=t.match(/(?:^|\n)(\d{1,3}(?:[\u00a0 ]\d{3})*|\d+)(?:[,.](\d{2}))?\s*kr\b/i);if(!im||!pr||t.length>650)continue;const parts=a.innerText.trim().split(/\n+/);
const titleIndex = parts.findIndex(line => /(?:resväska|kabinväska|väskset)/i.test(line));
if (store === 'Jula' && (titleIndex < 0 || !parts[titleIndex + 1])) continue;
const name = store === 'Jula' ? parts[titleIndex + 1] + ' ' + parts[titleIndex] : parts.join(' ');
const img=im.currentSrc||im.src;if(!img.startsWith('http')||!name||name.length>200)continue;const tag=/kabin|cabin/i.test(name)?'kabinvaskor':/mellanstor|medium/i.test(name)?'mellanstora-resvaskor':/\bstor\b|\blarge\b/i.test(name)?'stora-resvaskor':/underseat/i.test(name)?'underseater':'resvaskor';out.set(a.href,{name,info:im.alt||'Resväska',store,img,url:a.href,price:Number(pr[1].replace(/\s/g,''))+Number(pr[2]||0)/100,tags:[tag]});break}}return [...out.values()]},store);
if (store === 'Jula') {
  const count = (await page.locator('body').innerText()).match(/Du har sett (\d+) av (\d+) produkter/i);
  if (!count || Number(count[2]) !== results.length) throw Error('Ofullständig kategori hos Jula');
}
if(!results.length)throw Error('Tom produktlista: '+store);for(const p of results)products.set(p.url,{...p,checked:new Date().toISOString().slice(0,10)});console.log(store,results.length);
}catch(err){const latest=new Map();for(const file of ['produkter.json','butiksunderlag.json'])for(const p of JSON.parse(fs.readFileSync(file)))if(p.store===store&&p.checked&&(!latest.has(p.url)||latest.get(p.url).checked<=p.checked))latest.set(p.url,p);for(const p of latest.values())if(Date.now()-Date.parse(p.checked)<7*86400000)products.set(p.url,p);console.warn('::warning::'+store,'Tidigare daterade priser används i högst sju dagar',err.message)}
}

const queue=Object.keys(extras)
await Promise.all(Array.from({length:3},async()=>{
 while(queue.length){
  const store=queue.shift(),saved=old.filter(x=>x.store===store)
  try{
   const fresh=await collect(browser,store)
   if(fresh.partial){
    const checked=new Set(fresh.map(p=>p.url))
    for(const row of saved)if(!checked.has(row.url)&&Date.now()-Date.parse(row.checked)<7*86400000)fresh.push(row)
   }
   if(fresh.length<saved.length*.75)throw Error('Ovanligt få träffar '+fresh.length)
   for(const p of fresh)products.set(p.url,p)
  }catch(e){
   console.warn('::warning::'+store+' '+e.message.split('\n')[0]+'. Behåller tidigare prisdatum i högst sju dagar.')
   for(const p of saved)if(Date.now()-Date.parse(p.checked||previousDate)<7*86400000)products.set(p.url,{...p,checked:p.checked||previousDate})
  }
 }
}))
}finally{await browser.close()}
const catalog=mergeJula([...products.values()],JSON.parse(fs.readFileSync('butiksunderlag.json')));if(catalog.length<old.length*.75)throw Error('Ovanligt stor minskning. Föregående katalog behålls.');fs.writeFileSync('produkter.json','[\n'+catalog.map(x=>JSON.stringify(x)).join(',\n')+'\n]');fs.writeFileSync('kontrolldatum.txt',new Date().toISOString().slice(0,10));
