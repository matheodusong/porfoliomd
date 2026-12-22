import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {handle,database} from '../netlify/functions/tcg5.mjs'
import {randomUUID} from 'node:crypto'
const memory=new Map()
const store={
 async get(k){return structuredClone(memory.get(k)?.data)},
 async getWithMetadata(k){return structuredClone(memory.get(k))},
 async setJSON(k,data,opts){
  if(opts.onlyIfNew?memory.has(k):memory.get(k)?.etag!==opts.onlyIfMatch)return {modified:false}
  memory.set(k,{data:structuredClone(data),etag:randomUUID()})
  return {modified:true}
 }
}
const origin='https://example.invalid'
const env={TCG5_ADMIN_SECRET:randomUUID(),TCG5_ORIGIN:origin,STRIPE_WEBHOOK_SECRET:'mock',RESEND_API_KEY:'mock'}
const sessions=[]
const stripe={checkout:{sessions:{
 async create(data){
  const s={...data,id:'cs_test_'+sessions.length,url:'https://checkout.stripe.com/'+sessions.length,amount_total:data.line_items[0].price_data.unit_amount,currency:'chf',livemode:false,payment_status:'paid',customer_details:{name:'Client',email:'test@example.org'}}
  sessions.push(s);return s
 },async expire(id){sessions.find(x=>x.id===id).expired=true},async retrieve(id){return sessions.find(x=>x.id===id)}
}},webhooks:{constructEvent(text,sig){if(sig!=='valid')throw Error();return JSON.parse(text)}}}
const sent=[]
globalThis.fetch=async(url,opts)=>{
 assert.equal(url,'https://api.resend.com/emails')
 sent.push(JSON.parse(opts.body))
 return Response.json({id:'example'})
}
async function call(route,data,admin=false){
 const request=new Request(origin+'/api/'+route,{method:data?'POST':'GET',headers:{origin,'Content-Type':'application/json','stripe-signature':'valid','X-Admin':admin?env.TCG5_ADMIN_SECRET:''},body:JSON.stringify(data)})
 return (await handle(request,env,store,stripe)).json()
}
assert.equal((await call('catalog',{})).enabled,false)
await assert.rejects(call('admin'),{http:401})
await assert.rejects(call('order/1'),{http:401})
env.TCG5_MODE='test'
const catalog=await call('catalog',{})
assert.deepEqual(catalog.prices,{'01':11500,'02':9500,'03':9500})
assert.equal(Object.keys(catalog.stock).length,12)
assert.equal(Object.values(catalog.stock).reduce((x,y)=>x+y),45)
const sku='02-17'
await call('admin',[{sku,before:5,quantity:1}],true)
const attempts=await Promise.allSettled([call('start',{sku}),call('start',{sku})])
assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1)
assert.equal((await call('catalog',{})).stock[sku],0)
const emit=(object,type='checkout.session.completed')=>call('webhook',{type,livemode:false,data:{object}})
await emit(sessions.find(s=>!s.expired),'checkout.session.expired')
assert.equal((await call('catalog',{})).stock[sku],1)
await call('start',{sku})
const paid=sessions.at(-1)
await call('confirm',{id:paid.id})
await emit(paid);await emit(paid)
assert.equal(sent.length,1)
assert.equal((await call('admin',undefined,true)).orders.length,1)
assert.equal((await call('catalog',{})).stock[sku],0)
await call('admin',{action:'shipping',id:1,before:null,tracking:'99.35.123456.12345678'},true)
assert.equal(sent.length,2)
assert(sent[1].html.includes('formattedParcelCodes=99.35.123456.12345678'))
assert(!sent[1].html.includes('test@example.org'))
assert.equal((await database(store,'live').read()).stock[sku],0)
assert.equal(paid.amount_total,9500)
for(const model of ['01','02','03']){
 await assert.rejects(call('start',{sku:model+'-21'}),{http:409})
 await assert.rejects(call('start',{sku:model+'-16',expectedPrice:18000}),{http:409})
 await call('start',{sku:model+'-16',price:1})
 const order=sessions.at(-1)
 assert.equal(order.amount_total,model==='01'?11500:9500)
 await emit(order)
 const image=sent.at(-1).attachments[0]
 assert.equal(image.filename,'TCG5-'+model+'.jpg')
 assert.equal(image.content,readFileSync('public/images/tcg5/image-'+({'01':2,'02':1,'03':3})[model]+'.jpg').toString('base64'))
 assert(sent.at(-1).html.includes('EU 50'))
 assert(sent.at(-1).html.includes(model==='01'?'115&nbsp;CHF':'95&nbsp;CHF'))
}
console.log('Shop checks OK')
