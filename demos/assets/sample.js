(function(){
  document.querySelectorAll('.sample-form').forEach(function(form){form.addEventListener('submit',function(event){event.preventDefault();var note=form.querySelector('.sample-feedback');if(!note){note=document.createElement('p');note.className='sample-feedback';note.setAttribute('role','status');form.appendChild(note);}note.textContent='This is a DIGICARD sample preview. Connect the real owner email or enquiry service before publishing.';});});
  document.querySelectorAll('[data-year]').forEach(function(node){node.textContent=new Date().getFullYear();});
  var footer=document.querySelector('.demo-footer');
  if(footer && !footer.querySelector('.demo-share')){
    var bar=document.createElement('div');bar.className='demo-share';
    var url=location.href.split('#')[0], title=document.title;
    bar.innerHTML='<span>Share this demo</span><button type="button" data-demo-native>Share</button><a target="_blank" rel="noopener noreferrer" data-demo-wa>WhatsApp</a><a target="_blank" rel="noopener noreferrer" data-demo-fb>Facebook</a><button type="button" data-demo-copy>Copy link</button>';
    footer.insertAdjacentElement('beforebegin',bar);
    bar.querySelector('[data-demo-wa]').href='https://wa.me/?text='+encodeURIComponent(title+' '+url);
    bar.querySelector('[data-demo-fb]').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url);
    bar.querySelector('[data-demo-copy]').addEventListener('click',async function(e){try{await navigator.clipboard.writeText(url);e.currentTarget.textContent='Copied ✓';}catch{e.currentTarget.textContent='Copy unavailable';}});
    bar.querySelector('[data-demo-native]').addEventListener('click',async function(e){try{if(navigator.share)await navigator.share({title:title,url:url});else{await navigator.clipboard.writeText(url);e.currentTarget.textContent='Copied ✓';}}catch{}});
  }
})();