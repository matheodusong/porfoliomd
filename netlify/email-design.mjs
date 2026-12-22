import {numero,urlPoste} from './suivi.mjs'
import {readFileSync} from 'node:fs'

const escapeHtml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const font="font-family:'IBM Plex Mono',Menlo,Consolas,'Courier New',monospace;font-weight:400;"
const table='role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse"'
const line=(label,value)=>`<tr><td style="${font}font-size:12px;color:#656565;border-top:1px solid #ddd;padding:11px 0">${label}</td><td align="right" style="${font}font-size:12px;border-top:1px solid #ddd;padding:11px 0">${value}</td></tr>`
export function design(job,body){
  if(!/^0[123]-(16|17|19|21)$/.test(job.sku))throw Error('Modèle inconnu')
  const [m,d]=job.sku.split('-')
  const ref=job.order_id>0?String(job.order_id).padStart(3,'0'):'DÉMO'
  const merchant=job.kind==='merchant'
  const ship=job.kind==='shipping'
  const tracking=ship && numero(job.tracking)
  const cid='tcg5-'+m+'@dusong.ch'
  const [hello,intro,,...rest]=body.replace(/^TEST LOCAL[^\n]+\n\n/,'').split('\n\n')
  const address=rest.find(s=>s.startsWith('Adresse de livraison'))
  const title=merchant?'Nouvelle commande':ship?'Commande expédiée':'Commande confirmée'
  const html=`<div lang="fr" style="background:#fff;color:#101010;${font}font-size:13px;line-height:1.6;max-width:620px;margin:0 auto">
  <table ${table}><tr><td style="padding:30px 5% 25px">
  <table ${table}><tr><td style="${font}font-size:12px;letter-spacing:2.4px;padding-bottom:18px">MD - MATHEO DUSONG</td><td align="right" style="${font}font-size:12px;letter-spacing:1px;padding-bottom:18px">TCG5</td></tr></table>
  <table ${table}><tr><td width="50%" style="border-top:2px solid #111;font-size:1px;line-height:1px">&nbsp;</td><td width="50%" style="border-top:2px solid ${ship?'#111':'#dedede'};font-size:1px;line-height:1px">&nbsp;</td></tr>
  <tr><td style="${font}font-size:11px;padding-top:8px;letter-spacing:1px">01 / CONFIRMATION</td><td align="right" style="${font}font-size:11px;padding-top:8px;letter-spacing:1px;color:${ship?'#111':'#777'}">02 / EXPÉDITION</td></tr></table>
  <div style="${font}font-size:24px;letter-spacing:-1px;line-height:1.25;padding:44px 0 18px">${title}</div>
  <div style="${font}font-size:13px;line-height:1.65;color:#444;padding-bottom:30px;overflow-wrap:anywhere">${escapeHtml(hello)}<br>${escapeHtml(intro)}</div>
  <table ${table}><tr><td width="39%" valign="top" style="width:39%"><img src="cid:${cid}" width="218" alt="TCG5 — Bague en titane, modèle ${m}" style="display:block;width:100%;height:auto;border-radius:6px;border:0"></td>
  <td width="5%"></td><td valign="top" width="56%" style="width:56%">
  <div style="${font}font-size:11px;letter-spacing:1px;color:#666">COMMANDE N° ${ref}</div>
  <div style="${font}font-size:15px;line-height:1.4;padding:12px 0 2px">TCG5 / MODÈLE ${m}</div>
  <div style="${font}font-size:12px;color:#555;padding-bottom:18px">Titane grade 5</div>
  <table ${table}>${line('Taille','EU '+Math.round(Math.PI*d)+' · Ø '+d+'&nbsp;mm')}${line('Quantité','1')}${ship?'':line('Payé',(job.amount_centimes/100).toFixed(2).replace('.00','')+'&nbsp;CHF')}</table></td></tr></table>
  ${tracking?`<div style="${font}margin-top:24px;border-top:1px solid #ddd;padding-top:20px">
    <div style="font-size:11px;letter-spacing:1px">SUIVI LA POSTE</div>
    <div style="font-size:14px;padding:8px 0 14px">${tracking}</div>
    <a href="${urlPoste}${tracking}" target="_blank" rel="noreferrer" style="display:inline-block;background:#101010;color:#fff;text-decoration:none;padding:12px 18px;border-radius:4px;font-size:12px">Suivre mon envoi ↗</a>
  </div>`:''}
  ${address?`<div style="${font}font-size:11px;letter-spacing:1px;border-top:1px solid #ddd;padding:22px 0 8px;margin-top:30px">${escapeHtml(address.split('\n')[0].toUpperCase())}</div>
  <div style="${font}font-size:13px;color:#444;line-height:1.65;overflow-wrap:anywhere">${escapeHtml(address.split('\n').slice(1).join('\n')).replaceAll('\n','<br>')}</div>`:''}
  ${merchant?'<a href="https://matheo.dusong.ch/admin/" style="'+font+'display:inline-block;background:#101010;color:#fff;text-decoration:none;padding:12px 18px;margin-top:24px;border-radius:4px;font-size:12px">Gérer les commandes ↗</a>':ship?'':'<div style="'+font+'font-size:13px;color:#444;padding-top:24px">Vous recevrez un e-mail dès que votre commande sera expédiée.</div>'}
  <div style="${font}font-size:11px;border-top:1px solid #111;padding-top:15px;margin-top:32px;letter-spacing:1px">MATHEO DUSONG</div>
  <div style="${font}font-size:11px;color:#666;padding-top:6px">${job.live?'':'Test · Aucun paiement ni envoi de colis réel.'}</div>
  </td></tr></table></div>`
  return {html,cid,photo:job.photo??Number(m)}
}
export function withPhoto(job,mail){
  const {html,cid,photo}=design(job,mail.text)
  const content=readFileSync('public/images/tcg5/image-'+photo+'.jpg').toString('base64')
  return {...mail,html,attachments:[{filename:'TCG5-'+job.sku.split('-')[0]+'.jpg',content,content_id:cid,content_type:'image/jpeg'}]}
}

export function eml(job,m){
  const {html,attachments:[pic]}=withPhoto(job,{text:m.body})
  const wrap=value=>value.match(/.{1,76}/g).join('\r\n')
  const encode=text=>wrap(Buffer.from(text.replace(/\r?\n/g,'\r\n')).toString('base64'))
  const date=m.created_at?new Date(m.created_at+'Z'):new Date()
  return [
    'From: Matheo Dusong <matheo@dusong.ch>',
    'To: '+m.recipient.replace(/[\r\n]/g,''),
    'Subject: =?UTF-8?B?'+Buffer.from((job.live?'':'[Test] ')+m.subject).toString('base64')+'?=',
    'Date: '+date.toUTCString(),'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="tcg5-alt"','',
    '--tcg5-alt','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',encode(m.body),
    '--tcg5-alt','Content-Type: multipart/related; boundary="tcg5-photo"','',
    '--tcg5-photo','Content-Type: text/html; charset=UTF-8','Content-Transfer-Encoding: base64','',encode(html),
    '--tcg5-photo','Content-Type: image/jpeg','Content-Transfer-Encoding: base64',
    'Content-ID: <'+pic.content_id+'>','Content-Disposition: inline; filename="'+pic.filename+'"','',wrap(pic.content),
    '--tcg5-photo--','--tcg5-alt--',''
  ].join('\r\n')
}
