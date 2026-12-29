/* ============================================================
   Shared site logic. No dependencies. Reads /data/*.json and
   renders into placeholders. Runs on all three pages.
   ============================================================ */

/* ---------- theme ---------- */
(function(){
  var root=document.documentElement;
  var stored=null;
  try{stored=window.localStorage.getItem('theme');}catch(e){}
  if(stored){root.setAttribute('data-theme',stored);}
  else if(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches){
    root.setAttribute('data-theme','dark');
  }
  window.toggleTheme=function(){
    var next=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',next);
    try{window.localStorage.setItem('theme',next);}catch(e){}
    var btn=document.querySelector('.themetoggle');
    if(btn) btn.textContent=next==='dark'?'Light':'Dark';
  };
})();

/* ---------- helpers ---------- */
var PUBLIC_PAGE=!!window.PUBLIC_PAGE;  // true on /csunboxed/
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function esc(s){return String(s==null?'':s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c];});}
function getJSON(path){return fetch(path).then(function(r){if(!r.ok)throw new Error(path);return r.json();});}
function doiEl(doi){
  doi=String(doi||'').trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i,'');
  if(!doi) return null;
  var a=el('a','doi','doi:'+esc(doi));
  a.href='https://doi.org/'+doi;a.target='_blank';a.rel='noopener';
  return a;
}
function pubEntry(p){
  var e=el('div','entry');
  var meta=el('div','meta');
  meta.appendChild(el('span',null,esc(p.year)));
  if(p.note) meta.appendChild(el('span','flag',esc(p.note)));
  e.appendChild(meta);
  e.appendChild(el('div','title',esc(p.title)));
  var au=el('div','authors');
  au.innerHTML=esc(p.authors).replace(/R\. Mandal/g,'<b>R. Mandal</b>');
  e.appendChild(au);
  if(p.venue) e.appendChild(el('div','venue',esc(p.venue)));
  var foot=el('div','foot');
  if(p.index) foot.appendChild(el('span','tag',esc(p.index)));
  if(p.impact) foot.appendChild(el('span','tag if',esc(p.impact)));
  if(p.isbn) foot.appendChild(el('span','tag','ISBN '+esc(p.isbn)));
  var d=doiEl(p.doi); if(d) foot.appendChild(d);
  if(foot.children.length) e.appendChild(foot);
  return e;
}

/* ---------- metrics ---------- */
function renderMetrics(){
  var host=document.getElementById('metrics'); if(!host) return;
  getJSON('data/metrics.json').then(function(m){
    var cells=[
      [m.citations,'Citations'],
      [m.hIndex,'h-index'],
      [m.publications,'Publications'],
      [m.patentsTotal||m.patentsPublished,'Patents']
    ];
    cells.forEach(function(c){
      var d=el('div','metric');
      d.appendChild(el('b',null,esc(c[0])));
      d.appendChild(el('span',null,esc(c[1])));
      host.appendChild(d);
    });
  }).catch(function(){});
}

/* ---------- home: selected work ---------- */
function renderSelected(){
  var host=document.getElementById('selected'); if(!host) return;
  getJSON('data/publications.json').then(function(d){
    d.journals.filter(function(p){return p.featured;}).forEach(function(p){
      host.appendChild(pubEntry(p));
    });
  }).catch(function(){});
}

/* ---------- home: teaching preview ---------- */
function renderTeachingPreview(){
  var host=document.getElementById('teachprev'); if(!host) return;
  getJSON('data/courses.json').then(function(d){
    d.roles.forEach(function(r){
      var e=el('div','role');
      e.appendChild(el('div','meta',esc(r.period)));
      e.appendChild(el('h3',null,esc(r.institution)));
      e.appendChild(el('div','where',esc(r.school)+' · '+esc(r.programmes)));
      var ul=el('ul','chips');
      r.courses.forEach(function(c){ul.appendChild(el('li',null,esc(c)));});
      e.appendChild(ul);
      host.appendChild(e);
    });
  }).catch(function(){});
}

/* ---------- publications page ---------- */
function renderPublications(){
  var host=document.getElementById('publist'); if(!host) return;
  getJSON('data/publications.json').then(function(d){
    var groups=[
      {key:'journals',label:'Journal articles',items:d.journals},
      {key:'conferences',label:'Conference proceedings',items:d.conferences},
      {key:'chapters',label:'Book & chapters',items:[d.book].concat(d.chapters)}
    ];
    groups.forEach(function(g){
      var wrap=el('div','pubgroup');
      wrap.setAttribute('data-group',g.key);
      wrap.appendChild(el('div','grouphead',esc(g.label)+' — '+g.items.length));
      g.items.forEach(function(p){wrap.appendChild(pubEntry(p));});
      host.appendChild(wrap);
    });
    // filter wiring
    var btns=document.querySelectorAll('.filters button');
    btns.forEach(function(b){
      b.addEventListener('click',function(){
        btns.forEach(function(x){x.setAttribute('aria-pressed','false');});
        b.setAttribute('aria-pressed','true');
        var f=b.getAttribute('data-filter');
        document.querySelectorAll('.pubgroup').forEach(function(g){
          g.style.display=(f==='all'||g.getAttribute('data-group')===f)?'':'none';
        });
      });
    });
  }).catch(function(){});
}

/* ---------- patents ---------- */
function renderPatents(){
  var host=document.getElementById('patlist'); if(!host) return;
  getJSON('data/patents.json').then(function(d){
    function block(label,items){
      if(!items||!items.length) return;
      host.appendChild(el('div','grouphead',esc(label)+' — '+items.length));
      items.forEach(function(p){
        var e=el('div','entry');
        var meta=el('div','meta');
        meta.appendChild(el('span',null,esc(p.date)));
        meta.appendChild(el('span',null,esc(p.applicationNo)));
        meta.appendChild(el('span',null,esc(p.type)));
        e.appendChild(meta);
        e.appendChild(el('div','title',esc(p.title)));
        host.appendChild(e);
      });
    }
    block('Granted',d.granted);
    block('Published',d.published);
  }).catch(function(){});
}

/* ---------- teaching page: full roles + students corner ---------- */
function renderTeachingFull(){
  var rolesHost=document.getElementById('roles');
  var cornerHost=document.getElementById('corner');
  if(!rolesHost && !cornerHost) return;
  getJSON('data/courses.json').then(function(d){
    if(rolesHost){
      d.roles.forEach(function(r){
        var e=el('div','role');
        e.appendChild(el('div','meta',esc(r.period)));
        e.appendChild(el('h3',null,esc(r.institution)));
        e.appendChild(el('div','where',esc(r.school)+' · '+esc(r.programmes)));
        if(r.responsibilities) e.appendChild(el('div','where',esc(r.responsibilities)));
        var ul=el('ul','chips');
        r.courses.forEach(function(c){ul.appendChild(el('li',null,esc(c)));});
        e.appendChild(ul);
        rolesHost.appendChild(e);
      });
    }
    if(cornerHost){
      d.studentsCorner.forEach(function(c){
        var live=(c.status==='live');
        var e=live?el('a','ccourse'):el('div','ccourse');
        if(live) e.setAttribute('href','csunboxed/course.html?c='+encodeURIComponent(c.id));
        var top=el('div','top');
        top.appendChild(el('h3',null,esc(c.course)));
        top.appendChild(el('span','status '+(live?'live':'soon'),live?'Open':'Coming soon'));
        e.appendChild(top);
        if(c.institution) e.appendChild(el('div','cinst',esc(c.institution)));
        if(c.has && c.has.length){
          var ul=el('ul','matlist');
          c.has.forEach(function(h){ul.appendChild(el('li','on',esc(h)));});
          e.appendChild(ul);
        }
        cornerHost.appendChild(e);
      });
    }
  }).catch(function(){});
}

/* ---------- research impact by source ---------- */
function renderImpact(){
  var host=document.getElementById('impact'); if(!host) return;
  getJSON('data/metrics.json').then(function(m){
    var srcs=m.sources||{};
    var order=['scholar','scopus','orcid'];
    var any=false;
    order.forEach(function(key){
      var s=srcs[key]; if(!s) return;
      var has=(s.citations!=null)||(s.hIndex!=null)||(s.documents!=null);
      if(!has) return;
      any=true;
      var card=el('div','srccard');
      card.appendChild(el('div','srcname',esc(s.label||key)));
      var row=el('div','srcstats');
      function stat(v,label){
        if(v==null) return;
        var d=el('div','srcstat');
        d.appendChild(el('b',null,esc(v)));
        d.appendChild(el('span',null,esc(label)));
        row.appendChild(d);
      }
      stat(s.citations,'Citations');
      stat(s.hIndex,'h-index');
      if(s.i10Index!=null) stat(s.i10Index,'i10');
      stat(s.documents,'Documents');
      card.appendChild(row);
      if(s.updated) card.appendChild(el('div','srcdate','Updated '+esc(s.updated)));
      host.appendChild(card);
    });
    if(!any) host.parentNode.style.display='none';
  }).catch(function(){});
}

var KIND_ICON={videos:'▶',notes:'▤',slides:'▦',assignments:'✎',pyq:'⌛',labs:'⌨',animations:'◆',other:'▤'};

function fmtCount(n){
  if(n>=1e6) return (n/1e6).toFixed(n>=1e7?0:1).replace(/\.0$/,'')+'M';
  if(n>=1e3) return (n/1e3).toFixed(n>=1e4?0:1).replace(/\.0$/,'')+'K';
  return String(n);
}

/* accepts an 11-character YouTube ID or any common YouTube link */
function ytId(v){
  v=String(v||'').trim(); if(!v) return '';
  if(/^[A-Za-z0-9_-]{11}$/.test(v)) return v;
  var m=v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
  return m?m[1]:'';
}

/* ---------- course detail page ---------- */
function lectureNo(title,idx){var m=String(title||'').match(/Lecture\s+(\d+)/i);return m?parseInt(m[1],10):idx+1;}
function shortTitle(title,n){return n+'. '+String(title||'').split('|')[0].trim();}

function buildOutcomes(c){
  if(!c.outcomes||!c.outcomes.length) return null;
  var sec=el('section','band'), w=el('div','wrap');
  w.appendChild(el('p','kicker','Learning outcomes'));
  w.appendChild(el('h2',null,'By the end of this course you should be able to'));
  var ul=el('ul','outcomes');
  c.outcomes.forEach(function(o){ul.appendChild(el('li',null,esc(o)));});
  w.appendChild(ul); sec.appendChild(w); return sec;
}

function videoIntro(w,c){
  var pl=c.playlist||{};
  if(pl.audioNote) w.appendChild(el('p','snote',esc(pl.audioNote)));
  var row=el('div','actions vintro');
  if(pl.channelUrl){
    var a=el('a','btn','Subscribe on YouTube');
    a.href=pl.channelUrl+(pl.channelUrl.indexOf('?')<0?'?sub_confirmation=1':'');
    a.target='_blank'; a.rel='noopener'; row.appendChild(a);
  }
  if(pl.id){
    var b=el('a','btn ghost','Open playlist on YouTube \u2197');
    b.href='https://www.youtube.com/playlist?list='+encodeURIComponent(pl.id);
    b.target='_blank'; b.rel='noopener'; row.appendChild(b);
  }
  if(row.childNodes.length) w.appendChild(row);
}

function renderParts(w,s,c){
  var parts=c.playlist.parts.map(function(p){return {p:p,items:[]};});
  var rest=[];
  s.items.forEach(function(it){
    for(var i=0;i<parts.length;i++){
      var p=parts[i].p;
      if(it.n>=p.from && (p.to==null||it.n<=p.to)){parts[i].items.push(it);return;}
    }
    rest.push(it);
  });
  if(rest.length) parts.push({p:{title:'More lectures'},items:rest});
  var shown=parts.filter(function(g){return g.items.length;});
  shown.forEach(function(g,gi){
    var d=el('details','vpart');
    if(gi===0||gi===shown.length-1) d.open=true;
    d.appendChild(el('summary',null,'<span>'+esc(g.p.title)+'</span><span class="vcount">'+g.items.length+(g.items.length===1?' lecture':' lectures')+'</span>'));
    var list=el('div','clist');
    g.items.forEach(function(it){list.appendChild(courseItem('videos',it,c.id));});
    d.appendChild(list); w.appendChild(d);
  });
}

function buildSection(s,c){
  var sec=el('section','band'), w=el('div','wrap');
  w.appendChild(el('p','kicker',esc(s.label)+' \u00B7 '+s.items.length));
  w.appendChild(el('h2',null,esc(s.label)));
  if(s.note) w.appendChild(el('p','snote',esc(s.note)));
  if(s.kind==='videos') videoIntro(w,c);
  if(s.kind==='videos' && c.playlist && c.playlist.parts && c.playlist.parts.length){
    renderParts(w,s,c);
  } else {
    var list=el('div','clist');
    s.items.forEach(function(it){list.appendChild(courseItem(s.kind,it,c.id));});
    w.appendChild(list);
  }
  sec.appendChild(w); return sec;
}

function renderCourse(){
  var body=document.getElementById('c-body'); if(!body) return;
  var id=window.COURSE_ID||new URLSearchParams(location.search).get('c')||'';
  if(!/^[a-z0-9-]+$/.test(id)){ document.getElementById('c-missing').hidden=false; return; }

  getJSON('data/courses/'+id+'.json').then(function(c){
    // auto-synced YouTube playlist (data/playlists/<id>.json, kept fresh by a GitHub Action)
    if(!c.playlist||!c.playlist.id) return c;
    return getJSON('data/playlists/'+id+'.json').then(function(pl){
      var vids=(pl&&pl.videos)||[];
      if(!vids.length) return c;
      var list=vids.map(function(v,i){return {v:v,n:lectureNo(v.title,i),i:i};})
        .sort(function(a,b){return a.n-b.n||a.i-b.i;});
      var items=list.map(function(x){
        var bits=[];
        if(x.v.duration) bits.push(x.v.duration);
        if(typeof x.v.views==='number') bits.push(fmtCount(x.v.views)+' views');
        return {title:shortTitle(x.v.title,x.n),full:x.v.title,n:x.n,youtube:x.v.id,meta:bits.join(' \u00B7 ')};
      });
      c.sections=(c.sections||[]).filter(function(s){return s.kind!=='videos';});
      c.sections.unshift({kind:'videos',label:'Video lectures',items:items});
      return c;
    }).catch(function(){return c;});
  }).then(function(c){
    var pub=PUBLIC_PAGE?(c.public||{}):{};
    var title=pub.title||c.title;
    document.title=PUBLIC_PAGE?(title+' | CSUnboxed'):(title+' \u2014 Dr. Riman Mandal');
    document.getElementById('c-title').textContent=title;
    document.getElementById('c-meta').textContent=PUBLIC_PAGE?(pub.meta||''):[c.institution,c.level,c.term].filter(Boolean).join(' \u00B7 ');
    document.getElementById('c-summary').textContent=pub.summary||c.summary||'';

    var sections=(c.sections||[]).filter(function(s){
      return s.items && s.items.length && !(PUBLIC_PAGE && s.public===false);
    });
    var has=document.getElementById('c-has');
    sections.forEach(function(s){ has.appendChild(el('span','chip',esc(s.label))); });

    // videos first, then outcomes, then everything else
    sections.filter(function(s){return s.kind==='videos';}).forEach(function(s){body.appendChild(buildSection(s,c));});
    var oc=buildOutcomes(c); if(oc) body.appendChild(oc);
    sections.filter(function(s){return s.kind!=='videos';}).forEach(function(s){body.appendChild(buildSection(s,c));});

    if(c.reading && c.reading.length){
      var sec2=el('section','band'), w2=el('div','wrap');
      w2.appendChild(el('p','kicker','Reading'));
      w2.appendChild(el('h2',null,'Recommended texts'));
      var ul2=el('ul','outcomes');
      c.reading.forEach(function(r){ul2.appendChild(el('li',null,esc(r)));});
      w2.appendChild(ul2); sec2.appendChild(w2); body.appendChild(sec2);
    }
  }).catch(function(){
    document.getElementById('c-missing').hidden=false;
  });
}

function courseItem(kind,it,courseId){
  var isVideo=(kind==='videos');
  var isAnim=(kind==='animations');

  if(isAnim && it.file){
    var pq=PUBLIC_PAGE?'&p=csunboxed':'';
    var playHref='animation.html?c='+encodeURIComponent(courseId)+'&f='+encodeURIComponent(it.file)+'&t='+encodeURIComponent(it.title)+pq;
    var notesHref='notes.html?c='+encodeURIComponent(courseId)+'&f='+encodeURIComponent(it.file)+'&t='+encodeURIComponent(it.title)+pq;
    var row=el('div','citem kind-animations dual');
    row.appendChild(el('span','cicon',KIND_ICON.animations));
    var mid=el('span','ctext');
    mid.appendChild(el('span','ctitle',esc(it.title)));
    if(it.meta) mid.appendChild(el('span','cmeta',esc(it.meta)));
    row.appendChild(mid);
    var actions=el('span','cactions');
    var playLink=el('a','caction play'); playLink.href=playHref; playLink.textContent='Play';
    var notesLink=el('a','caction notes'); notesLink.href=notesHref; notesLink.textContent='Notes';
    actions.appendChild(playLink); actions.appendChild(notesLink);
    row.appendChild(actions);
    return row;
  }

  var yt=ytId(it.youtube);
  var inPage=isVideo&&yt&&!it.file;
  var href=it.file||(inPage?('video.html?c='+encodeURIComponent(courseId)+'&v='+yt+'&t='+encodeURIComponent(it.full||it.title)+(PUBLIC_PAGE?'&p=csunboxed':'')):'')||it.url||'';
  var node=href?el('a','citem kind-'+kind):el('div','citem disabled kind-'+kind);
  if(href){node.setAttribute('href',href);
    if(it.file){node.setAttribute('download','');}
    else if(!inPage){node.setAttribute('target','_blank');node.setAttribute('rel','noopener');}
  }
  if(inPage){
    node.className+=' withthumb';
    var th=el('span','cthumb'); var im=document.createElement('img');
    im.src='https://i.ytimg.com/vi/'+yt+'/mqdefault.jpg'; im.alt=''; im.loading='lazy'; im.width=160; im.height=90;
    th.appendChild(im); th.appendChild(el('span','cplay','\u25B6')); node.appendChild(th);
  } else {
    node.appendChild(el('span','cicon',KIND_ICON[kind]||KIND_ICON.other));
  }
  var mid2=el('span','ctext');
  mid2.appendChild(el('span','ctitle',esc(it.title)));
  if(it.meta) mid2.appendChild(el('span','cmeta',esc(it.meta)));
  node.appendChild(mid2);
  node.appendChild(el('span','caction',href?(isVideo?'Watch':'Download'):'Soon'));
  return node;
}

/* ---------- CSUnboxed channel page ---------- */
function renderChannel(){
  var host=document.getElementById('cs-subjects'); if(!host) return;
  getJSON('data/csunboxed.json').then(function(d){
    document.getElementById('cs-name').textContent=d.name||'CSUnboxed';
    document.getElementById('cs-tag').textContent=d.tagline||'';
    document.getElementById('cs-summary').textContent=d.summary||'';
    if(d.channelUrl){
      var act=document.getElementById('cs-actions');
      var a=el('a','btn','Subscribe on YouTube');
      a.href=d.channelUrl+'?sub_confirmation=1'; a.target='_blank'; a.rel='noopener'; act.appendChild(a);
      var b=el('a','btn ghost','Visit the channel \u2197');
      b.href=d.channelUrl; b.target='_blank'; b.rel='noopener'; act.appendChild(b);
    }
    d.subjects.forEach(function(s){
      var live=(s.status==='live');
      var e=live?el('a','ccourse'):el('div','ccourse');
      if(live) e.setAttribute('href','csunboxed/course.html?c='+encodeURIComponent(s.id));
      var top=el('div','top');
      top.appendChild(el('h3',null,esc(s.title)));
      top.appendChild(el('span','status '+(live?'live':'soon'),live?'Open':'Coming soon'));
      e.appendChild(top);
      if(s.blurb) e.appendChild(el('div','cinst',esc(s.blurb)));
      var ul=el('ul','matlist'); e.appendChild(ul);
      if(live){
        (s.has||['English, Hindi and Bengali audio']).forEach(function(h){ul.appendChild(el('li','on',esc(h)));});
        getJSON('data/playlists/'+s.id+'.json').then(function(pl){
          var vids=(pl&&pl.videos)||[];
          if(!vids.length) return;
          ul.appendChild(el('li','on',vids.length+' lectures online'+(s.planned?' \u00B7 '+s.planned+' planned':'')));
        }).catch(function(){});
      }
      host.appendChild(e);
    });
  }).catch(function(){});
}

/* ---------- profile links (contact + hero buttons) ---------- */
function renderProfile(){
  getJSON('data/profile.json').then(function(p){
    var map={
      'link-scholar':p.links.scholar,
      'link-scholar2':p.links.scholar,
      'link-scopus':p.links.scopus,
      'link-wos':p.links.wos,
      'link-orcid':p.links.orcid,
      'link-rg':p.links.researchgate,
      'link-linkedin':p.links.linkedin,
      'link-email':'mailto:'+p.email,
      'link-ieee':'mailto:'+p.emailIeee,
      'link-cv':p.cv,
      'link-cv2':p.cv
    };
    Object.keys(map).forEach(function(id){
      var e=document.getElementById(id);
      if(e && map[id]) e.setAttribute('href',map[id]);
    });
    wireContactForm(p.formspreeId);
  }).catch(function(){});
}

function wireContactForm(formId){
  var form=document.getElementById('contactform');
  if(!form) return;
  // Only reveal the form once a real Formspree ID is configured.
  if(!formId || formId==='YOUR_FORM_ID'){ form.remove(); return; }
  form.action='https://formspree.io/f/'+formId;
  form.hidden=false;
  var status=document.getElementById('cstatus');
  var btn=form.querySelector('button');
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    status.className='cstatus';status.textContent='Sending…';
    btn.disabled=true;
    fetch(form.action,{method:'POST',body:new FormData(form),headers:{'Accept':'application/json'}})
      .then(function(r){
        if(r.ok){status.textContent='Thanks — your message was sent.';form.reset();}
        else{throw new Error('bad');}
      })
      .catch(function(){status.className='cstatus err';status.textContent='Something went wrong. Please email me directly.';})
      .finally(function(){btn.disabled=false;});
  });
}

/* ---------- phone menu ---------- */
function initNav(){
  var row=document.querySelector('.navrow'); if(!row) return;
  var links=row.querySelector('.navlinks'); if(!links||row.querySelector('.menubtn')) return;
  var tg=links.querySelector('.themetoggle'); if(tg) row.appendChild(tg);   // keep the theme button outside the menu
  var btn=document.createElement('button');
  btn.type='button'; btn.className='menubtn'; btn.textContent='Menu';
  btn.setAttribute('aria-label','Menu'); btn.setAttribute('aria-expanded','false');
  row.appendChild(btn);
  btn.addEventListener('click',function(){
    var open=row.classList.toggle('open');
    btn.setAttribute('aria-expanded',open?'true':'false');
    btn.textContent=open?'Close':'Menu';
  });
  links.addEventListener('click',function(e){ if(e.target.tagName==='A'){row.classList.remove('open');btn.textContent='Menu';} });
}

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded',function(){
  initNav();
  renderProfile();
  renderMetrics();
  renderImpact();
  renderSelected();
  renderTeachingPreview();
  renderPublications();
  renderPatents();
  renderTeachingFull();
  renderCourse();
  renderChannel();
  var btn=document.querySelector('.themetoggle');
  if(btn) btn.textContent=document.documentElement.getAttribute('data-theme')==='dark'?'Light':'Dark';
});
