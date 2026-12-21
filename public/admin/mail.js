function mailPreview(box,order,messages,sends){
  const panel=document.createElement('section')
  panel.className='mail'
  const heading=document.createElement('small')
  heading.textContent='E-mails'
  panel.append(heading)
  if(!messages.length){
    panel.append('Aucune adresse e-mail disponible pour cette commande.')
  }
  for(const m of messages){
    const link=document.createElement('button')
    const title=m.kind==='shipping'?'Expédition':'Confirmation'
    const stamp=m.created_at?new Date(m.created_at+'Z').toLocaleString('fr-CH',{dateStyle:'short',timeStyle:'short'}):null
    link.textContent=title+' · '+(stamp?'Généré le '+stamp:'Aperçu')+' ↗'
    const send=sends.find(s=>s.order_id===order.id && s.kind===m.kind)
    if(send)link.textContent=title+' · '+(send.accepted?'Accepté par Resend':send.problem?'Vérifier Resend':'En attente')+' ↗'
    link.onclick=()=>{
      const dialog=document.createElement('dialog')
      dialog.className='letter'
      function line(tag,content){
        const element=document.createElement(tag)
        element.textContent=content
        dialog.append(element)
        return element
      }
      const close=line('button','Fermer ×')
      close.onclick=()=>dialog.close()
      line('small','APERÇU')
      line('br','')
      line('div','À · '+m.recipient)
      line('small',stamp?'Généré le '+stamp:'Aperçu du modèle')
      const preview=line('article','').attachShadow({mode:'open'})
      preview.innerHTML=m.html
      const download=line('button','Télécharger le message (.eml) ↓')
      download.onclick=async()=>{
        const response=await authorized('/api/order/'+order.id+'/'+m.kind+'.eml',{headers:{'X-Admin':password}})
        if(!response.ok){download.textContent='Téléchargement impossible · Actualise la page';return}
        const a=document.createElement('a')
        a.href=URL.createObjectURL(await response.blob())
        a.download='TCG5-'+order.id+'-'+m.kind+'.eml'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),5000)
      }
      dialog.onclose=()=>dialog.remove()
      document.body.append(dialog)
      dialog.showModal()
    }
    panel.append(link)
  }
  box.append(panel)
}
