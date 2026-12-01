// Giữ lại cú bấm ở màn chào lúc trang chưa chạy xong (/chill, công tắc welcomeObOpen).
//
// Màn chào có sẵn trong HTML từ máy chủ, nhưng tới khi script của quán tải và chạy xong (điện thoại,
// mạng chậm: vài giây) thì bấm nút chẳng có gì xảy ra — khách tưởng hỏng rồi đi. Đoạn script nhỏ này
// nằm ngay trong HTML, chạy trước cả màn chào: bấm vào nút có data-ob-goal thì ghi lại mục tiêu vào
// window.__chillTap và hiện "Đang pha…". Welcome.tsx chạy xong thì đọc lại và vào quán như vừa bấm
// (event Chill Welcome có early: true). Từ lúc Welcome chạy, window.__chillLive = true và script này
// thôi can thiệp.
//
// Không sửa DOM của React (sửa thì lệch lúc hydrate): thông báo là 1 thẻ riêng gắn cuối <body>,
// React 19 bỏ qua thẻ lạ ở đó. Safari có thể không cho phát tiếng vì lệnh phát đến sau cú bấm vài
// giây — khi đó quán dừng lại và nút phát hiện ra (xem watchFirstSound, Chill Sound: blocked / muted).
export const EARLY_TAP_NOTE_ID = 'chill-early-tap'

const script = `(function(){
var w=window;if(w.__chillTap!==undefined)return;w.__chillTap=null;
function vi(){try{var s=localStorage.getItem('chill:lang');if(s==='vi')return true;if(s==='en')return false}catch(e){}
var l=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en'];
for(var i=0;i<Math.min(3,l.length);i++)if(/^vi\\b|-vn$/i.test(l[i]))return true;return false}
document.addEventListener('click',function(e){
if(w.__chillLive||w.__chillTap)return;
var b=e.target&&e.target.closest&&e.target.closest('[data-ob-goal]');if(!b)return;
var g=b.getAttribute('data-ob-goal');w.__chillTap=g;
var n=document.createElement('div');n.id='${EARLY_TAP_NOTE_ID}';n.setAttribute('role','status');
n.textContent=g==='look'?(vi()?'☕ Đang mở cửa quán…':'☕ Opening the café…'):(vi()?'☕ Đang pha… nhạc sẽ chạy ngay':'☕ Brewing… music starts in a moment');
n.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;padding:12px 18px;border-radius:14px;background:rgba(24,18,14,.92);color:#ede6dd;font:600 15px/1.3 system-ui,sans-serif;box-shadow:0 16px 40px -12px rgba(0,0,0,.8);pointer-events:none';
document.body.appendChild(n)},true)})()`

export function EarlyTap() {
  return <script id="chill-early-tap-script" dangerouslySetInnerHTML={{__html: script}} />
}

declare global {
  interface Window {
    // Mục tiêu khách bấm trước khi trang chạy xong (null = chưa bấm, undefined = script chưa chạy)
    __chillTap?: string | null
    // Welcome đã chạy: từ đây cú bấm do React lo
    __chillLive?: boolean
  }
}
