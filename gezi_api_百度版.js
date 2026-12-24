/* 鸽子网盘 · 百度接口 2026.12.24.3 | 致谢：海阔视界百度网盘规则（云盘版作者zhao、网盘版） */
var PC_UA_B="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
var TV_UA_B="netdisk;1.4.2;22021211RC;android-android;12;JSbridge4.4.0;jointBridge;1.1.0;";
var DL_UA_B="netdisk;P2SP;2.2.91.136;netdisk;11.30.2;22021211RC;android-android;12;JSbridge4.4.0;jointBridge;1.1.0;";
function bck(){return getItem("baidu_cookie","");}
function isLogin(){return bck().length>20;}
function logout(){clearItem("baidu_cookie");clearMyVar("cap_baidu");}
function bget(url,header){
var h=header||{"User-Agent":PC_UA_B,"Cookie":bck()};
return JSON.parse(fetch(url,{headers:h,method:"GET"}));
}
function bpost(url,body,header){
var h=header||{"User-Agent":"Android","Cookie":bck()};
return JSON.parse(fetch(url,{headers:h,body:body,method:"POST"}));
}
function check(){
try{var r=bget("https://pan.baidu.com/api/list?clienttype=0&app_id=250528&web=1&order=time&desc=null&dir="+encodeURIComponent("/")+"&num=1&page=1&limit=1");return r.errno===0;}
catch(e){log("百度登录校验失败："+e.message);return false;}
}
function cap(){
var v=getMyVar("cap_baidu","");
if(v)return v;
try{
var r=bget("https://pan.baidu.com/api/list?clienttype=0&app_id=250528&web=1&order=time&desc=null&dir="+encodeURIComponent("/")+"&num=1&page=1&limit=1");
if(r.errno!==0)throw new Error("errno "+r.errno);
v="已登录";
putMyVar("cap_baidu",v);
}catch(e){v="登录已过期";}
return v;
}
/* 盘内文件列表 */
function listSelf(dir){
var r=bget("https://pan.baidu.com/api/list?dir="+encodeURIComponent(dir));
if(r.errno!==0)throw new Error("errno "+r.errno);
return r.list||[];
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
function listShare(uk,shareid,randsk,dir){
var r=bget("https://pan.baidu.com/share/list?uk="+uk+"&shareid="+shareid+"&dir="+encodeURIComponent(dir),{"Cookie":"BDCLND="+randsk,"User-Agent":PC_UA_B});
if(r.errno!==0)throw new Error("errno "+(r.errno!=null?r.errno:"?"));
return r.list||[];
}
/* 转存分享文件到自己网盘的「/我的资源/」目录 */
function saveShare(uk,shareid,fsId,randsk){
var r=bpost("https://pan.baidu.com/share/transfer",
"from="+uk+"&shareid="+shareid+"&ondup=newcopy&path="+encodeURIComponent("/我的资源/")+"&fsidlist=["+fsId+"]",
{"User-Agent":"Android","Referer":"https://pan.baidu.com","Cookie":bck()+"; BDCLND="+randsk});
if(r.errno!=="0"&&r.errno!==0)throw new Error(r.show_msg||("errno "+r.errno));
return r;
}
/* 删除 */
function del(path){
var r=bpost("https://pan.baidu.com/api/filemanager?opera=delete&clienttype=1",'filelist=["'+encodeURIComponent(path)+'"]');
if(r.errno!=="0"&&r.errno!==0)throw new Error("errno "+r.errno);
}
/* 重命名：提交后轮询 taskquery 确认真正完成（网盘版的稳妥写法） */
function rename(path,newname){
var r=bpost("https://pan.baidu.com/api/filemanager?opera=rename&clienttype=1",
'filelist=[{"path":"'+encodeURIComponent(path)+'","newname":"'+newname+'"}]&async=2');
var taskid=r.taskid;
if(!taskid)throw new Error("未取到任务号");
var r2=bpost("https://pan.baidu.com/api/taskquery?taskid="+taskid+"&clienttype=1","");
if(r2.errno!=="0"&&r2.errno!==0)throw new Error("errno "+r2.errno);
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
/* 播放/下载取直链：盘内走 mediainfo(视频)/locatedownload(其它)；盘外(分享)先转存到网盘根目录临时文件再走盘内同款接口，取完直链后删除临时文件 */
function play(o){
if(!isLogin())return "toast://请先登录百度网盘";
var cache=storage0.getMyVar("pc",{}),key="baidu"+(o.path||o.fsId);
if(cache[key]&&Date.now()-cache[key].t<600000)return cache[key].v;
var path=o.path,tmpPath=null,v;
try{
if(o.share){
/* 盘外：按原网盘版逻辑，固定转存到 /我的资源/{文件名} 这个路径，再按该路径走盘内同款取链接口 */
tmpPath="/我的资源/"+o.name;
var r=bpost("https://pan.baidu.com/share/transfer",
"from="+o.uk+"&shareid="+o.shareid+"&ondup=newcopy&path="+encodeURIComponent("/我的资源/")+"&fsidlist=["+o.fsId+"]",
{"User-Agent":"Android","Referer":"https://pan.baidu.com","Cookie":bck()+"; BDCLND="+o.randsk});
if(r.errno!=="0"&&r.errno!==0)throw new Error(r.show_msg||("errno "+r.errno));
path=tmpPath;
}
var cat=o.cat||catOf(o.name);
if(cat=="video"){
var bdtvm=fetch("https://pan.baidu.com/api/mediainfo?type=M3U8_FLV_264_480&path="+encodeURIComponent(path)+"&clienttype=80&origin=dlna",
{headers:{"Cookie":bck(),"User-Agent":TV_UA_B},method:"GET"});
var restvm=JSON.parse(bdtvm).info.dlink;
var url2=fetch(restvm,{headers:{"User-Agent":TV_UA_B,"Range":"bytes=0-0"},method:"GET",onlyHeaders:true});
var realUrl=JSON.parse(url2).url;
var u=startProxyServer($.toString(()=>{
var url=base64Decode(MY_PARAMS.url);
return JSON.stringify({statusCode:302,headers:{"Location":url}});
}));
v=JSON.stringify({urls:[u+"?url="+base64Encode(realUrl)+"#isVideo=true##fastPlayMode##threads=10#"],headers:[{"User-Agent":TV_UA_B}]});
}else{
var bdtvi=fetch("https://d.pcs.baidu.com/rest/2.0/pcs/file?app_id=250528&method=locatedownload&path="+encodeURIComponent(path)+"&clienttype=17&version=2.2.91.136&use=1",
{headers:{"Cookie":bck(),"User-Agent":DL_UA_B},method:"GET"});
var restvi=JSON.parse(bdtvi).urls[0].url;
if(cat=="audio")v=JSON.stringify({urls:[restvi+"#isMusic=true#"]});
else if(cat=="image")v=restvi+"#.jpg";
else v="download://"+restvi;
}
}catch(e){
return "toast://"+e.message;
}finally{
if(tmpPath){try{del(tmpPath);}catch(e){}}
}
if(!tmpPath){cache[key]={t:Date.now(),v:v};storage0.putMyVar("pc",cache);}
return v;
}
var VER="2026.12.24.3";
$.exports={isLogin,logout,check,cap,bck,listSelf,parseShare,listShare,saveShare,del,rename,fmtSize,getExt,catOf,play,VER};
