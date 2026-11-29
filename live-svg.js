// Update a trusted SVG in place. Keep matching animation elements instead of replacing the map.
export function patchSvg(container, markup) {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  if (parsed.localName !== 'svg') return;
  const current = container.firstElementChild;
  if (!current) { container.appendChild(document.importNode(parsed, true)); return; }
  const clock = current.getCurrentTime?.() ?? 0;
  // Upstream begin values are relative to a freshly drawn SVG. Move them to the existing timeline.
  for (const animation of parsed.querySelectorAll('animate,animateMotion,animateTransform')) {
    const begin=animation.getAttribute('begin');
    if(begin && /^-?\d+(?:\.\d+)?s$/.test(begin))animation.setAttribute('begin',`${(Number.parseFloat(begin)+clock).toFixed(3)}s`);
  }
  const identity = node => node.localName+'|'+['data-key','data-waiting','d','path','cx','cy','x','y','r','stroke-width','attributeName','type'].map(key=>node.getAttribute(key)??'').join('|')+'|'+[...node.children].filter(child=>child.localName.startsWith('animate')).map(child=>[child.localName,child.getAttribute('path'),child.getAttribute('attributeName'),child.getAttribute('values'),child.getAttribute('dur'),child.getAttribute('repeatCount')].join(':')).join(';');
  function sync(target, source) {
    for(const attr of [...target.attributes])if(!source.hasAttribute(attr.name))target.removeAttribute(attr.name);
    for(const attr of [...source.attributes]){
      const old=target.getAttribute(attr.name);
      if(attr.name==='begin' && old && target.getAttribute('repeatCount')==='indefinite')continue;
      if(attr.name==='begin' && old && Math.abs(Number.parseFloat(old)-Number.parseFloat(attr.value))<.12)continue;
      if(old!==attr.value)target.setAttribute(attr.name,attr.value);
    }
    if(!source.children.length){if(target.textContent!==source.textContent)target.textContent=source.textContent;return;}
    const available=[...target.children];
    let cursor=target.firstElementChild;
    for(const child of source.children){
      const match=available.find(node=>identity(node)===identity(child));
      const node=match??document.importNode(child,true);
      if(match)available.splice(available.indexOf(match),1);
      if(node!==cursor)target.insertBefore(node,cursor);
      if(match)sync(node,child);
      cursor=node.nextElementSibling;
    }
    for(const node of available)node.remove();
  }
  sync(current,parsed);
}
