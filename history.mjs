import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24e6})
const history=fs.existsSync('historik.json')?JSON.parse(fs.readFileSync('historik.json')):{}
function record(rows,date){
 for(const p of rows){
  const d=p.checked||date
  if(!/^\d{4}-\d\d-\d\d$/.test(d)||!(p.price>0)||!p.url.startsWith('https://'))continue
  const a=history[p.url]??=[]
  if(a.at(-1)?.[0]>d)continue
  if(a.at(-1)?.[0]===d)a.pop()
  if(a.at(-1)?.[1]!==p.price)a.push([d,p.price])
 }
}
if(process.argv.includes('--seed'))for(const rev of git('log','--format=%H','-25','--','produkter.json').trim().split(/\s+/).reverse()){
 const date=git('show',rev+':kontrolldatum.txt').trim()
 record(JSON.parse(git('show',rev+':produkter.json')),date)
}
record(JSON.parse(fs.readFileSync('produkter.json')),fs.readFileSync('kontrolldatum.txt','utf8').trim())
fs.writeFileSync('historik.json',JSON.stringify(history))
