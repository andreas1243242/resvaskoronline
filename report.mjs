import fs from 'node:fs'
import {sources} from './extra.mjs'
const products=JSON.parse(fs.readFileSync('dist/produkter.json'))
const today=new Date().toISOString().slice(0,10)
const report=['## Dagens priskontroll','','| Butik | Antal erbjudanden | Kontrollerade idag | Äldsta prisdatum |','|---|---:|---:|---|']
const stores=Object.groupBy(products,p=>p.store||'Väskkompaniet')
for(const key of new Set(['Jula','Dina Väskor','Väskkompaniet','Resväskor.se',...Object.keys(sources),...Object.keys(stores)])){
 const rows=stores[key]||[],current=rows.filter(p=>p.checked===today).length
 const oldest=rows.map(p=>p.checked).sort()[0]||'–'
 if(!rows.length||current!==rows.length)console.warn('::warning::'+key+' har inte uppdaterats fullständigt. '+current+' av '+rows.length+' aktuella.')
 report.push('| '+key+' | '+rows.length+' | '+current+' | '+oldest+' |')
}
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,report.join('\n')+'\n')
else console.log(report.join('\n'))
