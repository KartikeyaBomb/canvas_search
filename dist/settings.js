const site = document.querySelector('#site');
chrome.storage.local.get('origin').then(({origin}) => {if(origin) site.value = origin});
document.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  const status = document.querySelector('#status');
  try {
    const url = new URL(site.value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw Error('Enter an HTTPS school origin, such as https://rhodes.instructure.com');
    if (!await chrome.permissions.request({origins:[url.origin+'/*']})) throw Error('Site access is required to connect this school.');
    const reply = await chrome.runtime.sendMessage({op:'configure',origin:url.origin});
    if(reply.error) throw Error(reply.error);
    status.textContent = 'Connected. Open Canvas and press ⌘K (Ctrl+K on Windows).';
    await chrome.tabs.create({url:url.origin});
  } catch(e) { status.textContent = e.message }
};

const picker=document.querySelector('#logo');
const reset=document.querySelector('#reset');
const logoStatus=document.querySelector('#logo-status');
function preview(logo){
  document.querySelector('#preview').src=logo||'icons/search-128.png';
  reset.hidden=!logo;
}
chrome.storage.local.get('logo').then(({logo})=>preview(logo));
async function saveLogo(file){
  picker.disabled=reset.disabled=true;
  try{
    let logo=null;
    if(file){
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)) throw Error('Choose a PNG, JPEG, or WebP image.');
      if(file.size>8*1024*1024) throw Error('Choose an image under 8 MiB.');
      const image=await createImageBitmap(file);
      try{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=128;
        const scale=128/Math.max(image.width,image.height);
        const width=image.width*scale,height=image.height*scale;
        canvas.getContext('2d').drawImage(image,(128-width)/2,(128-height)/2,width,height);
        logo=canvas.toDataURL('image/png');
      }finally{image.close()}
    }
    const result=await chrome.runtime.sendMessage({op:'setLogo',logo});
    if(result.error)throw Error(result.error);
    preview(logo);
    logoStatus.textContent=logo?'Logo updated.':'Default logo restored.';
  }catch(e){logoStatus.textContent=e.message}
  finally{picker.value='';picker.disabled=reset.disabled=false}
}
picker.onchange=()=>{if(picker.files.length)saveLogo(picker.files[0])};
reset.onclick=()=>saveLogo(null);
