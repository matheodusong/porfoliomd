export const urlPoste='https://www.post.ch/swisspost-tracking?formattedParcelCodes='
export function numero(value){
  if(value==null||value==='')return null
  if(typeof value!=='string'||value.length>48)return false
  const code=value.trim().replace(/[.\s-]/g,'').toUpperCase()
  if(/^\d{18}$/.test(code))return code.replace(/^(\d{2})(\d{2})(\d{6})(\d{8})$/,'$1.$2.$3.$4')
  return /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(code)?code:false
}
export function trackingText(job){
  const code=job.kind==='shipping' && numero(job.tracking)
  return code?'\n\nSuivi La Poste · '+code+'\n'+urlPoste+code:''
}
