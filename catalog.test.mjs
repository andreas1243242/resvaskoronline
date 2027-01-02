import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {eligible,uniqueBiltema} from './extra.mjs'
const rows=JSON.parse(fs.readFileSync('dist/produkter.json'))
const history=JSON.parse(fs.readFileSync('historik.json'))
test('unika erbjudanden och giltiga länkar, prisdatum och produktbilder',()=>{
 assert.equal(rows.length,new Set(rows.map(p=>p.id)).size)
 for(const p of rows){
  assert.ok(!['Nytt','Exklusivt','Nyhet'].includes(p.brand))
  assert.ok(p.price>0&&Number.isFinite(p.price)&&p.name&&p.tags.length)
  for(const u of [p.img,p.url])assert.equal(new URL(u).protocol,'https:')
  assert.ok(Number.isFinite(Date.parse(p.checked)))
  assert.ok(fs.existsSync('dist'+p.model+'index.html'),p.model)
  assert.ok(history[p.url]?.length,p.url)
 }
})
test('en produkt i två Biltema-kategorier räknas en gång',()=>{
 const rows=['a','b'].map(c=>({url:'https://www.biltema.se/'+c+'/barn-2000066758'}))
 assert.equal(uniqueBiltema(rows).length,1)
})
test('filtrera bort tillbehör och främmande kategorier',()=>{
 for(const name of ['Knirps Medium manual Black','Day Luggage Tag','Dataryggsäck'])assert.ok(!eligible({name,store:'Åhléns'}))
 assert.ok(eligible({name:'Samsonite Spinner 75 cm',store:'Åhléns'}))
})
test('sajtkartan saknar dubbletter och alla mål finns',()=>{
 const locs=Array.from(fs.readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g),m=>new URL(m[1]).pathname)
 assert.equal(locs.length,new Set(locs).size)
 for(const path of locs)assert.ok(fs.existsSync('dist'+path+'index.html'),path)
})
