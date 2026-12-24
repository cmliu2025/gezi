/* 鸽子网盘 · 在线接口 2026.12.24.11 | 致谢：Quark.简 (@LoyDgIk)、GeZi-downloader (AGPL-3.0)、迅雷海阔规则 zhao */
var W="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ";
var C={
quark:{n:"夸克",api:"https://drive-pc.quark.cn",pr:"ucpro",ref:"https://pan.quark.cn/",
ua:W+"quark-cloud-drive/3.14.2 Chrome/112.0.5615.165 Electron/24.1.3.8 Safari/537.36 Channel/pckk_other_ch"},
uc:{n:"UC",api:"https://pc-api.uc.cn",pr:"UCBrowser",ref:"https://drive.uc.cn/",
ua:W+"uc-cloud-drive/2.5.20 Chrome/100.0.4896.160 Electron/18.3.5.4-b478491100 Safari/537.36 Channel/ucpan_other_ch"},
xunlei:{n:"迅雷"}
};
var MUA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/100.0.4896.58 UCBrowser/16.5.8.1309 Mobile Safari/537.36";
function ck(k){return getItem("ck_"+k,"");}
function isLogin(k){
if(k=="xunlei")return xlIsLogin();
return ck(k).length>20;
}
function setCk(k,v){setItem("ck_"+k,String(v||"").replace(/\s*;\s*/g,"; ").trim());setItem("ckt_"+k,"0");clearMyVar("cap_"+k);}
function logout(k){
if(k=="xunlei")return xlLogout();
clearItem("ck_"+k);clearItem("ckt_"+k);clearMyVar("cap_"+k);
}
function mergeCk(k,sc){
if(!sc)return;
sc=Array.isArray(sc)?sc:[sc];
var m={},ch=false;
ck(k).split(/;\s*/).forEach(x=>{var i=x.indexOf("=");if(i>0)m[x.slice(0,i)]=x.slice(i+1);});
sc.forEach(v=>{var p=String(v).split(";")[0],i=p.indexOf("=");if(i>0){m[p.slice(0,i).trim()]=p.slice(i+1);ch=true;}});
if(ch)setItem("ck_"+k,Object.keys(m).map(n=>n+"="+m[n]).join("; "));
}
function req(k,path,q,body){
var c=C[k];
var url=c.api+path+"?pr="+c.pr+"&fr=pc"+(q?"&"+q:"");
var o={headers:{"User-Agent":c.ua,"Referer":c.ref,"Origin":c.ref.slice(0,-1),"Cookie":ck(k),
"Content-Type":"application/json;charset=UTF-8"},method:body?"POST":"GET",withHeaders:true};
if(body)o.body=JSON.stringify(body);
var r=JSON.parse(fetch(url,o)),b;
mergeCk(k,r.headers&&(r.headers["set-cookie"]||r.headers["Set-Cookie"]));
try{b=JSON.parse(r.body);}catch(e){throw new Error("网络错误 HTTP "+r.statusCode);}
if((b.code !=null&&b.code !==0)||(b.status !=null&&b.status !=200)){
var e=new Error(b.message||("错误码 "+b.code));e.code=b.code;throw e;
}
return b.data;
}
function keep(k){
var c=ck(k);
if(!/__pus=/.test(c)||Date.now()- parseInt(getItem("ckt_"+k,"0"))<3600000)return;
setItem("ckt_"+k,String(Date.now()));
try{
var r=JSON.parse(fetch(C[k].api+"/1/clouddrive/config?pr="+C[k].pr+"&fr=pc",{withHeaders:true,
headers:{"User-Agent":C[k].ua,"Referer":C[k].ref,"Cookie":c.split(/;\s*/).filter(x=>!/^__puus=/.test(x)).join("; ")}}));
mergeCk(k,r.headers&&r.headers["set-cookie"]);
}catch(e){}
}
function check(k){
if(k=="xunlei")return xlCheck();
try{req(k,"/1/clouddrive/member","fetch_subscribe=true");return true;}catch(e){log(C[k].n+"登录校验失败："+e.message);return false;}
}
function cap(k){
if(k=="xunlei")return xlCap();
var v=getMyVar("cap_"+k,"");
if(v)return v;
try{var d=req(k,"/1/clouddrive/member","fetch_subscribe=true");v=fmt(d.use_capacity||0)+" / "+fmt(d.total_capacity||0);}
catch(e){v=/require login|未登录|登录/i.test(e.message)?"登录已过期":"容量获取失败";}
putMyVar("cap_"+k,v);return v;
}
function fmt(n){var u=["B","K","M","G","T"],i=0;while(n>=1024&&i<4){n /=1024;i++;}return n.toFixed(i?1:0)+u[i];}
function parse(s){
s=String(s||"");
var xl=s.match(/pan\.xunlei\.com\/s\/([A-Za-z0-9_-]{10,})/);
if(xl){
var m1=s.match(/[?&]pwd=([A-Za-z0-9]{4})/i);
var m2=s.match(/(?:提取码|密码|pwd|passcode)[:：=\s]*([A-Za-z0-9]{4})/i);
var code1="";
if(m1){code1=m1[1];}else if(m2){code1=m2[1];}
return{k:"xunlei",sid:xl[1],pwd:code1,magnet:""};
}
if(/(magnet:|ed2k:|bt:|ftp:|\.torrent)/i.test(s)){
var mm=s.match(/(magnet:\S+|ed2k:\S+|bt:\S+|ftp:\S+|\S+\.torrent\S*)/i);
return{k:"xunlei",sid:"",pwd:"",magnet:mm[0]};
}
var m=s.match(/(pan\.quark\.cn|drive\.uc\.cn)\/s\/([A-Za-z0-9]+)/);
if(!m)return null;
var p=s.match(/(?:提取码|密码|pwd|passcode)[:：=\s]*([A-Za-z0-9]{4})/i);
return{k:m[1]=="drive.uc.cn"?"uc":"quark",sid:m[2],pwd:p?p[1]:"",magnet:""};
}
function stoken(k,sid,pwd){keep(k);return req(k,"/1/clouddrive/share/sharepage/token","",{pwd_id:sid,passcode:pwd||""}).stoken;}
function listSelf(k,fid,pg,sort){
if(k=="xunlei")return xlListSelf(fid,pg);
keep(k);
return req(k,"/1/clouddrive/file/sort","uc_param_str=&pdir_fid="+fid+"&_page="+pg+"&_size=50&_fetch_total=1&_fetch_sub_dirs=0&_sort=file_type:asc,"+sort).list||[];
}
function listShare(k,sid,st,fid,pg,sort){
if(k=="xunlei")return xlListShare(sid,st,fid,pg);
var q="pwd_id="+sid+"&stoken="+encodeURIComponent(st)+"&pdir_fid="+fid+"&force=0&_page="+pg+
"&_size=50&_fetch_banner=0&_fetch_share=1&_fetch_total=1&_sort=file_type:asc,"+sort;
try{return req(k,"/1/clouddrive/share/sharepage/detail",q);}
catch(e){
if(k !="uc"||/stoken|提取码|过期|不存在|取消/.test(e.message))throw e;
return req(k,"/1/clouddrive/share/sharepage/v2/detail",q,{pwd_id:sid,stoken:st,pdir_fid:fid,force:"0",_page:pg,_size:50,_fetch_share:"1",_fetch_total:"1",_sort:"file_type:asc,"+sort});
}
}
function dl(k,fid,sh){
var body=sh?{fids:[fid],fids_token:[sh.tk],pwd_id:sh.sid,stoken:sh.st}:{fids:[fid]};
var qs=["uc_param_str=","uc_param_str=&entry=ft","uc_param_str=&fr=android"],err;
for(var i=0;i<qs.length;i++){
try{var d=req(k,"/1/clouddrive/file/download",qs[i],body),it=d&&(d[0]||(d.list||[])[0]);if(it&&it.download_url)return it.download_url;}
catch(e){err=e;}
}
throw err||new Error("未取到直链");
}
function saveTmp(o){
var dir=req(o.k,"/1/clouddrive/share/sharepage/dir","aver=1").dir;
var t=req(o.k,"/1/clouddrive/share/sharepage/save","",{fid_list:[o.fid],fid_token_list:[o.tk],to_pdir_fid:dir.fid,pwd_id:o.sid,stoken:o.st,pdir_fid:dir.pdir_fid}).task_id;
for(var i=0;i<10;i++){
java.lang.Thread.sleep(300 *(i+1));
try{var r=req(o.k,"/1/clouddrive/task","task_id="+t+"&retry_index="+i);if(r.status==2){java.lang.Thread.sleep(800);return r.save_as.save_as_top_fids[0];}}catch(e){}
}
throw new Error("转存超时");
}
function delTmp(k,fid){try{req(k,"/1/clouddrive/file/delete","",{action_type:2,filelist:[fid],exclude_fids:[]});}catch(e){}}
function play(o){
if(o.k=="xunlei")return xlPlay(o);
var k=o.k,share=!!o.sid;
if(!isLogin(k))return "toast://请先登录"+C[k].n;
var pm=getItem("playMode_"+k,getItem("playMode","转码"));
var cache=storage0.getMyVar("pc",{}),key=k+o.fid+pm;
if(cache[key]&&Date.now()- cache[key].t<600000)return cache[key].v;
keep(k);
var cat=o.cat,tmp=null,url,v;
var ph={"Referer":C[k].ref,"cookie":ck(k),"User-Agent":MUA};
try{
if(cat=="video"&&pm=="转码"){
var f=share?(tmp=saveTmp(o)):o.fid;
var r=req(k,"/1/clouddrive/file/v2/play","",{fid:f,resolutions:"normal,low,high,super,2k,4k",supports:"fmp4,m3u8"});
var pl={names:[],urls:[],headers:[]},vh=Object.assign({},ph,{"cookie":ck(k),"User-Agent":"LogStatistic"});
(r.video_list||[]).filter(x=>x.accessable).forEach(x=>{pl.names.push(x.resolution);pl.urls.push(x.video_info.url+"#isVideo=true#");pl.headers.push(vh);});
if(!pl.urls.length)throw new Error("该视频暂无转码清晰度，请切换为原画");
v=JSON.stringify(pl);
}else{
if(!share)url=dl(k,o.fid);
else{
try{url=dl(k,o.fid,o);}
catch(e){
if(/stoken|过期/i.test(e.message)){o.st=stoken(k,o.sid,o.pwd);try{url=dl(k,o.fid,o);}catch(e2){}}
if(!url){log("免转存失败，改用转存："+e.message);tmp=saveTmp(o);url=dl(k,tmp);}
}
}
ph.cookie=ck(k);
if(cat=="video"){
var cu={"User-Agent":C[k].ua,"Referer":C[k].ref,"Cookie":ck(k)};
var hs=";{"+Object.keys(cu).map(x=>x+"@"+String(cu[x]).replace(/;/g,"；；")).join("&&")+"}";
v=JSON.stringify({names:["原画"],
urls:[url+hs+"#isVideo=true#"],headers:[cu]});
}
else if(cat=="audio")v=JSON.stringify({names:["音频"],urls:[url+"#isMusic=true#"],headers:[ph],lyric:""});
else if(cat=="image")v=$(url,ph).image();
else{
var dh=Object.assign({},ph,{"User-Agent":C[k].ua});
v="download://"+url+";{"+Object.keys(dh).map(x=>x+"@"+String(dh[x]).replace(/;/g,"；；")).join("&&")+"}";
}
}
}catch(e){
if(/require login|未登录|登录|invalid/i.test(e.message)&&!/stoken/i.test(e.message))return "toast://"+C[k].n+"登录已过期，请重新登录";
return "toast://"+e.message;
}finally{if(tmp)delTmp(k,tmp);}
if(cat !="image"&&!tmp){cache[key]={t:Date.now(),v:v};storage0.putMyVar("pc",cache);}
return v;
}
function op(k,path,body){keep(k);return req(k,path,"uc_param_str=",body);}
function mkdir(k,p,n){
if(k=="xunlei")return xlMkdir(p,n);
return op(k,"/1/clouddrive/file",{pdir_fid:p,file_name:n,dir_path:"",dir_init_lock:false});
}
function gzRename(k,fid,n){
if(k=="xunlei")return xlRename(fid,n);
return op(k,"/1/clouddrive/file/rename",{fid:fid,file_name:n});
}
function gzDel(k,fids){
if(k=="xunlei")return xlDel(fids);
return op(k,"/1/clouddrive/file/delete",{action_type:2,filelist:fids,exclude_fids:[]});
}
function gzMove(k,fids,to){
if(k=="xunlei")return xlMove(fids,to);
return op(k,"/1/clouddrive/file/move",{action_type:1,to_pdir_fid:to,filelist:fids,exclude_fids:[]});
}
function waitTask(k,t){
for(var i=0;i<30;i++){
java.lang.Thread.sleep(i<5?500:1500);
var r;
try{r=req(k,"/1/clouddrive/task","uc_param_str=&task_id="+t+"&retry_index="+i);}catch(e){continue;}
if(r.status==2)return r;
if(r.failed_code||r.status<0)throw new Error(r.message||(r.failed_code==32003?"网盘容量不足":"转存失败 "+r.failed_code));
}
throw new Error("转存超时，可稍后到网盘查看");
}
function saveShare(k,sid,pwd,to,items){
if(k=="xunlei")return xlSaveShare(sid,pwd,to,items);
var st=stoken(k,sid,pwd);
if(!items){
items=[];
for(var p=1;p<=20;p++){
var l=listShare(k,sid,st,"0",p,"file_name:asc").list||[];
l.forEach(f=>items.push({fid:f.fid,tk:f.share_fid_token}));
if(l.length<50)break;
}
}
if(!items.length)throw new Error("分享里没有文件");
var t=req(k,"/1/clouddrive/share/sharepage/save","uc_param_str=",{fid_list:items.map(x=>x.fid),fid_token_list:items.map(x=>x.tk),
to_pdir_fid:to||"0",pwd_id:sid,stoken:st,pdir_fid:"0",scene:"link"}).task_id;
waitTask(k,t);
return items.length;
}
function recList(k,pg){
if(k=="xunlei")return [];
keep(k);return req(k,"/1/clouddrive/file/recycle/list","uc_param_str=&_page="+pg+"&_size=50").list||[];
}
function recRestore(k,rids){
keep(k);
var body={select_mode:2,record_list:rids};
try{
return req(k,"/1/clouddrive/file/recycle/restore","uc_param_str=",body);
}catch(e){
log("recRestore 异常详情："+(e&&e.stack?e.stack:String(e))+" | code="+(e&&e.code));
throw new Error((e&&e.message)?e.message:("恢复请求异常，错误码 "+(e&&e.code!=null?e.code:"未知")));
}
}
function recRemove(k,rids){
keep(k);
var body={select_mode:2,record_list:rids};
try{
return req(k,"/1/clouddrive/file/recycle/remove","uc_param_str=",body);
}catch(e){
log("recRemove 异常详情："+(e&&e.stack?e.stack:String(e))+" | code="+(e&&e.code));
throw new Error((e&&e.message)?e.message:("删除请求异常，错误码 "+(e&&e.code!=null?e.code:"未知")));
}
}
function uuid(){return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{var r=Math.random()* 16|0;return(c=="x"?r:(r&3|8)).toString(16);});}
function qr(){
try{
var b={request_id:uuid(),client_id:"532",v:"1.2"};
var tk=JSON.parse(fetch(buildUrl("https://uop.quark.cn/cas/ajax/getTokenForQrcodeLogin",b))).data.members.token;
createQRCode("https://su.quark.cn/4_eMHBJ?token"+"="+tk+"&client_id=532&ssb=weblogin&uc_param_str=&uc_biz_str=S%3Acustom%7COPT%3ASAREA%400%7COPT%3AIMMERSIVE%401%7COPT%3ABACK_BTN_STYLE%400",false);
var st="",ec=0;
for(var i=0;i<30&&!st;i++){
java.lang.Thread.sleep(2000);
try{
var r=JSON.parse(fetch(buildUrl("https://uop.quark.cn/cas/ajax/getServiceTicketByQrcodeToken",{request_id:uuid(),client_id:"532",v:"1.2",token:tk})));
if(r.status==2000000)st=r.data.members.service_ticket;
else if(r.status==50004002||r.status==50004003)return "toast://二维码已过期，请重新扫码";
}catch(e){if(++ec>=5)return "toast://查询扫码状态出错";}
}
if(!st)return "toast://扫码超时";
var res=JSON.parse(fetch("https://pan.quark.cn/account/info?st="+st+"&lw=scan",{withHeaders:true}));
if(!JSON.parse(res.body).success)return "toast://登录验证失败";
var sc=res.headers["set-cookie"]||[];
setCk("quark",(Array.isArray(sc)?sc:[sc]).map(c=>String(c).split(";")[0]).join("; "));
refreshPage(false);
return "toast://夸克登录成功";
}catch(e){return "toast://登录失败："+e;}
}

/* ================= 迅雷网盘 ================= */
var XL_CID="Xp6vsxz_7IYVw2BB",XL_SEC="Xp6vsy4tN9toTVdMSpomVdXpRmES",XL_DID="b71a923eb0e2239842599a3c016b4098";
function xlHeader(){
return{"User-Agent":"Android","x-device-id":XL_DID,"authorization":getItem("xl_auth",""),"x-captcha-token":getMyVar("xl_captcha","")};
}
function xlReq1(url){
var h=JSON.parse(fetch(url,{headers:xlHeader(),method:"GET"}));
if(h.error_description=="帐号认证失败，请重新登录"){xlSignin();h=JSON.parse(fetch(url,{headers:xlHeader(),method:"GET"}));}
if(h.error_description=="验证码无效"){xlCaptcha();h=JSON.parse(fetch(url,{headers:xlHeader(),method:"GET"}));}
return h;
}
function xlReq2(url,body,header,method){
var h=header||xlHeader();
var m=method||"POST";
var r=JSON.parse(fetch(url,{headers:h,body:JSON.stringify(body),method:m}));
if(r.error=="captcha_invalid"||r.error_description=="验证码无效"){xlCaptcha();r=JSON.parse(fetch(url,{headers:xlHeader(),body:JSON.stringify(body),method:"POST"}));}
return r;
}
function xlIsLogin(){return getItem("xl_auth","").length>10;}
function xlLogout(){["xl_mobile","xl_pass","xl_session","xl_uid","xl_auth","xl_refresh"].forEach(k=>clearItem(k));clearMyVar("xl_captcha");}
function xlSendsms(mobile){
var body={protocolVersion:"301",sequenceNo:"1000001",platformVersion:"10",isCompressed:"0",appid:"40",
clientVersion:"8.03.0.9067",peerID:"c9b076a446517969dff638cd37fa9ff1",appName:"ANDROID-com.xunlei.downloadprovider",
sdkVersion:"231500",devicesign:"div101."+XL_DID+"612f6cf6d6e9fd1925845ec59285716c",netWorkType:"2G",providerName:"NONE",
deviceModel:"22021211RC",deviceName:"Xiaomi_22021211Rc",OSVersion:"12",creditkey:"",hl:"zh-CN",mobile:mobile,register:"0"};
var r=JSON.parse(fetch("https://xluser-ssl.xunlei.com/xluser.core.login/v3/sendsms",{method:"POST",body:JSON.stringify(body)}));
if(r.errorCode=="0"){putMyVar("xl_creditkey",r.creditkey);putMyVar("xl_deviceid",r.deviceid);putMyVar("xl_token",r.token);return true;}
throw new Error(r.errorDesc||"验证码发送失败");
}
function xlSmsLogin(mobile,code){
var body={protocolVersion:"301",sequenceNo:"1000002",platformVersion:"10",isCompressed:"0",appid:"40",
clientVersion:"8.03.0.9067",peerID:"c9b076a446517969dff638cd37fa9ff1",appName:"ANDROID-com.xunlei.downloadprovider",
sdkVersion:"231500",devicesign:getMyVar("xl_deviceid"),netWorkType:"2G",providerName:"NONE",deviceModel:"22021211RC",
deviceName:"Xiaomi_22021211Rc",OSVersion:"12",creditkey:getMyVar("xl_creditkey"),hl:"zh-CN",mobile:mobile,smsCode:code,
token:getMyVar("xl_token"),register:"0"};
var r=JSON.parse(fetch("https://xluser-ssl.xunlei.com/xluser.core.login/v3/smslogin",{method:"POST",body:JSON.stringify(body)}));
if(r.errorCode=="0"){setItem("xl_session",r.sessionID);setItem("xl_uid",r.userID);setItem("xl_mobile",mobile);xlSignin();return true;}
throw new Error(r.errorDesc||"登录失败");
}
function xlPwdLogin(user,pass){
var body={protocolVersion:"301",sequenceNo:"1000001",platformVersion:"10",isCompressed:"0",appid:"40",
clientVersion:"8.03.0.9067",peerID:"c9b076a446517969dff638cd37fa9ff1",appName:"ANDROID-com.xunlei.downloadprovider",
sdkVersion:"231500",devicesign:"div101."+XL_DID+"612f6cf6d6e9fd1925845ec59285716c",netWorkType:"2G",providerName:"NONE",
deviceModel:"22021211RC",deviceName:"Xiaomi_22021211Rc",OSVersion:"12",creditkey:"",hl:"zh-CN",userName:user,
passWord:pass,verifyKey:"",verifyCode:"",isMd5Pwd:"0"};
var r=JSON.parse(fetch("https://xluser-ssl.xunlei.com/xluser.core.login/v3/login",{method:"POST",body:JSON.stringify(body)}));
if(r.errorCode=="0"){setItem("xl_session",r.sessionID);setItem("xl_uid",r.userID);setItem("xl_mobile",user);xlSignin();return true;}
throw new Error(r.errorDesc||"登录失败");
}
function xlSignin(){
var body={client_id:XL_CID,client_secret:XL_SEC,provider:"access_end_point_token",signin_token:getItem("xl_session")};
var r=JSON.parse(fetch("https://xluser-ssl.xunlei.com/v1/auth/signin/token?client_id="+XL_CID,{method:"POST",body:JSON.stringify(body)}));
setItem("xl_auth",r.token_type+" "+r.access_token);setItem("xl_refresh",r.refresh_token);setItem("xl_uid",r.user_id);
}
function xlAccessToken(){
var body={client_id:XL_CID,client_secret:XL_SEC,grant_type:"refresh_token",refresh_token:getItem("xl_refresh")};
var r=JSON.parse(fetch("https://xluser-ssl.xunlei.com/v1/auth/token?client_id="+XL_CID,{method:"POST",body:JSON.stringify(body)}));
setItem("xl_auth",r.token_type+" "+r.access_token);setItem("xl_uid",r.user_id);
}
function xlCaptcha(){
var body={action:"GET:/drive/v1/privilege/USER_SECURITY_TOKEN",captcha_token:"",client_id:XL_CID,device_id:XL_DID,
meta:{captcha_sign:"1.1d8c2a783601e45277b3b65177958324",user_id:getItem("xl_uid"),package_name:"com.xunlei.downloadprovider",
client_version:"8.03.0.9067",timestamp:"1745507049260"},redirect_uri:"xlaccsdk01://xunlei.com/callback?state=harbor"};
var r=JSON.parse(fetch("https://xluser-ssl.xunlei.com/v1/shield/captcha/init?client_id="+XL_CID,{method:"POST",body:JSON.stringify(body)}));
putMyVar("xl_captcha",r.captcha_token);
}
function xlCheck(){
try{var r=xlReq1("https://api-pan.xunlei.com/drive/v1/about?with_quotas=CREATE_OFFLINE_TASK_LIMIT");return !r.error_description;}
catch(e){return false;}
}
function xlCap(){
var v=getMyVar("cap_xunlei","");
if(v)return v;
try{
var r=xlReq1("https://api-pan.xunlei.com/drive/v1/about?with_quotas=CREATE_OFFLINE_TASK_LIMIT");
log("xlCap 返回："+JSON.stringify(r));
if(r.error_description)throw new Error(r.error_description);
v=fmt(Number(r.quota.usage))+" / "+fmt(Number(r.quota.limit));
putMyVar("cap_xunlei",v);
}catch(e){v=/认证|登录/i.test(e.message)?"登录已过期":"容量获取失败";}
return v;
}
function xlYunbo(name,url,fileIndex){
var body={kind:"drive#file",name:name,upload_type:"UPLOAD_TYPE_URL",url:{url:url,files:[fileIndex]},parent_id:""};
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/files",body);
if(r.error_description)throw new Error(r.error_description);
java.lang.Thread.sleep(1000);
var url2="https://api-pan.xunlei.com/drive/v1/tasks?type=offline&page_token=&filters="+encodeURIComponent(JSON.stringify({id:{in:r.task.id}}))+"&with=reference_resource";
var r2=xlReq1(url2);
return r2.tasks[0].file_id;
}
function xlActivity(){
try{
var h1={"User-Agent":"Android","x-device-id":"99d8a3167df79d0f40fcdc8623ed3266"};
var body1={action:"POST:/activity/v1/reward",captcha_token:"",client_id:XL_CID,device_id:"99d8a3167df79d0f40fcdc8623ed3266",
meta:{captcha_sign:"1.e2e60e5abbf66f6b21cd7855f13d70ad",user_id:getItem("xl_uid"),package_name:"com.xunlei.downloadprovider",
client_version:"7.49.0.8129",timestamp:"1746004601455"},redirect_uri:"xlaccsdk01://xunlei.com/callback?state=harbor"};
var r1=JSON.parse(fetch("https://xluser-ssl.xunlei.com/v1/shield/captcha/init?client_id="+XL_CID,{method:"POST",body:JSON.stringify(body1)}));
var h2={"User-Agent":"Android","x-device-id":"99d8a3167df79d0f40fcdc8623ed3266","authorization":getItem("xl_auth",""),"x-captcha-token":r1.captcha_token};
var body2={activity_id:"VMscyjVu-cpUNfirqXGW4wfa00",reward_count:1,params:{urck:"99d8a3167df79d0f40fcdc8623ed3266"}};
fetch("https://api-shoulei-ssl.xunlei.com/activity/v1/reward",{method:"POST",body:JSON.stringify(body2),headers:h2});
}catch(e){}
}
function xlListSelf(fid,pg){
var token=pg==1?"":getMyVar("xl_next_"+fid,"");
if(pg>1&&!token)return [];
var url="https://api-pan.xunlei.com/drive/v1/files?parent_id="+(fid=="0"?"":fid)+"&page_token="+encodeURIComponent(token)+
"&filters="+encodeURIComponent(JSON.stringify({trashed:{eq:false}}))+"&with=public_share_tag&with=task&with_audit=true&thumbnail_size=SIZE_LARGE";
var r=xlReq1(url);
if(r.error_description)throw new Error(r.error_description);
putMyVar("xl_next_"+fid,r.next_page_token||"");
return (r.files||[]).map(xlNorm);
}
function xlListShare(sid,st,fid,pg){
var token=pg==1?"":getMyVar("xl_snext_"+fid,"");
if(pg>1&&!token)return {list:[],share:{title:"",first_fid:"0"}};
var url="https://api-pan.xunlei.com/drive/v1/share/detail?share_id="+sid+"&parent_id="+(fid=="0"?"":fid)+
"&pass_code_token="+encodeURIComponent(st)+"&thumbnail_size=SIZE_SMALL&page_token="+encodeURIComponent(token);
var r=xlReq1(url);
if(r.error_description)throw new Error(r.error_description);
if(pg==1)putMyVar("xl_share_title",r.title||"");
putMyVar("xl_snext_"+fid,r.next_page_token||"");
return {list:(r.files||[]).map(xlNorm),share:{title:r.title||"",first_fid:"0"}};
}
function xlListMagnet(magnet){
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/resource/list",{urls:magnet});
if(r.error_description)throw new Error(r.error_description);
var list=r.list.resources;
var root=list[0];
var items=root.dir?root.dir.resources:list;
return {name:root.name,items:items.map(it=>({file_name:it.name,size:it.file_size,obj_category:xlCatFromMeta(it.meta),
dir:false,fid:"magnet:"+it.file_index,magnet:magnet,file_index:it.file_index,meta:it.meta}))};
}
function xlCatFromMeta(meta){
var mt=(meta&&meta.mime_type)||"";
if(mt.includes("video"))return "video";
if(mt.includes("audio"))return "audio";
if(mt.includes("image"))return "image";
return "doc";
}
function xlNorm(f){
return{fid:f.id,file_name:f.name,size:Number(f.size||0),updated_at:f.modified_time||f.created_time||"",
dir:(f.kind||"").includes("folder"),obj_category:xlCatFromMime(f.mime_type||""),share_fid_token:"",mime_type:f.mime_type||""};
}
function xlCatFromMime(mt){
if(mt.includes("video"))return "video";
if(mt.includes("audio"))return "audio";
if(mt.includes("image"))return "image";
return "doc";
}
function xlOpenShare(sid,pwd){
var url="https://api-pan.xunlei.com/drive/v1/share?share_id="+sid+"&pass_code="+(pwd||"")+"&thumbnail_size=SIZE_SMALL&params="+encodeURIComponent(JSON.stringify({origin:""}));
var r=xlReq1(url);
if(r.error_description)throw new Error(r.error_description);
return r.pass_code_token;
}
function xlRestoreOne(sid,st,fid){
var body={parent_id:"",specify_parent_id:true,share_id:sid,pass_code_token:st,file_ids:[fid],ancestor_ids:[]};
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/share/restore",body);
if(r.error_description)throw new Error(r.error_description);
java.lang.Thread.sleep(1000);
var r2=xlReq1('https://api-pan.xunlei.com/drive/v1/files?parent_id=&page_token=&filters='+encodeURIComponent(JSON.stringify({trashed:{eq:false}}))+'&with=public_share_tag&with=task&with_audit=true&thumbnail_size=SIZE_LARGE');
if(r2.error_description)throw new Error(r2.error_description);
return r2.files[0].id;
}
function xlSaveShare(sid,pwd,to,items){
var st=xlOpenShare(sid,pwd);
var fids=[];
if(items&&items.length)fids=items.map(x=>x.fid);
else{
for(var p=1;p<=20;p++){
var r=xlListShare(sid,st,"0",p);
r.list.forEach(f=>fids.push(f.fid));
if(r.list.length<50)break;
}
}
if(!fids.length)throw new Error("分享里没有文件");
var body={parent_id:to||"",specify_parent_id:!!to,share_id:sid,pass_code_token:st,file_ids:fids,ancestor_ids:[]};
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/share/restore",body);
if(r.error_description)throw new Error(r.error_description);
return fids.length;
}
function xlMkdir(pid,name){
var body={kind:"drive#folder",parent_id:pid=="0"?"":pid,name:name};
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/files",body);
if(r.error_description)throw new Error(r.error_description);
return r;
}
function xlRename(fid,name){
var body={name:name};
log("xlRename 请求：fid="+fid+" body="+JSON.stringify(body));
try{
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/files/"+fid,body,null,"PATCH");
log("xlRename 返回："+JSON.stringify(r));
if(r&&r.error_description)throw new Error(r.error_description);
return r;
}catch(e){
log("xlRename 异常："+(e&&e.stack?e.stack:String(e)));
throw new Error((e&&e.message)?e.message:"重命名请求异常");
}
}
function xlDel(fids){xlShanchu(fids);}
function xlShanchu(fids){
var body={ids:fids,space:""};
log("xlShanchu 请求：body="+JSON.stringify(body));
try{
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/files:batchDelete",body);
log("xlShanchu 返回："+JSON.stringify(r));
if(r&&r.error_description)throw new Error(r.error_description);
}catch(e){
log("xlShanchu 异常："+(e&&e.stack?e.stack:String(e)));
throw new Error((e&&e.message)?e.message:"删除请求异常");
}
}
function xlMove(fids,to){
var r=xlReq2("https://api-pan.xunlei.com/drive/v1/files:batchMove",{to:{parent_id:to=="0"?"":to},ids:fids});
if(r&&r.error_description)throw new Error(r.error_description);
}
function xlPlay(o){
if(!xlIsLogin())return "toast://请先登录迅雷";
var cache=storage0.getMyVar("pc",{}),key="xunlei"+(o.fid||(o.magnet+o.file_index));
if(cache[key]&&Date.now()- cache[key].t<600000)return cache[key].v;
var fid=o.fid,v;
try{
if(o.magnet){
xlActivity();
fid=xlYunbo(o.n,o.magnet,o.file_index);
}else if(o.sid){
fid=xlRestoreOne(o.sid,o.st,o.fid);
}
var url1="https://api-pan.xunlei.com/drive/v1/files/"+fid+"?_magic=2021&usage=PLAY&thumbnail_size=SIZE_LARGE&with=hdr10&with=subtitle_files&with=task&with=public_share_tag";
var r=xlReq1(url1);
if(r.error_description){
if(o.sid||o.magnet)xlShanchu([fid]);
throw new Error(r.error_description);
}
if(r.audit&&r.audit.title){
xlShanchu([fid]);
throw new Error(r.audit.title);
}
if(JSON.stringify(r.links)=="{}")throw new Error("暂无可播放/下载的直链");
var playUrl=r.links["application/octet-stream"].url;
var cat=o.cat||xlCatFromMime(r.mime_type||"");
if(o.sid||o.magnet)xlShanchu([fid]);
if(r.mime_type&&r.mime_type.includes("video")){
var names=["原始画质"],urls=[playUrl];
(r.medias||[]).forEach(it=>{if(it.link){names.push(it.media_name);urls.push(it.link.url);}});
log("迅雷清晰度列表："+JSON.stringify(names));
var pm=getItem("playMode_xunlei",getItem("playMode","转码"));
if(pm=="转码"&&names.length>1){
var idx=names.findIndex((nm,ni)=>ni>0&&nm&&nm.indexOf("高清")>=0);
if(idx>0){
var n0=names.splice(idx,1)[0],u0=urls.splice(idx,1)[0];
names.unshift(n0);urls.unshift(u0);
}
}
v=JSON.stringify({names:names,urls:urls})+"#isVideo=true#";
}else if(r.mime_type&&r.mime_type.includes("image")){
v=playUrl+"#.jpg";
}else if(r.mime_type&&r.mime_type.includes("audio")){
v=playUrl+"#isMusic=true#";
}else{
v="download://"+playUrl;
}
}catch(e){
if(/认证|登录/i.test(e.message))return "toast://迅雷登录已过期，请重新登录";
return "toast://"+e.message;
}
cache[key]={t:Date.now(),v:v};storage0.putMyVar("pc",cache);
return v;
}

var VER="2026.12.24.11";
$.exports={recList,recRestore,recRemove,mkdir,ren:gzRename,del:gzDel,mv:gzMove,saveShare,VER,W,C,ck,isLogin,check,setCk,logout,cap,fmt,parse,stoken,listSelf,listShare,play,qr,
xlSendsms,xlSmsLogin,xlPwdLogin,xlListMagnet,xlOpenShare};
