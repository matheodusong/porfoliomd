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
assert.deepEqual(catalog.prices,{'01':9500,'02':7500,'03':7500})
assert.equal(Object.keys(catalog.stock).length,12)
assert.equal(Object.values(catalog.stock).reduce((x,y)=>x+y),55)
assert.deepEqual(catalog.stock,{'01-16':3,'01-17':9,'01-19':5,'01-21':1,'02-16':2,'02-17':7,'02-19':6,'02-21':2,'03-16':4,'03-17':8,'03-19':8,'03-21':0})
const sku='02-17'
await call('admin',[{sku,before:7,quantity:1}],true)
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
assert.equal((await database(store,'live').read()).stock[sku],7)
assert.equal(paid.amount_total,7500)
for(const model of ['01','02','03']){
 if(model==='03')await assert.rejects(call('start',{sku:model+'-21'}),{http:409})
 else {
   await call('start',{sku:model+'-21'})
   assert.equal((await call('catalog',{})).stock[model+'-21'],catalog.stock[model+'-21']-1)
   await emit(sessions.at(-1),'checkout.session.expired')
 }
 await assert.rejects(call('start',{sku:model+'-16',expectedPrice:18000}),{http:409})
 await call('start',{sku:model+'-16',price:1})
 const order=sessions.at(-1)
 assert.equal(order.amount_total,model==='01'?9500:7500)
 await emit(order)
 const image=sent.at(-1).attachments[0]
 assert.equal(image.filename,'TCG5-'+model+'.jpg')
 assert.equal(image.content,readFileSync('public/images/tcg5/image-'+({'01':2,'02':1,'03':3})[model]+'.jpg').toString('base64'))
 assert(sent.at(-1).html.includes('EU 50'))
 assert(sent.at(-1).html.includes(model==='01'?'95&nbsp;CHF':'75&nbsp;CHF'))
}
const testDb=database(store,'test'), liveDb=database(store,'live')
const refs=(await testDb.read()).orders.map(o=>o.ref)
const reset={action:'reset-tests',refs}
await assert.rejects(call('admin',reset),{http:401})
await assert.rejects(liveDb.resetTests(refs),{http:403})
await assert.rejects(call('admin',{...reset,refs:refs.slice(1)},true),{http:409})
await call('start',{sku:'01-19'})
await assert.rejects(call('admin',reset,true),{http:409})
await emit(sessions.at(-1),'checkout.session.expired')
const empty=await call('admin',reset,true)
assert.deepEqual(empty.orders,[])
assert.deepEqual(empty.sends,[])
assert.deepEqual(empty.stock,catalog.stock)
assert.deepEqual((await liveDb.read()).stock,catalog.stock)
await assert.rejects(call('admin',reset,true),{http:409})
env.TCG5_MODE='live'
const liveRequest={sku:'02-16',expectedPrice:7500}
await assert.rejects(call('start',liveRequest),{http:409})
await assert.rejects(call('start',{...liveRequest,expectedTest:true}),{http:409})
await assert.rejects(call('admin',[],true),{http:409})
await call('start',{...liveRequest,expectedTest:false})
assert.equal(sessions.at(-1).amount_total,7500)
assert.equal((await call('catalog',{})).stock['02-16'],1)
assert.equal((await testDb.read()).stock['02-16'],2)
console.log('Shop checks OK')
