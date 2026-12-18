/* 鸽子网盘 · 在线接口 2026.12.18-speed | 致谢：Quark.简 (@LoyDgIk)、GeZi-downloader (AGPL-3.0) */
var W="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) ";
var C={
quark:{n:"夸克",api:"https://drive-pc.quark.cn",pr:"ucpro",ref:"https://pan.quark.cn/",
ua:W+"quark-cloud-drive/3.14.2 Chrome/112.0.5615.165 Electron/24.1.3.8 Safari/537.36 Channel/pckk_other_ch"},
uc:{n:"UC",api:"https://pc-api.uc.cn",pr:"UCBrowser",ref:"https://drive.uc.cn/",
ua:W+"uc-cloud-drive/2.5.20 Chrome/100.0.4896.160 Electron/18.3.5.4-b478491100 Safari/537.36 Channel/ucpan_other_ch"}
};
var MUA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/100.0.4896.58 UCBrowser/16.5.8.1309 Mobile Safari/537.36";
function ck(k){return getItem("ck_"+k,"");}
function isLogin(k){return ck(k).length>20;}
function setCk(k,v){setItem("ck_"+k,String(v||"").replace(/\s*;\s*/g,"; ").trim());setItem("ckt_"+k,"0");clearMyVar("cap_"+k);}
function logout(k){clearItem("ck_"+k);clearItem("ckt_"+k);clearMyVar("cap_"+k);}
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
try{req(k,"/1/clouddrive/member","fetch_subscribe=true");return true;}catch(e){log(C[k].n+"登录校验失败："+e.message);return false;}
}
function cap(k){
var v=getMyVar("cap_"+k,"");
if(v)return v;
try{var d=req(k,"/1/clouddrive/member","fetch_subscribe=true");v=fmt(d.use_capacity||0)+" / "+fmt(d.total_capacity||0);}
catch(e){v=/require login|未登录|登录/i.test(e.message)?"登录已过期":"容量获取失败";}
putMyVar("cap_"+k,v);return v;
}
function fmt(n){var u=["B","K","M","G","T"],i=0;while(n>=1024&&i<4){n /=1024;i++;}return n.toFixed(i?1:0)+u[i];}
function parse(s){
var m=String(s||"").match(/(pan\.quark\.cn|drive\.uc\.cn)\/s\/([A-Za-z0-9]+)/);
if(!m)return null;
var p=s.match(/(?:提取码|密码|pwd|passcode)[:：=\s]*([A-Za-z0-9]{4})/i);
return{k:m[1]=="drive.uc.cn"?"uc":"quark",sid:m[2],pwd:p?p[1]:""};
}
function stoken(k,sid,pwd){keep(k);return req(k,"/1/clouddrive/share/sharepage/token","",{pwd_id:sid,passcode:pwd||""}).stoken;}
function listSelf(k,fid,pg,sort){
keep(k);
return req(k,"/1/clouddrive/file/sort","uc_param_str=&pdir_fid="+fid+"&_page="+pg+"&_size=50&_fetch_total=1&_fetch_sub_dirs=0&_sort=file_type:asc,"+sort).list||[];
}
function listShare(k,sid,st,fid,pg,sort){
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
function bench(url,h,n,sec){
var total=new java.util.concurrent.atomic.AtomicLong(0),errs=java.util.Collections.synchronizedList(new java.util.ArrayList());
var stop=Date.now()+sec * 1000,per=Math.floor(209715200 / n),ts=[];
function job(s,e){
return new java.lang.Runnable({run:function(){
try{
var c=new java.net.URL(url).openConnection();
c.setConnectTimeout(8000);c.setReadTimeout(8000);
Object.keys(h).forEach(x=>c.setRequestProperty(x,String(h[x])));
c.setRequestProperty("Range","bytes="+s+"-"+e);
var code=c.getResponseCode();
if(code !=206&&code !=200){errs.add("HTTP "+code);return;}
var is=c.getInputStream(),buf=java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE,65536),r;
while(Date.now()<stop&&(r=is.read(buf))>0)total.addAndGet(r);
is.close();
}catch(ex){errs.add(String(ex));}
}});
}
var t0=Date.now();
for(var i=0;i<n;i++){var t=new java.lang.Thread(job(i * per,(i+1)* per - 1));t.start();ts.push(t);}
ts.forEach(t=>t.join(sec * 1000+5000));
var el=(Date.now()- t0)/ 1000;
return{s:total.get()/ 1048576 / el,e:errs.size()?String(errs.get(0)):""};
}
function speed(k,url){
var h={"User-Agent":C[k].ua,"Referer":C[k].ref,"Cookie":ck(k)},n=parseInt(getItem("threads","10"));
var a=bench(url,h,1,10),b=bench(url,h,n,10);
var msg="单线程："+a.s.toFixed(2)+" MB/s"+(a.e?"（"+a.e+"）":"")+"\n"+n+" 线程："+b.s.toFixed(2)+" MB/s"+(b.e?"（"+b.e+"）":"")+
"\n\n"+(b.s>a.s * 1.8?"结论：多线程明显更快，按连接限速，值得做下载引擎":"结论：提升不明显，多半是按账号限速");
log("测速结果：\n"+msg);
return $(msg,"测速结果").confirm(()=>{});
}
function play(o){
var k=o.k,share=!!o.sid;
if(!isLogin(k))return "toast://请先登录"+C[k].n;
var cache=storage0.getMyVar("pc",{}),key=k+o.fid+getItem("playMode","转码");
if(getItem("speedTest","")!="1"&&cache[key]&&Date.now()- cache[key].t<600000)return cache[key].v;
keep(k);
var cat=o.cat,tmp=null,url,v;
if(getItem("speedTest","")=="1"){
try{
if(!share)url=dl(k,o.fid);
else{try{url=dl(k,o.fid,o);}catch(e){tmp=saveTmp(o);url=dl(k,tmp);}}
return speed(k,url);
}catch(e){return "toast://测速失败："+e.message;}
finally{if(tmp)delTmp(k,tmp);}
}
var ph={"Referer":C[k].ref,"cookie":ck(k),"User-Agent":MUA};
try{
if(cat=="video"&&getItem("playMode","转码")=="转码"){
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
var VER="2026.12.18-speed";
$.exports={VER,W,C,ck,isLogin,check,setCk,logout,cap,fmt,parse,stoken,listSelf,listShare,play,qr};
