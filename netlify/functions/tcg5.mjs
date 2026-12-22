import {getStore} from '@netlify/blobs'
import Stripe from 'stripe'
import {prices,photos} from '../../src/data/tcg5.mjs'
import {randomUUID,timingSafeEqual} from 'node:crypto'
import {design,withPhoto,eml} from '../email-design.mjs'
import {numero,trackingText,urlPoste} from '../suivi.mjs'

const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const json=(data,status=200)=>Response.json(data,{status,headers})
const fail=status=>{throw Object.assign(new Error('Request refused'),{http:status})}
const now=()=>new Date().toISOString().replace('T',' ').slice(0,19)
const clean=s=>String(s||'').replace(/[\r\n]/g,' ').slice(0,250)
const openingStock={
  '01-16':3,'01-17':9,'01-19':5,'01-21':1,
  '02-16':2,'02-17':7,'02-19':6,'02-21':2,
  '03-16':4,'03-17':8,'03-19':8,'03-21':0
}
const skus=Object.keys(prices).flatMap(m=>[16,17,19,21].map(d=>m+'-'+d))
function authorized(req,secret){
  const token=Buffer.from(req.headers.get('x-admin')||'')
  const expected=Buffer.from(secret||'')
  return expected.length>=32 && expected.length===token.length && timingSafeEqual(token,expected)
}
export function database(store,mode){
  const key='tcg5-'+mode
  const fresh=()=>({orders:[],holds:{},stock:{...openingStock}})
  // Older inventories have no 16 mm rows. Never overwrite an existing quantity.
  function normalize(state){
    if(!state)return fresh()
    for(const sku of skus)state.stock[sku]??=0
    return state
  }
  return {
    read:async()=>normalize(await store.get(key,{type:'json'})),
    async resetTests(refs){
      if(mode!=='test')fail(403)
      const current=await store.getWithMetadata(key,{type:'json'})
      const state=current?.data
      if(!current?.etag||!Array.isArray(refs)||!refs.length||
        state.orders.length!==refs.length||Object.keys(state.holds).length||
        !state.orders.every((o,i)=>o.session.startsWith('cs_test_')&&o.ref&&o.ref===refs[i]))fail(409)
      const write=await store.setJSON(key,fresh(),{onlyIfMatch:current.etag})
      if(!write.modified)fail(409)
    },
    async change(fn){
      for(let i=0;i<6;i++){
        const current=await store.getWithMetadata(key,{type:'json'})
        const state=normalize(current?.data)
        const result=fn(state)
        const write=await store.setJSON(key,state,current?{onlyIfMatch:current.etag}:{onlyIfNew:true})
        if(write.modified)return result
      }
      fail(409)
    }
  }
}
function available(s){
  const stock={...s.stock}
  for(const h of Object.values(s.holds))stock[h.sku]--
  return stock
}
function mail(o,kind,live){
  const shipped=kind==='shipping',job={...o,order_id:o.id,kind,live}
  const [model,d]=o.sku.split('-')
  const ref=String(o.id).padStart(3,'0')
  if(kind==='merchant'){
    const subject='TCG5 · Nouvelle commande n° '+ref+' · Modèle '+model+' · Ø '+d+' mm'
    const address=[o.recipient||o.customer,o.address||'Adresse manquante, vérifier dans Stripe avant expédition.'].filter(Boolean).join('\n')
    const body=[
      'Bonjour Matheo,',
      'Paiement reçu pour la commande n° '+ref+'.',
      'TCG5 / Modèle '+model+' · Ø '+d+' mm · EU '+Math.round(Math.PI*d)+' · 1 pièce\nMontant payé · '+(o.amount_centimes/100).toFixed(2)+' CHF',
      'Adresse de livraison\n'+address,
      'Gérer la commande · https://matheo.dusong.ch/admin/'
    ].join('\n\n')
    return {job,subject,body,recipient:'matheo@dusong.ch'}
  }
  const subject=(live?'':'[TEST] ')+'TCG5 · Commande n° '+ref+(shipped?' expédiée':' confirmée')
  const address=live?[o.recipient,o.address].filter(Boolean).join('\n'):'Rue Exemple 1\n1000 Lausanne\nCH'
  const body=['Bonjour'+(live&&o.customer?' '+o.customer:'')+',',
    shipped?'Votre bague vient d’être expédiée. Merci pour votre confiance !':'Merci pour votre commande. J’ai bien reçu votre paiement et je vais préparer votre bague.',
    'TCG5 / Modèle '+model+' · Ø '+d+' mm · EU '+Math.round(Math.PI*d)+' · 1 pièce'+(shipped?trackingText(job):'\nMontant payé · '+(o.amount_centimes/100).toFixed(2)+' CHF\n\nVous recevrez un e-mail dès que votre commande sera expédiée.'),
    'Adresse de livraison'+(live?'':' fictive')+'\n'+address,'Matheo Dusong'].join('\n\n')
  return {job,subject,body,recipient:live?o.email:'matheo@dusong.ch',created_at:shipped?o.shipped_at:o.recorded_at}
}
export async function handle(req,env,store,stripe){
  const url=new URL(req.url),route=url.pathname.replace(/^\/(api|\.netlify\/functions\/tcg5)\//,'')
  const live=env.TCG5_MODE==='live',mode=live?'live':'test'
  const db=database(store,mode)
  const enabled=Boolean(env.TCG5_MODE===mode && stripe && env.STRIPE_WEBHOOK_SECRET && env.RESEND_API_KEY &&
    env.TCG5_ADMIN_SECRET?.length>=32 && env.TCG5_ORIGIN===url.origin)
  const start=req.method==='POST'
  const send=async(id,kind)=>{
    const o=(await db.read()).orders.find(x=>x.id===id)
    if(!o||o.sent[kind])return
    if(!env.RESEND_API_KEY)fail(503)
    const m=mail(o,kind,live)
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{
      Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'tcg5-'+o.ref+'-'+kind},
      body:JSON.stringify(withPhoto(m.job,{from:'Matheo Dusong <matheo@dusong.ch>',to:[m.recipient],subject:m.subject,text:m.body})),signal:AbortSignal.timeout(9000)})
    if(!response.ok)fail(502)
    await db.change(s=>{s.orders.find(x=>x.id===id).sent[kind]=now()})
  }
  async function confirm(session){
    const ref=session.metadata?.tcg5
    if(!ref||session.livemode!==live||session.payment_status!=='paid'||session.currency!=='chf')fail(400)
    const o=await db.change(s=>{
      const prior=s.orders.find(x=>x.session===session.id)
      if(prior)return prior
      const hold=s.holds[ref]
      if(!hold||hold.session!==session.id||hold.price!==session.amount_total||s.stock[hold.sku]<1)fail(409)
      const c=session.customer_details||{},sh=session.collected_information?.shipping_details||session.shipping_details||{}
      const a=sh.address||{}
      const order={id:s.orders.length+1,ref,session:session.id,sku:hold.sku,photo:hold.photo,amount_centimes:hold.price,
        status:'paid',notifyMerchant:live,recorded_at:now(),shipped_at:null,tracking:null,customer:clean(c.name||sh.name),
        recipient:clean(sh.name),email:clean(c.email||session.customer_email),
        address:[a.line1,a.line2,[a.postal_code,a.city].join(' '),a.state,a.country].filter(Boolean).map(clean).join('\n'),sent:{}}
      s.orders.push(order)
      delete s.holds[ref]
      s.stock[hold.sku]--
      return order
    })
    return o
  }
  if(route==='webhook'&&start){
    if(!stripe||!env.STRIPE_WEBHOOK_SECRET)fail(503)
    let event
    try{event=stripe.webhooks.constructEvent(await req.text(),req.headers.get('stripe-signature'),env.STRIPE_WEBHOOK_SECRET)}catch{fail(400)}
    const session=event.data.object,ref=session.metadata?.tcg5
    if(event.livemode!==live||!ref||session.metadata.shop!==env.TCG5_ORIGIN)return json({})
    if(event.type==='checkout.session.expired'){
      await db.change(s=>{if(s.holds[ref]?.session===session.id)delete s.holds[ref]})
    }else if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)&&session.payment_status==='paid'){
      const order=await confirm(session)
      // Each email has its own delivery status and Resend idempotency key.
      const jobs=[send(order.id,'confirmation')]
      if(live&&order.notifyMerchant)jobs.push(send(order.id,'merchant'))
      const results=await Promise.allSettled(jobs)
      const failure=results.find(result=>result.status==='rejected')
      if(failure)throw failure.reason
    }
    return json({})
  }
  if(start&&(req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json')))fail(403)
  const input=start?await req.json():{}
  if(start&&route==='catalog')return json(enabled?{enabled,stock:available(await db.read()),prices,test:!live}:{enabled:false})
  if(start&&route==='start'){
    if(!enabled||!skus.includes(input.sku))fail(403)
    const sku=input.sku,ref=randomUUID()
    const [model,d]=sku.split('-')
    const price=prices[model]
    // Never let an old checkout page labelled "No charge" open a live session.
    if(live&&(input.expectedTest!==false||input.expectedPrice!==price))fail(409)
    if(!live&&input.expectedTest===false)fail(409)
    if(input.expectedPrice!==undefined&&input.expectedPrice!==price)fail(409)
    if(available(await db.read())[sku]<1)fail(409)
    const session=await stripe.checkout.sessions.create({
      mode:'payment',allowed_payment_method_types:['card'],locale:input.en?'en':'fr',
      line_items:[{price_data:{currency:'chf',unit_amount:price,product_data:{name:'TCG5 / '+model+' — Ø '+d+' mm · EU '+Math.round(Math.PI*d)}},quantity:1}],
      shipping_address_collection:{allowed_countries:['CH']},expires_at:Math.floor(Date.now()/1000)+1860,
      metadata:{tcg5:ref,shop:url.origin},
      success_url:url.origin+'/project/tcg5?session_id={CHECKOUT_SESSION_ID}',cancel_url:url.origin+'/project/tcg5?cancel=1'})
    try{
      await db.change(s=>{
        if(available(s)[sku]<1)fail(409)
        s.holds[ref]={sku,price,photo:photos[model],session:session.id}
      })
    }catch(e){await stripe.checkout.sessions.expire(session.id).catch(()=>{});throw e}
    return json({url:session.url})
  }
  if(start&&route==='confirm'){
    if(!stripe||!/^cs_(test|live)_[a-zA-Z0-9]+$/.test(input.id))fail(400)
    const s=await db.read()
    const prior=s.orders.find(o=>o.session===input.id)
    if(prior)return json({sku:prior.sku})
    if(!Object.values(s.holds).some(h=>h.session===input.id))fail(404)
    const o=await confirm(await stripe.checkout.sessions.retrieve(input.id))
    return json({sku:o.sku})
  }
  if(!authorized(req,env.TCG5_ADMIN_SECRET))fail(401)
  const match=route.match(/^order\/(\d+)(?:\/(confirmation|shipping)\.eml)?$/)
  if(match&&!start){
    const o=(await db.read()).orders.find(o=>o.id===Number(match[1]))
    if(!o)fail(404)
    if(match[2]){
      const m=mail(o,match[2],live)
      return new Response(eml(m.job,m),{headers:{...headers,'Content-Type':'message/rfc822','Content-Disposition':'attachment'}})
    }
    const messages=['confirmation','shipping'].map(kind=>{
      const {job,...m}=mail(o,kind,live)
      const {html,cid,photo}=design(job,m.body)
      return {...m,html:html.replace('cid:'+cid,'/images/tcg5/image-'+photo+'.jpg')}
    })
    return json({...o,messages,trackingUrl:o.tracking?urlPoste+o.tracking:null})
  }
  if(route!=='admin')fail(404)
  if(start&&live&&req.headers.get('x-shop-mode')!=='live')fail(409)
  if(start){
    if(Array.isArray(input)){
      await db.change(s=>{
        for(const change of input){
          const {sku,quantity,before}=change
          if(!skus.includes(sku)||!Number.isInteger(quantity)||quantity<0||quantity>9999)fail(400)
          if(s.stock[sku]!==before||available(s)[sku]!==before)fail(409)
          s.stock[sku]=quantity
        }
      })
    }else if(input.action==='reset-tests'){
      if(env.TCG5_MODE!=='test'||!enabled)fail(403)
      await db.resetTests(input.refs)
    }else if(input.action==='shipping'){
      const tracking=numero(input.tracking)
      if(tracking===false)fail(400)
      await db.change(s=>{
        const o=s.orders.find(o=>o.id===input.id)
        if(!o||o.shipped_at!==input.before)fail(409)
        if(o.shipped_at)o.shipped_at=null
        else{
          if(o.sent.shipping&&o.tracking!==tracking)fail(409)
          o.tracking=tracking;o.shipped_at=now()
        }
      })
      if(!input.before)await send(input.id,'shipping')
    }else fail(400)
  }
  const s=await db.read()
  const orders=s.orders.map(({id,sku,amount_centimes,status,recorded_at,shipped_at})=>({id,sku,amount_centimes,status,recorded_at,shipped_at})).reverse()
  const sends=s.orders.flatMap(o=>Object.entries(o.sent).map(([kind,accepted])=>({order_id:o.id,kind,accepted})))
  return json({orders,sends,prices,photos,stock:s.stock,mode:live?'Stripe · Production':'Stripe · Test',email:!!env.RESEND_API_KEY})
}
export default async function handler(req){
  try{
    const env=process.env
    const stripe=env.STRIPE_SECRET_KEY?.startsWith(env.TCG5_MODE==='live'?'sk_live_':'sk_test_')?new Stripe(env.STRIPE_SECRET_KEY):null
    return await handle(req,env,getStore({name:'tcg5',consistency:'strong'}),stripe)
  }catch(e){return json({error:'request_failed'},e.http||500)}
}
