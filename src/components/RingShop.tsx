import { useEffect,useState } from "react"
import { models } from "@/data/tcg5.mjs"
import { useLanguage } from "@/contexts/LanguageContext"
async function api(path:string, data:object={}){
  const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!r.ok)throw Error()
  return r.json()
}
const diameters=['16','17','19','21']
const size=(d:string)=>Math.round(Math.PI*Number(d))
type Catalog={prices:Record<string,number>,stock:Record<string,number>,test:boolean,enabled:boolean}
export default function RingShop({initialModel}:{initialModel:string}){
  const {lang}=useLanguage(),en=lang==='en'
  const t=(a:string,b:string)=>en?b:a
  const [model,M]=useState(initialModel),[diam,D]=useState(''),[catalog,C]=useState<Catalog>()
  const [busy,B]=useState(false),[status,S]=useState('')
  const sku=model+'-'+diam
  async function confirm(id:string){
    B(true)
    try{
      const result=await api('confirm',{id})
      const [m,d]=result.sku.split('-')
      M(m);D(d);C(await api('catalog'));S('ok')
      window.history.replaceState(history.state,'',location.pathname)
    }catch{S('error')}finally{B(false)}
  }
  useEffect(()=>{
    const q=new URLSearchParams(location.search),id=q.get('session_id')
    if(id)void confirm(id)
    else{
      api('catalog').then(C).catch(()=>S('error'))
      if(q.has('cancel')) S('cancel')
    }
  },[])
  async function start(){
    B(true);S('')
    try{
      const order=await api('start',{sku,en,expectedTest:catalog?.test,expectedPrice:catalog?.prices[model]})
      if(order.url)location.assign(order.url)
      else throw Error()
    }catch{S('error')}finally{B(false)}
  }
  if(catalog && !catalog.enabled)return <section id="shop" className="mt-6 border-t pt-4 text-[12px]">
    <h2 className="spec-label">{t('Modèle','Model')}</h2>
    <div className="flex gap-2 my-3">{models.map(m=><button key={m} className="flex-1 border h-10 rounded-[4px] aria-pressed:bg-foreground aria-pressed:text-white" aria-pressed={model===m} onClick={()=>M(m)}>{m}</button>)}</div>
    <p>{t('Diamètres intérieurs','Inner diameters')} · 16 / 17 / 19 / 21 mm</p>
    <p className="my-3">{t('Vente en ligne prochainement','Online sales coming soon')}</p>
    <a className="underline" href={'mailto:matheo@dusong.ch?subject=TCG5%20%2F%20'+model}>{t('Demander des informations','Enquire')} ↗</a>
  </section>
  const available=catalog?.stock[sku]
  const option="flex-1 border h-10 rounded-[4px] aria-pressed:bg-foreground aria-pressed:text-white disabled:line-through disabled:opacity-40 hover:border-black"
  return <section id="shop" className="mt-6 border-t pt-4 space-y-3 text-[12px]">
    {catalog && <>
    <div className="flex justify-between"><span>{t('MODÈLE','MODEL')}</span><span>{catalog.prices[model]/100} CHF</span></div>
    <fieldset disabled={busy} className="flex gap-2">{models.map(m=><button key={m} className={option} aria-pressed={model===m} onClick={()=>{M(m);D('');S('')}}>{m}</button>)}</fieldset>
    <div>{t('TAILLE EU · DIAMÈTRE INTÉRIEUR','EU SIZE · INNER DIAMETER')}</div>
    <fieldset disabled={busy} className="grid grid-cols-4 gap-1.5" aria-label={t('Taille','Size')}>
      {diameters.map(d=>{
        const soldOut=!catalog.stock[model+'-'+d]
        return <button key={d} className="flex flex-col items-center justify-center border rounded-[4px] py-2 leading-tight enabled:hover:border-black aria-pressed:bg-foreground aria-pressed:text-white disabled:text-secondary-foreground" disabled={soldOut} aria-pressed={diam===d} onClick={()=>{D(d);S('')}}>
          <span className={soldOut?'line-through':''}>EU {size(d)}</span>
          <span className="text-[10px] mt-1">Ø {d} mm</span>
          {soldOut && <span className="text-[10px] mt-1">{t('Épuisé','Sold out')}</span>}
        </button>
      })}
    </fieldset>
    {diam && <p>{available} {t('pièce'+(available===1?'':'s')+' en stock','in stock')} · TCG5 / {model} · EU {size(diam)} · Ø {diam} mm</p>}
    <button className="w-full rounded-[4px] bg-foreground text-white p-3 text-left uppercase disabled:bg-muted disabled:text-secondary-foreground" disabled={busy||!available} onClick={()=>start()}>
    {busy?'…':!diam?t('Choisir une taille','Select size'):t('Acheter','Buy')+' — '+catalog.prices[model]/100+' CHF ↗'}</button>
    <p>{catalog.test ? t('Stripe test · Aucun débit','Stripe test · No charge') : t('Livraison en Suisse incluse','Shipping within Switzerland included')}</p>
    </>}
    <div role="status">{status==='ok'?t('Commande confirmée','Order confirmed'):status==='cancel'?t('Achat annulé','Cancelled'):status==='error'?t('Vérification indisponible. Si tu as payé, contacte matheo@dusong.ch avant de réessayer.','Unable to verify. If you paid, contact matheo@dusong.ch before retrying.'):''}</div>
  </section>
}
