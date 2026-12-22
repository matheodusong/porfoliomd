const drafts=new Map()
const el=id=>document.getElementById(id)
const models=['01','02','03'], diameters=[16,17,19,21]
const money=n=>new Intl.NumberFormat('fr-CH',{maximumFractionDigits:2}).format(n/100)+' CHF'
const sum=values=>values.reduce((a,b)=>a+b,0)
let state,editing=false,busy=false
const labels={paid:'Payée',imported:'Importée',review:'À vérifier'}
function renderOrders(){
  const opened=new Set(Array.from(document.querySelectorAll('details[open]'),d=>d.id))
  const rows=state.orders.filter(o=>o.sku.startsWith(el('filter').value))
  el('list').innerHTML='<div class="head"><span>N°</span><span>Confirmation</span><span>Bague</span><span>Montant</span><span>État</span></div>'+ (rows.map(o=>{
    const [model,d]=o.sku.split('-')
    const imported=o.status==='imported'
    const date=imported?'Date inconnue':new Date(o.recorded_at+'Z').toLocaleString('fr-CH',{dateStyle:'short',timeStyle:'short'})
    const note=imported?'Commande importée · Date de paiement inconnue':
      o.status==='review'?'Paiement validé sans stock disponible. Vérifie la quantité physique.':'Paiement Stripe confirmé · 1 pièce'
    return '<details id="row'+o.id+'" '+(opened.has('row'+o.id)?'open':'')+'><summary><span>'+String(o.id).padStart(3,'0')+'</span><span>'+date+'</span><span>TCG5 / '+model+' · Ø '+d+' mm</span><span>'+money(o.amount_centimes)+'</span><span>'+(o.shipped_at?'Expédiée':labels[o.status])+'</span></summary><p>'+note+'</p><div class="delivery"></div></details>'
  }).join('')||'<p>Aucune commande pour cette sélection.</p>')
  for(const o of rows){
    const row=el('row'+o.id)
    row.ontoggle=()=>{if(row.open)showDetail(row,o);else row.querySelector('.delivery').replaceChildren()}
    if(row.open)showDetail(row,o)
  }
}
async function showDetail(row,o){
  const box=row.querySelector('.delivery')
  if(box.childElementCount)return
  box.textContent='Chargement…'
  try{
    const response=await authorized('/api/order/'+o.id,{headers:{'X-Admin':password}})
    if(!response.ok)throw Error()
    const data=await response.json()
    if(!row.open||!row.isConnected)return
    box.replaceChildren()
    function field(label,value){
      const group=document.createElement('div'),title=document.createElement('small'),text=document.createElement('div')
      title.textContent=label
      text.textContent=value||'Non renseigné'
      group.append(title,text)
      box.append(group)
      return group
    }
    const client=field('Client',data.customer)
    const mail=document.createElement('div')
    mail.textContent=data.email||'E-mail non renseigné'
    client.append(mail)
    field('Adresse de livraison',data.address?[data.recipient,data.address].filter(Boolean).join('\n'):'Adresse indisponible')
    const action=field('Expédition',data.shipped_at?'Expédiée le '+new Date(data.shipped_at+'Z').toLocaleString('fr-CH',{dateStyle:'short',timeStyle:'short'}):o.status==='review'?'Stock à vérifier':'À expédier')
    if(o.status==='review')return
    const previousMail=data.messages?.some(m=>m.kind==='shipping' && m.created_at)
    let tracking
    if(!data.shipped_at && !previousMail){
      const label=document.createElement('label')
      label.className='postal'
      label.textContent='N° de suivi La Poste (facultatif)'
      tracking=document.createElement('input')
      tracking.type='text'
      tracking.maxLength=48
      tracking.autocomplete='off'
      tracking.spellcheck=false
      tracking.placeholder='99.35.123456.12345678'
      tracking.value=drafts.get(o.id)??data.tracking??''
      tracking.oninput=()=>{
        tracking.setCustomValidity('')
        drafts.set(o.id,tracking.value)
      }
      label.append(tracking)
      action.append(label)
    }else if(data.tracking){
      const link=document.createElement('a')
      link.href=data.trackingUrl
      link.rel='noreferrer'
      link.target='_blank'
      link.className='postal'
      link.textContent='La Poste · '+data.tracking+' ↗'
      action.append(link)
    }
    if(!data.shipped_at && previousMail){
      const note=document.createElement('small')
      note.textContent='L’avis initial est conservé. Aucun nouvel e-mail ne sera envoyé.'
      action.append(note)
    }
    const button=document.createElement('button')
    button.textContent=data.shipped_at?'Annuler le marquage':'Marquer comme expédiée'
    button.disabled=editing
    action.append(button);mailPreview(box,o,data.messages||[],state.sends||[])
    button.onclick=async()=>{
      if(busy||editing)return
      const code=tracking?.value.trim()??data.tracking
      if(tracking)tracking.readOnly=true
      busy=true
      button.disabled=el('edit').disabled=true
      try{
        const r=await authorized('/api/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Admin':password},
          body:JSON.stringify({action:'shipping',id:o.id,before:data.shipped_at,tracking:code})})
        if(r.status===400 && tracking){
          tracking.setCustomValidity('Saisis les 18 chiffres du numéro suisse ou un code international comme AB123456789CH.')
          tracking.readOnly=false
          tracking.reportValidity()
          button.disabled=false
          return
        }
        if(!r.ok)throw Error()
        drafts.delete(o.id)
        state=await r.json()
        renderOrders()
      }catch{
        button.disabled=false
        if(tracking)tracking.readOnly=false
        button.textContent='Échec · Actualise la page'
      }finally{busy=false;el('edit').disabled=false}
    }
  }catch{box.textContent='Détail indisponible. Recharge la page.'}
}
function render(){
  const {stock,orders}=state
  el('resend').textContent=state.email?'Resend activé':'Envoi non configuré'
  el('mode').textContent=state.mode
  el('login').hidden=true
  el('exit').hidden=false
  document.querySelector('article').hidden=false
  el('total').textContent=sum(Object.values(stock))
  el('count').textContent=orders.length
  el('amount').textContent=money(sum(orders.map(o=>o.amount_centimes)))
  el('models').innerHTML=models.map(m=>{
    const total=sum(diameters.map(d=>stock[m+'-'+d]))
    const rows=diameters.map(d=>{
      const sku=m+'-'+d,n=stock[sku]
      const field=editing?'<input required type="number" inputmode="numeric" min="0" max="9999" step="1" data-sku="'+sku+'" value="'+n+'" aria-label="Modèle '+m+', '+d+' mm">':n||'Épuisé'
      return '<div class="quantity"><span>EU '+Math.round(Math.PI*d)+' · Ø '+d+' mm</span>'+field+'</div>'
    }).join('')
    return '<div class="model"><img src="/images/tcg5/image-'+state.photos[m]+'.jpg" alt="Bague TCG5 '+m+'"><h3>Modèle '+m+' · '+money(state.prices[m])+'<span>'+total+' p.</span></h3>'+rows+'</div>'
  }).join('')
  el('cancel').hidden=!editing
  el('refresh').disabled=editing
  el('edit').textContent=editing?'Enregistrer':'Modifier le stock'
  renderOrders()
}
async function load(changes){
  if(!password||busy||editing&&!changes)return
  busy=true
  el('edit').disabled=el('cancel').disabled=true
  document.querySelectorAll('input[data-sku]').forEach(i=>i.disabled=true)
  try{
    const r=await authorized('/api/admin',changes?{method:'POST',headers:{'Content-Type':'application/json','X-Admin':password},body:JSON.stringify(changes)}:{})
    if(r.status===409)throw Error('Le stock a changé. Rien n’a été enregistré. Annule puis vérifie les quantités avant de réessayer.')
    if(!r.ok)throw Error()
    const next=await r.json()
    const redraw=editing||JSON.stringify(state)!==JSON.stringify(next)
    state=next
    editing=false
    if(redraw)render()
    el('message').textContent=changes?'Stock enregistré.':''
    el('time').textContent='Mis à jour à '+new Date().toLocaleTimeString('fr-CH')
  }catch(e){
    el('message').textContent=e.message.startsWith('Le stock')?e.message:'Synchronisation impossible. Vérifie ton code et actualise.'
  }finally{
    busy=false
    el('edit').disabled=!state
    el('cancel').disabled=false
    document.querySelectorAll('input[data-sku]').forEach(i=>i.disabled=false)
  }
}
el('edit').onclick=()=>{
  if(!editing){
    editing=true
    el('message').textContent=''
    render()
    document.querySelector('input[data-sku]').select()
    return
  }
  const changes=[]
  for(const input of document.querySelectorAll('input[data-sku]')){
    if(!input.reportValidity())return
    const sku=input.dataset.sku,before=state.stock[sku],quantity=input.valueAsNumber
    if(quantity!==before)changes.push({sku,before,quantity})
  }
  if(changes.length)load(changes)
  else el('cancel').click()
}
el('cancel').onclick=()=>{editing=false;render();load()}
el('filter').onchange=()=>{if(state)renderOrders()}
el('refresh').onclick=()=>load()
window.addEventListener('focus',()=>load())
setInterval(()=>{if(!document.hidden)load()},15000)
let password=''
function authorized(url,options={}){
  return fetch(url,{...options,headers:{...options.headers,'X-Admin':password,'X-Shop-Mode':state?.mode==='Stripe · Production'?'live':'test'}})
}
document.querySelector('article').hidden=true
el('login').onsubmit=async e=>{
  e.preventDefault()
  password=el('secret').value
  el('secret').value=''
  await load()
  if(!state){password='';el('mode').textContent='Connexion impossible'}
}
el('exit').onclick=()=>location.reload()
