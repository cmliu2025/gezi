/* 鸽子网盘 · 在线接口 2026.12.24.14 | 致谢：Quark.简 (@LoyDgIk)、GeZi-downloader (AGPL-3.0)、迅雷海阔规则 zhao、百度海阔规则（云盘版zhao/网盘版） */
var W="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ";
var C={
quark:{n:"夸克",api:"https://drive-pc.quark.cn",pr:"ucpro",ref:"https://pan.quark.cn/",
ua:W+"quark-cloud-drive/3.14.2 Chrome/112.0.5615.165 Electron/24.1.3.8 Safari/537.36 Channel/pckk_other_ch"},
uc:{n:"UC",api:"https://pc-api.uc.cn",pr:"UCBrowser",ref:"https://drive.uc.cn/",
ua:W+"uc-cloud-drive/2.5.20 Chrome/100.0.4896.160 Electron/18.3.5.4-b478491100 Safari/537.36 Channel/ucpan_other_ch"},
xunlei:{n:"迅雷"}
};
var MUA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/100.0.4896.58 UCBrowser/16.5.8.1309 Mobile Safari/537.36";
function isLogin(k){
if(k=="xunlei")return xlIsLogin();
if(k=="baidu")return bdIsLogin();
return ck(k).length>20;
}
function ck(k){return getItem("ck_"+k,"");}
function setCk(k,v){setItem("ck_"+k,String(v||"").replace(/\s*;\s*/g,"; ").trim());setItem("ckt_"+k,"0");clearMyVar("cap_"+k);}
function logout(k){
if(k=="xunlei")return xlLogout();
if(k=="baidu")return bdLogout();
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
if(!/__puus=/.test(c)||Date.now()- parseInt(getItem("ckt_"+k,"0"))<3600000)return;
setItem("ckt_"+k,String(Date.now()));
try{
var r=JSON.parse(fetch(C[k].api+"/1/clouddrive/config?pr="+C[k].pr+"&fr=pc",{withHeaders:true,
headers:{"User-Agent":C[k].ua,"Referer":C[k].ref,"Cookie":c.split(/;\s*/).filter(x=>!/^__puus=/.test(x)).join("; ")}}));
mergeCk(k,r.headers&&r.headers["set-cookie"]);
}catch(e){}
}
function check(k){
if(k=="xunlei")return xlCheck();
if(k=="baidu")return bdCheck();
try{req(k,"/1/clouddrive/member","fetch_subscribe=true");return true;}catch(e){log(C[k].n+"登录校验失败："+e.message);return false;}
}
function cap(k){
if(k=="xunlei")return xlCap();
if(k=="baidu")return bdCap();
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
function listSelf(k,fid,pg,sort){
if(k=="xunlei")return xlListSelf(fid,pg);
if(k=="baidu")return bdListSelf(fid);
keep(k);
return req(k,"/1/clouddrive/file/sort","uc_param_str=&pdir_fid="+fid+"&_page="+pg+"&_size=50&_fetch_total=1&_fetch_sub_dirs=0&_sort=file_type:asc,"+sort).list||[];
}
function listShare(k,sid,st,fid,pg,sort){
if(k=="xunlei")return xlListShare(sid,st,fid,pg);
if(k=="baidu")return {list:bdListShare(sid,st,fid),share:{title:"",first_fid:"0"}};
var q="pwd_id="+sid+"&stoken="+encodeURIComponent(st)+"&pdir_fid="+fid+"&force=0&_page="+pg+
"&_size=50&_fetch_banner=0&_fetch_share=1&_fetch_total=1&_sort=file_type:asc,"+sort;
try{return req(k,"/1/clouddrive/share/sharepage/detail",q);}
catch(e){
if(k !="uc"||/stoken|提取码|过期|不存在|取消/.test(e.message))throw e;
return req(k,"/1/clouddrive/share/sharepage/v2/detail",q,{pwd_id:sid,stoken:st,pdir_fid:fid,force:"0",_page:pg,_size:50,_fetch_share:"1",_fetch_total:"1",_sort:"file_type:asc,"+sort});
}
}
/* 获取夸克/UC 分享的 stoken（提取码校验），sid=pwd_id，pwd=提取码 */
function stoken(k,sid,pwd){
var d=req(k,"/1/clouddrive/share/sharepage/token","",{pwd_id:sid,passcode:pwd||""});
if(!d||!d.stoken)throw new Error("提取码错误或分享已失效");
return d.stoken;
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
function play(o){
if(o.k=="xunlei")return xlPlay(o);
if(o.k=="baidu")return bdPlay(o);
var k=o.k,share=!!o.sid;
if(!isLogin(k))return "toast://请先登录"+C[k].n;
var pm=getItem("playMode","转码");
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
/* 删除盘内临时转存文件（播放/下载取完直链后清理），和 gzDel 等价，单独命名便于语义区分 */
function delTmp(k,fid){try{gzDel(k,[fid]);}catch(e){log(C[k].n+"清理临时转存文件失败："+e.message);}}
function op(k,path,body){keep(k);return req(k,path,"uc_param_str=",body);}
function mkdir(k,p,n){
if(k=="baidu")return bdMkdir(p,n);
return op(k,"/1/clouddrive/file",{pdir_fid:p,file_name:n,dir_path:"",dir_init_lock:false});
}
function gzRename(k,fid,n){
if(k=="baidu")return bdRename(fid,n);
return op(k,"/1/clouddrive/file/rename",{fid:fid,file_name:n});
}
function gzDel(k,fids){
if(k=="baidu")return bdDelBatch(fids);
return op(k,"/1/clouddrive/file/delete",{action_type:2,filelist:fids,exclude_fids:[]});
}
function gzMove(k,fids,to){
if(k=="baidu")return bdMove(fids,to);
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
if(k=="baidu")return bdRecList(pg);
keep(k);return req(k,"/1/clouddrive/file/recycle/list","uc_param_str=&_page="+pg+"&_size=50").list||[];
}
function recRestore(k,rids){
if(k=="baidu")return bdRecRestore(rids);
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
if(k=="baidu")return bdRecRemove(rids);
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

/* 删除迅雷临时文件（磁力点播/盘外分享文件取完直链后清理，避免堆积在"我的迅雷"根目录） */
function xlShanchu(fids){
try{
var h={"User-Agent":"Android","x-device-id":XL_DID,"authorization":getItem("xl_auth",""),"x-captcha-token":getMyVar("xl_captcha","")};
var r=JSON.parse(fetch("https://api-pan.xunlei.com/drive/v1/files:batchDelete",{headers:h,method:"POST",body:JSON.stringify({ids:fids,space:""})}));
if(r&&(r.error=="captcha_invalid"||r.error_description=="验证码无效")){xlCaptcha();h["x-captcha-token"]=getMyVar("xl_captcha","");
fetch("https://api-pan.xunlei.com/drive/v1/files:batchDelete",{headers:h,method:"POST",body:JSON.stringify({ids:fids,space:""})});}
}catch(e){log("迅雷清理临时文件失败："+e.message);}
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


/* ================= 百度网盘 ================= */
var PC_UA_B="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
var TV_UA_B="netdisk;1.4.2;22021211RC;android-android;12;JSbridge4.4.0;jointBridge;1.1.0;";
var DL_UA_B="netdisk;P2SP;2.2.91.136;netdisk;11.30.2;22021211RC;android-android;12;JSbridge4.4.0;jointBridge;1.1.0;";
function bck(){return getItem("baidu_cookie","");}
function bdIsLogin(){return bck().length>20;}
function bdLogout(){clearItem("baidu_cookie");clearMyVar("cap_baidu");}
function bget(url,header){
var h=header||{"User-Agent":PC_UA_B,"Cookie":bck()};
return JSON.parse(fetch(url,{headers:h,method:"GET"}));
}
function bpost(url,body,header){
var h=header||{"User-Agent":"Android","Cookie":bck()};
return JSON.parse(fetch(url,{headers:h,body:body,method:"POST"}));
}
function bdCheck(){
try{var r=bget("https://pan.baidu.com/api/list?clienttype=0&app_id=250528&web=1&order=time&desc=null&dir="+encodeURIComponent("/")+"&num=1&page=1&limit=1");return r.errno===0;}
catch(e){log("百度登录校验失败："+e.message);return false;}
}
function bdCap(){
var v=getMyVar("cap_baidu","");
if(v)return v;
try{
var r=bget("https://pan.baidu.com/api/quota?checkexpire=1&checkfree=1");
if(r.errno!==0)throw new Error("errno "+r.errno);
v=fmt(Number(r.used||0))+" / "+fmt(Number(r.total||0));
putMyVar("cap_baidu",v);
}catch(e){v=/-6|\-9|expire/i.test(String(e.message))?"登录已过期":"容量获取失败";}
return v;
}
/* 盘内文件列表（dir 为空或 "0" 时表示根目录，和夸克/UC/迅雷的 fid="0" 约定保持一致） */
function bdListSelf(dir){
bdKeep();
var p=(!dir||dir=="0")?"/":dir;
var r=bget("https://pan.baidu.com/api/list?clienttype=0&app_id=250528&web=1&order=name&desc=0&dir="+encodeURIComponent(p)+"&num=200&page=1");
if(r.errno!==0)throw new Error("errno "+r.errno);
return (r.list||[]).map(bdNorm);
}
/* 统一字段：和夸克/UC/迅雷的 list 项对齐，方便上层子页面用同一套渲染逻辑 */
function bdNorm(f){
return{fid:f.path,file_name:f.server_filename,size:Number(f.size||0),updated_at:f.server_mtime?String(f.server_mtime)+"000":"",
dir:f.isdir==1,obj_category:catOf(f.server_filename),share_fid_token:"",fs_id:f.fs_id,path:f.path};
}
/* 分享链接解析：拿到第一页信息 + jsToken/bdstoken/uk/shareid/randsk，供盘外列表与播放使用 */
function parseShare(url){
var html11=fetch(url,{headers:{"Cookie":"#noCookie#"},method:"HEAD",onlyHeaders:true});
var url11=JSON.parse(html11).url;
var surl=url11.split("?surl=")[1].split("&pwd=")[0];
var pwd=url11.split("&pwd=")[1]||"";
var html21=fetch("https://pan.baidu.com/share/verify?surl="+surl,{headers:{"Referer":url11},body:"pwd="+pwd+"&vcode=&vcode_str=",method:"POST"});
var randsk=JSON.parse(html21).randsk;
var html31=fetch(url,{headers:{"Cookie":bck()+"; BDCLND="+randsk,"User-Agent":PC_UA_B},method:"GET",redirect:false});
var html32=html31.match(/locals\.mset\((.*)\)/)[1];
var html33=JSON.parse(html32);
var fileList=html33.file_list;
if(!fileList||!fileList.length)throw new Error("分享内容为空或链接已失效");
var jsToken="";
try{jsToken=html31.split("jsToken%20%3D%20a%7D%3Bfn%28%22")[1].split("%22%29'))")[0];}catch(e){}
return{url:url,uk:html33.share_uk,shareid:html33.shareid,randsk:randsk,jsToken:jsToken,bdstoken:html33.bdstoken,
isdir:fileList[0].isdir,fsId:fileList[0].fs_id,path:fileList[0].path,fileList:fileList,title:fileList[0].server_filename};
}
/* 分享子目录列表 */
function bdListShare(uk,shareid,randsk,dir){
var r=bget("https://pan.baidu.com/share/list?uk="+uk+"&shareid="+shareid+"&dir="+encodeURIComponent(dir),{"Cookie":"BDCLND="+randsk,"User-Agent":PC_UA_B});
if(r.errno!==0)throw new Error("errno "+(r.errno!=null?r.errno:"?"));
return (r.list||[]).map(bdNorm);
}
/* 转存分享文件到网盘指定目录（to 为空则用用户设置的转存目录，默认 /我的资源/）；
   items 不传时自动递归遍历整个分享目录，支持"全部转存" */
function bdSaveShare(uk,shareid,randsk,to,items){
var dest=to||getItem("saveDir_baidu","/我的资源/");
var fsids;
if(items&&items.length)fsids=items.map(x=>x.fs_id);
else{
fsids=[];
var stack=[""];
while(stack.length){
var d=stack.shift();
var l=bdListShare(uk,shareid,randsk,d);
l.forEach(f=>{if(f.dir)stack.push(f.path);else fsids.push(f.fs_id);});
}
}
if(!fsids.length)throw new Error("分享里没有文件");
var r=bpost("https://pan.baidu.com/share/transfer",
"shareid="+shareid+"&from="+uk+"&ondup=newcopy&path="+encodeURIComponent(dest)+"&fsidlist=["+fsids.join(",")+"]",
{"User-Agent":"Android","Referer":"https://pan.baidu.com","Cookie":bck()+"; BDCLND="+randsk});
if(r.errno!=="0"&&r.errno!==0)throw new Error(r.show_msg||("errno "+r.errno));
return fsids.length;
}
/* 删除（文件/文件夹统一走此接口，移到网盘自带回收站） */
function bdDel(path){
var r=bpost("https://pan.baidu.com/api/filemanager?opera=delete&async=2&clienttype=1",'filelist=["'+encodeURIComponent(path)+'"]');
if(r.errno!=="0"&&r.errno!==0)throw new Error("errno "+r.errno);
}
/* 批量删除 */
function bdDelBatch(paths){
var r=bpost("https://pan.baidu.com/api/filemanager?opera=delete&async=2&clienttype=1",
'filelist=['+paths.map(p=>'"'+encodeURIComponent(p)+'"').join(",")+']');
if(r.errno!=="0"&&r.errno!==0)throw new Error("errno "+r.errno);
}
/* 移动（剪切粘贴）：to 为目标目录绝对路径 */
function bdMove(paths,to){
var list=paths.map(p=>({path:p,dest:to,newname:p.split("/").pop()}));
var r=bpost("https://pan.baidu.com/api/filemanager?opera=move&async=2&clienttype=1",
"filelist="+encodeURIComponent(JSON.stringify(list)));
if(r.errno!=="0"&&r.errno!==0)throw new Error("errno "+r.errno);
}
/* 新建文件夹：dir 为父目录绝对路径，n 为新文件夹名 */
function bdMkdir(dir,n){
var p=(dir=="/"?"":dir)+"/"+n;
var r=bpost("https://pan.baidu.com/api/create?clienttype=1",
"path="+encodeURIComponent(p)+"&isdir=1&block_list=[]");
if(r.errno!=="0"&&r.errno!==0)throw new Error(r.show_msg||("errno "+r.errno));
return r;
}
/* 重命名：提交后轮询 taskquery 确认真正完成（网盘版的稳妥写法） */
function bdRename(path,newname){
var r=bpost("https://pan.baidu.com/api/filemanager?opera=rename&clienttype=1",
'filelist=[{"path":"'+encodeURIComponent(path)+'","newname":"'+newname+'"}]&async=2');
var taskid=r.taskid;
if(!taskid)throw new Error("未取到任务号");
var r2=bpost("https://pan.baidu.com/api/taskquery?taskid="+taskid+"&clienttype=1","");
if(r2.errno!=="0"&&r2.errno!==0)throw new Error("errno "+r2.errno);
}
/* 回收站列表 */
function bdRecList(pg){
var r=bget("https://pan.baidu.com/api/recycle/list?clienttype=0&app_id=250528&web=1&num=200&page="+pg);
if(r.errno!==0)throw new Error("errno "+r.errno);
return (r.list||[]).map(f=>Object.assign(bdNorm(f),{fs_id:f.fs_id}));
}
/* 回收站还原 */
function bdRecRestore(fsIds){
var r=bpost("https://pan.baidu.com/api/recycle/restore?clienttype=1","fsidlist=["+fsIds.join(",")+"]&async=2");
if(r.errno!=="0"&&r.errno!==0)throw new Error("errno "+r.errno);
}
/* 回收站彻底删除 */
function bdRecRemove(fsIds){
var r=bpost("https://pan.baidu.com/api/recycle/delete?clienttype=1","fidlist=["+fsIds.join(",")+"]&async=2");
if(r.errno!=="0"&&r.errno!==0)throw new Error("errno "+r.errno);
}
/* 文件大小格式化 */
function fmtSize(size){
if(!size)return "";
var units=["B","KB","MB","GB","TB"],i=0,n=Number(size);
while(n>=1024&&i<units.length-1){n/=1024;i++;}
return (i?n.toFixed(2):n)+" "+units[i];
}
/* 取后缀名 */
function getExt(name){return String(name||"").substr(String(name||"").lastIndexOf(".")+1).toLowerCase();}
function catOf(name){
var ext=getExt(name);
if("mp4|mkv|avi|mov|rmvb|webm|flv|m4v|m3u8|ts|vob|wmv|m2ts|3gp|3g2".split("|").indexOf(ext)>=0)return "video";
if("jpg|png|jpeg|gif|svg|raw|bmp|tiff|webp|ico|heic".split("|").indexOf(ext)>=0)return "image";
if("mp3|flac|ogg|m4a|wav|opus|aac|wma|alac|ape".split("|").indexOf(ext)>=0)return "audio";
return "doc";
}
/* 播放/下载取直链：盘内走 mediainfo(视频)/locatedownload(其它)；盘外(分享)先转存到网盘指定目录临时文件再走盘内同款接口，取完直链后删除临时文件。
   视频同时支持"转码/原画"设置项（与夸克/UC/迅雷共用 playMode），转码走 mediainfo 多码率列表，原画走 locatedownload 直链 */
function bdPlay(o){
if(!bdIsLogin())return "toast://请先登录百度网盘";
var pm=getItem("playMode","转码");
var cache=storage0.getMyVar("pc",{}),key="baidu"+(o.path||o.fsId)+pm;
if(cache[key]&&Date.now()-cache[key].t<600000)return cache[key].v;
var path=o.path,tmpPath=null,v;
try{
if(o.share){
/* 盘外：转存到网盘指定目录（默认 /我的资源/，可在首页"更多"里自定义），再按该路径走盘内同款取链接口 */
var dest=getItem("saveDir_baidu","/我的资源/");
tmpPath=(dest=="/"?"":dest)+"/"+o.name;
var r=bpost("https://pan.baidu.com/share/transfer",
"shareid="+o.shareid+"&from="+o.uk+"&ondup=newcopy&path="+encodeURIComponent(dest)+"&fsidlist=["+o.fsId+"]",
{"User-Agent":"Android","Referer":"https://pan.baidu.com","Cookie":bck()+"; BDCLND="+o.randsk});
if(r.errno!=="0"&&r.errno!==0)throw new Error(r.show_msg||("errno "+r.errno));
path=tmpPath;
}
var cat=o.cat||catOf(o.name);
if(cat=="video"&&pm=="转码"){
var bdtvm=fetch("https://pan.baidu.com/api/mediainfo?type=M3U8_FLV_264_480&path="+encodeURIComponent(path)+"&clienttype=80&origin=dlna",
{headers:{"Cookie":bck(),"User-Agent":TV_UA_B},method:"GET"});
var infoList=(JSON.parse(bdtvm).info||[]);
var pl={names:[],urls:[],headers:[]};
infoList.forEach(it=>{if(it.dlink){pl.names.push(it.quality||"转码");pl.urls.push(it.dlink+"#isVideo=true#");pl.headers.push({"User-Agent":TV_UA_B});}});
if(!pl.urls.length){
var url2b=fetch("https://d.pcs.baidu.com/rest/2.0/pcs/file?app_id=250528&method=locatedownload&path="+encodeURIComponent(path)+"&clienttype=17&version=2.2.91.136&use=1",
{headers:{"Cookie":bck(),"User-Agent":DL_UA_B},method:"GET"});
pl.names=["原画"];pl.urls=[JSON.parse(url2b).urls[0].url+"#isVideo=true#"];pl.headers=[{"User-Agent":DL_UA_B}];
}
v=JSON.stringify(pl);
}else if(cat=="video"){
var bdtvi0=fetch("https://d.pcs.baidu.com/rest/2.0/pcs/file?app_id=250528&method=locatedownload&path="+encodeURIComponent(path)+"&clienttype=17&version=2.2.91.136&use=1",
{headers:{"Cookie":bck(),"User-Agent":DL_UA_B},method:"GET"});
var restvi0=JSON.parse(bdtvi0).urls[0].url;
v=JSON.stringify({names:["原画"],urls:[restvi0+"#isVideo=true#"],headers:[{"User-Agent":DL_UA_B}]});
}else{
var bdtvi=fetch("https://d.pcs.baidu.com/rest/2.0/pcs/file?app_id=250528&method=locatedownload&path="+encodeURIComponent(path)+"&clienttype=17&version=2.2.91.136&use=1",
{headers:{"Cookie":bck(),"User-Agent":DL_UA_B},method:"GET"});
var restvi=JSON.parse(bdtvi).urls[0].url;
if(cat=="audio")v=JSON.stringify({names:["音频"],urls:[restvi+"#isMusic=true#"],headers:[{"User-Agent":DL_UA_B}]});
else if(cat=="image")v=$(restvi,{"User-Agent":DL_UA_B,"Cookie":bck()}).image();
else v="download://"+restvi+";{User-Agent@"+DL_UA_B+"&&Cookie@"+bck().replace(/;/g,"；；")+"}";
}
}catch(e){
if(/-6|未登录|登录已过期/i.test(String(e.message)))return "toast://百度登录已过期，请重新登录";
return "toast://"+e.message;
}finally{
if(tmpPath){try{bdDel(tmpPath);}catch(e2){log("临时转存文件清理失败："+tmpPath+" "+e2);}}
}
if(cat!="image"&&!tmpPath){cache[key]={t:Date.now(),v:v};storage0.putMyVar("pc",cache);}
return v;
}
/* 百度扫码登录：整理进 api.js，和夸克 qr() 风格统一 */
function bdQr(){
try{
function genUUID(){return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{var r=Math.random()*16|0,v=c=="x"?r:(r&3|8);return v.toString(16);});}
function getjson(data){var si=data.indexOf("(")+1,ei=data.lastIndexOf(")");if(si>0&&ei>0){var js=data.substring(si,ei).replace(/&quot;/g,'"').replace(/'/g,'"');return JSON.parse(js);}}
var ljurl="https://passport.baidu.com/v2/api/getqrcode",usurl="https://passport.baidu.com/channel/unicast";
var sturl="https://passport.baidu.com/v3/login/main/qrbdusslogin",sturl1="https://passport.baidu.com/v3/login/api/auth/?return_type=5&tpl=netdisk&u=https://pan.baidu.com/disk/home";
var requestId=genUUID(),t3=String(Date.now()),t1=String(Math.floor(Date.now()/1000));
var headers={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64; ) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.61 Chrome/126.0.6478.61 Not/A)Brand/8  Safari/537.36",
"Referer":"https://pan.baidu.com/","Accept-Language":"zh-CN,zh;q=0.9"};
var ljparams={lp:"pc",qrloginfrom:"pc",gid:requestId,callback:"tangram_guid_"+t3,apiver:"v3",tt:t3,tpl:"netdisk",logPage:"traceId:pc_loginv5_"+t1+",logPage:loginv5",_:t3};
var qrdata=getjson(fetch(buildUrl(ljurl,ljparams),{headers:headers}));
var qrurl=qrdata.imgurl,channelId=qrdata.sign;
createQRCode("https://"+qrurl,false);
var bduss="",ec=0;
for(var i=0;i<30&&!bduss;i++){
java.lang.Thread.sleep(2000);
try{
var usparams={channel_id:channelId,gid:requestId,tpl:"netdisk",_sdkFrom:"1",callback:"tangram_guid_"+t3,apiver:"v3",tt:t3,_:t3};
var usdata=getjson(fetch(buildUrl(usurl,usparams),{headers:headers}));
if(usdata.channel_v){var bddata=JSON.parse(usdata.channel_v);if(bddata.v){bduss=bddata.v;break;}}
}catch(e){if(++ec>=5)return "toast://查询扫码状态出错";}
}
if(!bduss)return "toast://扫码超时";
var stparams={v:t3,bduss:bduss,u:"https://pan.baidu.com/disk/main%23/index?category%3Dall",loginVersion:"v5",qrcode:"1",tpl:"netdisk",maskId:"",fileId:"",apiver:"v3",tt:t3,traceid:"",time:t1,alg:"v3",elapsed:"1",callback:"bd__cbs__tro4ll"};
var stdata=getjson(fetch(buildUrl(sturl,stparams),{headers:headers}));
if(!stdata.data||!stdata.data.session)return "toast://登录失败";
var cdata=stdata.data.session,stoken1=cdata.stoken,ptoken=cdata.ptoken,ubi=encodeURIComponent(cdata.ubi);
var cookies={newlogin:"1",UBI:ubi,STOKEN:stoken1,BDUSS:cdata.bduss,PTOKEN:ptoken,BDUSS_BFESS:cdata.bduss,STOKEN_BFESS:stoken1,PTOKEN_BFESS:ptoken,UBI_BFESS:ubi};
headers.Cookie=Object.keys(cookies).map(k=>k+"="+cookies[k]).join(";");
var data=fetch(sturl1,{headers:headers,onlyHeaders:true,redirect:false});
var lur=JSON.parse(data).headers.location[0];
var ldata=fetch(lur,{headers:headers,onlyHeaders:true,redirect:false});
var ckArr=JSON.parse(ldata).headers["set-cookie"];
var stokenCookie=ckArr.find(c=>c.toLowerCase().includes("stoken"));
stokenCookie=stokenCookie.split(";")[0].split("=")[1];
setItem("baidu_cookie","BDUSS="+cdata.bduss+";STOKEN="+stokenCookie+";");
refreshPage(false);
return "toast://百度登录成功";
}catch(e){return "toast://登录失败："+e;}
}
/* 百度 cookie 自动续期：STOKEN/BDUSS 在最近一次校验超过 1 小时后，顺带触发一次校验请求以刷新服务端会话时效 */
function bdKeep(){
if(Date.now()-parseInt(getItem("ckt_baidu","0"))<3600000)return;
setItem("ckt_baidu",String(Date.now()));
try{bget("https://pan.baidu.com/api/quota?checkexpire=1&checkfree=1");}catch(e){}
}

var VER="2026.12.24.17";
$.exports={recList,recRestore,recRemove,mkdir,ren:gzRename,del:gzDel,mv:gzMove,saveShare,VER,W,C,ck,isLogin,check,setCk,logout,cap,fmt,parse,stoken,listSelf,listShare,play,qr,
xlSendsms,xlSmsLogin,xlPwdLogin,xlListMagnet,xlOpenShare,
bdIsLogin,bdLogout,bdCheck,bdCap,bck,bdListSelf,parseShare,bdListShare,bdSaveShare,bdDel,bdDelBatch,bdMove,bdMkdir,bdRename,bdRecList,bdRecRestore,bdRecRemove,
fmtSize,getExt,catOf,bdPlay,bdQr,bdKeep};
