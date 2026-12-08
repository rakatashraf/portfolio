// Deploy as an owner-executed Apps Script web app. No database, no inbox access here.
function json_(body){return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON)}
function doGet(){return json_({ok:true,service:'portfolio-contact'})}
function doPost(e){
 try{
  var raw=e&&e.postData&&e.postData.contents||'';
  if(raw.length>18000)return json_({ok:false,message:'Invalid message.'});
  var p=JSON.parse(raw),props=PropertiesService.getScriptProperties();
  var recipient=props.getProperty('OWNER_EMAIL'),secret=props.getProperty('TURNSTILE_SECRET');
  if(!recipient||!secret)return json_({ok:false,message:'Direct delivery unavailable.'});
  var read=function(k,n){return typeof p[k]==='string'&&p[k].length<=n?p[k].trim():''};
  var name=read('name',100),email=read('email',200),organization=read('organization',120),type=read('inquiryType',160),message=read('message',1500),token=read('captcha',2048);
  if(!name||!email||!message||!type||!token||!/^([^\s@]+)@([^\s@]+)\.([^\s@]+)$/.test(email)||/[\r\n]/.test(email+name+type))return json_({ok:false,message:'Invalid message fields.'});
  var check=JSON.parse(UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'post',payload:{secret:secret,response:token},muteHttpExceptions:true}).getContentText());
  if(check.success!==true||check.hostname!=='rakatashraf.github.io'||check.action!=='portfolio-contact')return json_({ok:false,message:'Anti-spam verification failed.'});
  var lock=LockService.getScriptLock();if(!lock.tryLock(5000))return json_({ok:false,message:'Delivery busy. Try again.'});
  try{
   var day=Utilities.formatDate(new Date(),'UTC','yyyy-MM-dd'),key='daily-count',last=props.getProperty('daily-date'),count=last===day?Number(props.getProperty(key)||0):0;
   if(count>=30||MailApp.getRemainingDailyQuota()<1)return json_({ok:false,message:'Daily delivery limit reached. Please email directly.'});
   // Reserve before sending, fail closed; counters contain no visitor information.
   props.setProperties({'daily-date':day,'daily-count':String(count+1)});
  }finally{lock.releaseLock()}
  MailApp.sendEmail({to:recipient,replyTo:email,subject:'[Portfolio inquiry] '+type+' — '+name,body:'Name: '+name+'\nEmail: '+email+'\nOrganization: '+organization+'\nInquiry: '+type+'\n\n'+message,name:'Portfolio contact'});
  return json_({ok:true});
 }catch(err){return json_({ok:false,message:'Delivery could not be confirmed.'})}
}
