/* -------------------- 1. DATA ------------------------------------- */
const tree = {
    id: "begin",
    type: "question",
    label: "Fremdkomponenten verwendet?",
    info: "Werden fremde Komponenten (Designs) verwendet?",
    children: [
      {
        id: "antwort1",
        type: "answer",
        label: "Ja",
        info: "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?",
        children: [
          {
            id: "antJaFrei",
            type: "answerGroup",
            label: "Freizügige Lizenz",
            info: "Strategische Möglichkeiten",
            children: [
              { id:"FreiVar1", type:"strategy", label:"Maximale Verbreitung", license:"CERN-OHL-P", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" },
              { id:"FreiVar2", type:"strategy", label:"Dual-Lizenzierung",    license:"CERN-OHL-S, CERN-OHL-P", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" },
              { id:"FreiVar3", type:"strategy", label:"Maximale Kontrolle",    license:"CERN-OHL-S", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" }
            ]
          },
          {
            id: "antJaSchwach",
            type: "answerGroup",
            label: "Schwache Copyleft-Lizenz",
            info: "Strategische Möglichkeiten",
            children: [
              { id:"SchwachVar1", type:"strategy", label:"Dual-Lizenzierung", license:"CERN-OHL-S, CERN-OHL-W", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" },
              { id:"SchwachVar2", type:"strategy", label:"Maximale Kontrolle", license:"CERN-OHL-S", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" }
            ]
          },
          {
            id: "antJaStark",
            type: "answerGroup",
            label: "Starke Copyleft-Lizenz",
            info: "Strategische Möglichkeiten",
            children: [
              { id:"StarkVar1", type:"strategy", label:"Maximale Kontrolle", license:"CERN-OHL-S", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" }
            ]
          }
        ]
      },
      {
        id: "antwort2",
        type: "answer",
        label: "Nein",
        info: "Strategische Möglichkeiten",
        children: [
          { id:"antNeinVer",  type:"strategy", label:"Maximale Verbreitung", license:"CERN-OHL-P", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" },
          { id:"antNeinDual", type:"strategy", label:"Dual-Lizenzierung",    license:"CERN-OHL-S, CERN-OHL-W", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" },
          { id:"antNeinMax",  type:"strategy", label:"Maximale Kontrolle",   license:"CERN-OHL-S", info:"Mögliche Lizenzen für das Projekt/die Baugruppe" }
        ]
      }
    ]
  };
  
  /* -------------------- 2. SVG LAYERS -------------------------------- */
  const svg   = d3.select("#canvas");
  const gLines= svg.append("g").attr("class","links");
  const gNodes= svg.append("g").attr("class","nodes");
  const gInfo = svg.append("g").attr("class","info");
  
  /* -------------------- 3. GEOMETRY & CANVAS (adaptive) --------------- */
  /** Размеры узлов и шага дерева — по брейкпоинтам (без масштабирования). */
  let NODE_W_WIDE, NODE_W, NODE_H, OVAL_W, OVAL_H, LIC_W, LIC_H;
  let DX, DY;                        // шаги d3.tree()
  let CANVAS_W, CANVAS_H;            // логический размер viewBox
  let DUR = 220;                     // длительность анимаций
  const PAD = 40;                    // внутренние поля холста
  
  function computeLayoutMetrics(){
    // смотрим доступную ширину контейнера (CSS width/height задаёт фактическое окно)
    const {width, height} = svg.node().getBoundingClientRect();
  
    // логический viewBox: делаем «чуть больше», чем физический пиксельный,
    // чтобы текст и ноды выглядели одинаково на разных DPR
    if (width <= 480){                // телефон
      CANVAS_W = 680;  CANVAS_H = 900;
      NODE_W_WIDE = 140; NODE_W = 108; NODE_H = 42;
      OVAL_W = 64;  OVAL_H = 28;  LIC_W = 96; LIC_H = 20;
      DX = NODE_W + 28; DY = 92;
      DUR = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160;
    } else if (width <= 1024){        // планшет / малый десктоп
      CANVAS_W = 960;  CANVAS_H = 900;
      NODE_W_WIDE = 160; NODE_W = 120; NODE_H = 44;
      OVAL_W = 70;  OVAL_H = 30;  LIC_W = 100; LIC_H = 22;
      DX = NODE_W + 32; DY = 96;
      DUR = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
    } else {                          // широкий экран
      CANVAS_W = 1200; CANVAS_H = 900;
      NODE_W_WIDE = 176; NODE_W = 132; NODE_H = 46;
      OVAL_W = 76;  OVAL_H = 32;  LIC_W = 108; LIC_H = 22;
      DX = NODE_W + 36; DY = 102;
      DUR = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
    }
  
    // фиксируем viewBox (без масштабирования содержимого по клику)
    svg.attr("viewBox", `0 0 ${CANVAS_W} ${CANVAS_H}`)
       .attr("preserveAspectRatio", "xMidYMid meet");
  }
  
  const boxW=d=> d.data.type==="license" ? LIC_W
              : d.data.id==="begin"      ? NODE_W_WIDE
              : ["antwort1","antwort2"].includes(d.data.id) ? OVAL_W
              : NODE_W;
  
  const boxH=d=> d.data.type==="license" ? LIC_H
              : ["antwort1","antwort2"].includes(d.data.id) ? OVAL_H
              : NODE_H;
  
  /* -------------------- 4. UTILS ------------------------------------- */
  function split2(txt,max=18){
    if(txt==="Dual-Lizenzierung") txt="Dual Lizenzierung";
    if(txt.length<=4) return [txt];
    if(!txt.includes(" ")){const m=Math.ceil(txt.length/2);return[txt.slice(0,m),txt.slice(m)];}
    const i=txt.lastIndexOf(" ",max); if(i>0)return[txt.slice(0,i),txt.slice(i+1)];
    const f=txt.indexOf(" ");return[txt.slice(0,f),txt.slice(f+1)];
  }
  function splitLic(s){return s.split(/,\s*/);}
  const licColor = l => l.endsWith("-P") ? "blue" : l.endsWith("-W") ? "yellow" : "green";
  function licClass(d,txt=false){
    if(d.data.type==="license") return txt?d.data.color:"";
    if(d.data.label?.startsWith?.("Dual")) return txt?"yellow":" yellow";
    if(!d.data.license) return "";
    const c=/-P\b/.test(d.data.license)?"blue":/-W\b/.test(d.data.license)?"yellow":"green";
    return txt?c:c==="blue"?" blueBox":c==="yellow"?" yellow":" greenBox";
  }
  
  function straighten(p){
    if(p.children?.length===1){
      const c=p.children[0],dx=p.x+boxW(p)/2 - (c.x+boxW(c)/2);
      if(Math.abs(dx)>1) c.each(n=>n.x+=dx);
    }
  }
  function centerRow(p){
    if(!(p.children?.length>1)) return;
    let min=Infinity,max=-Infinity;
    p.children.forEach(c=>{
      const cx=c.x+boxW(c)/2;
      if(cx<min)min=cx;if(cx>max)max=cx;
    });
    const dx=p.x+boxW(p)/2 - (min+max)/2;
    if(Math.abs(dx)>1) p.children.forEach(c=>c.each(n=>n.x+=dx));
  }
  
  function wrapLines(str, maxPx, font){
    const probe = svg.append("text").attr("font",font).attr("visibility","hidden");
    const out=[], words=str.split(/\s+/);
    let line="";
    words.forEach(w=>{
      probe.text(line ? line+" "+w : w);
      if (probe.node().getComputedTextLength() > maxPx){
        if(line) out.push(line);
        line=w;
      }else{
        line = line ? line+" "+w : w;
      }
    });
    if(line) out.push(line);
    probe.remove();
    return out;
  }
  
  function defaultInfo(d){
    if(d.data.type === "license")  return "Mögliche Lizenzen für das Projekt/die Baugruppe";
    if(d.data.type === "strategy") return "Strategische Möglichkeiten";
    if(d.data.type === "answerGroup")
        return "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?";
    return d.data.info || "";
  }
  
  /* -------------------- 5. INFO PANEL -------------------------------- */
  function showInfoSvg(d){
    const GAP   = 40, MAX_W = 220, FS = 13, LH = 15,
          FONT  = `${FS}px "Open Sans",Arial`;
  
    gInfo.selectAll("*").remove();
  
    const raw   = (d.data.info || defaultInfo(d)).replace(/<br\s*\/?>/gi,"\n");
    const lines = raw.split(/\n+/).flatMap(p => wrapLines(p, MAX_W, FONT));
  
    const tmp = svg.append("text").attr("font",FONT).attr("visibility","hidden");
    let maxLineW = 0;
    lines.forEach(l=>{ tmp.text(l); maxLineW = Math.max(maxLineW, tmp.node().getComputedTextLength()); });
    tmp.remove();
  
    const blockW = maxLineW;
    const blockH = lines.length*LH;
    const x      = d.x - GAP - blockW;
    const y      = d.y + boxH(d)/2 - blockH/2;
  
    const g = gInfo.append("g").attr("transform",`translate(${x},${y})`);
    g.selectAll("text")
     .data(lines)
     .enter()
     .append("text")
       .attr("x",0).attr("y",(l,i)=> (i+0.8)*LH)
       .attr("font",FONT).attr("fill","#000")
       .text(l=>l);
  }
  
  /* -------------------- 6. STATE HELPERS ------------------------------ */
  function restoreFocus(n){
    if (n._focusedChild) {
      if (Array.isArray(n._savedChildren)) n.children = n._savedChildren;
      n._focusedChild  = null;
      n._savedChildren = null;
    }
  }
  function collapseAll(d){
    if(d.children){
      d._children=d.children;
      d._children.forEach(collapseAll);
      d.children=null;
    }
  }
  function purgeLicenses(n){
    if (n.children)  n.children  = n.children .filter(c => c.data.type !== "license");
    if (n._children) n._children = n._children.filter(c => c.data.type !== "license");
    (n.children  || []).forEach(purgeLicenses);
    (n._children || []).forEach(purgeLicenses);
  }
  function resetStrategy(n){
    purgeLicenses(n);
    if (n.children) { n._children = n.children; n.children  = null; }
  }
  function collapseDeep(n){
    restoreFocus(n);
    if (n.children) {
      n.children.forEach(collapseDeep);
      n._children = n.children;
      n.children  = null;
    }
    if (n._children) {
      n._children.forEach(c=>{
        restoreFocus(c);
        purgeLicenses(c);
        collapseDeep(c);
      });
    }
  }
  
  /* -------------------- 7. CLICK (как договаривались) ----------------- */
  function click(e, d) {
    let needUpdate = null;
  
    if (d.data.type === "strategy") {
      restoreFocus(d);
      purgeLicenses(d);
  
      const p = d.parent;
      if (p && p._focusedChild !== d) {
        p._savedChildren = p.children.slice();
        p._focusedChild  = d;
        p.children       = [d];
        if (d._children) { d.children = d._children; d._children = null; }
        d.children?.forEach(node => { purgeLicenses(node); collapseDeep(node); });
      }
  
      if (d.children && d.children.length && d.children[0].data.type === "license") {
        d._children = d.children; d.children  = null;
      } else {
        const licNodes = splitLic(d.data.license).map((lic, i) => {
          const licData = { id:`${d.data.id}_lic_${i}`, type:"license", label:lic, color:licColor(lic) };
          const h = d3.hierarchy(licData); h.depth = d.depth + 1; h.parent = d; return h;
        });
        if (d.children && d.children.length) d._children = d.children;
        d.children = licNodes;
      }
      needUpdate = p || d;
    }
    else if (d._focusedChild) {
      d.children        = d._savedChildren;
      d._focusedChild   = null;
      d._savedChildren  = null;
      d.children.forEach(child => {
        if (child.data.type === "strategy") resetStrategy(child);
        else { purgeLicenses(child); collapseDeep(child); }
      });
      needUpdate = d;
    }
    else if (d.parent && !d.parent._focusedChild) {
      d.parent._savedChildren = d.parent.children.slice();
      d.parent._focusedChild  = d;
      d.parent.children       = [d];
      if (d._children) { d.children = d._children; d._children = null; }
      d.children?.forEach(node => { purgeLicenses(node); collapseDeep(node); });
      needUpdate = d.parent;
    }
    else {
      if (d.children) {
        restoreFocus(d);
        purgeLicenses(d);
        d._children = d.children; d.children = null;
      } else {
        if (d._children) d._children.forEach(n => { restoreFocus(n); purgeLicenses(n); });
        d.children  = d._children; d._children = null;
      }
      needUpdate = d;
    }
  
    update(needUpdate);
    showInfoSvg(d);
  }
  
  /* -------------------- 8. RENDER / UPDATE ---------------------------- */
  /** Без масштабирования: только считаем координаты и СДВИГАЕМ в рамки canvas. */
  function update(source){
    const MIN = 1;
  
    d3.tree().nodeSize([DX, DY])
      .separation((a,b)=>(a.parent!==b.parent)?1:Math.max((boxW(a)+boxW(b))/(2*DX),MIN))
      (root);
  
    // выравнивание Ja/Nein
    if(root.children?.length===2 && !root._focusedChild){
      const [l,r]=root.children,dx=root.x-(l.x+r.x)/2;
      if(dx){l.each(n=>n.x+=dx);r.each(n=>n.x+=dx);}
    }
  
    // выпрямление веток/центрирование строк
    const post=root.descendants().slice().reverse();
    post.forEach(straighten); post.forEach(centerRow);
  
    // --- вычисляем bbox содержимого в «логических» координатах
    let xmin= 1e9, ymin= 1e9, xmax=-1e9, ymax=-1e9;
    root.descendants().forEach(d=>{
      const x0=d.x, y0=d.y, x1=d.x+boxW(d), y1=d.y+boxH(d);
      if(x0<xmin)xmin=x0; if(y0<ymin)ymin=y0;
      if(x1>xmax)xmax=x1; if(y1>ymax)ymax=y1;
    });
  
    // желаемые габариты внутри фиксированного холста (без масштабирования):
    const contentW = (xmax - xmin);
    const contentH = (ymax - ymin);
  
    // сдвигаем контент так, чтобы он лежал в CANVAS с отступами PAD
    const freeW = Math.max(CANVAS_W - 2*PAD - contentW, 0);
    const freeH = Math.max(CANVAS_H - 2*PAD - contentH, 0);
  
    const shiftX = PAD + freeW/2 - xmin;   // центрируем по ширине (если помещается)
    const shiftY = PAD - ymin;             // по высоте прижимаем к верху (или тоже центрировать — на вкус)
  
    // применяем СДВИГ (без скейла!)
    // делаем это анимацией transform у групп нод и линий
    const t = d3.transition().duration(DUR);
    gNodes.transition(t).attr("transform", `translate(${shiftX},${shiftY})`);
    gLines.transition(t).attr("transform", `translate(${shiftX},${shiftY})`);
    gInfo .transition(t).attr("transform", `translate(${shiftX},${shiftY})`);
  
    // LINES: обычная отрисовка
    gLines.selectAll("path")
      .data(root.links(), d=>d.target.data.id)
      .join(
        enter=>enter.append("path").attr("class","link")
                   .attr("d",d=>diag({source,target:source}))
                   .call(p=>p.transition().duration(DUR).attr("d",diag)),
        update=>update.transition().duration(DUR).attr("d",diag),
        exit  =>exit.transition().duration(DUR/1.5)
                   .attr("d",d=>diag({source,target:source})).remove()
      );
  
    // NODES
    const node=gNodes.selectAll("g.node")
        .data(root.descendants(), d=>d.data.id);
  
    const enter=node.enter().append("g")
        .attr("class",d=>"node "+d.data.type+licClass(d))
        .attr("transform",`translate(${source.x0??source.x},${source.y0??source.y})`)
        .on("click",click);
  
    enter.filter(d=>d.data.type!=="license").append("rect")
        .attr("width",boxW).attr("height",boxH)
        .attr("rx",d=>d.data.type==="answer"?20:4)
        .attr("ry",d=>d.data.type==="answer"?20:4);
  
    enter.each(function(d){
      const lines= d.data.type==="license"? [d.data.label]
                 : d.data.type==="answer" ? [d.data.label]
                 : split2(d.data.label);
      const g=d3.select(this),lh=14;
      const t=g.append("text")
        .attr("text-anchor","middle").attr("dominant-baseline","middle")
        .attr("x",boxW(d)/2).attr("y",boxH(d)/2-(lines.length-1)*lh/2)
        .attr("fill", d.data.type==="license"
                       ? (d.data.color==="yellow"?"#d4a400"
                         :d.data.color==="blue"  ?"#3d78bf"
                         :"#4f7015")
                       : null)
        .attr("font-weight",d.data.type==="license"?"700":null);
      t.selectAll("tspan").data(lines).enter().append("tspan")
        .attr("x",boxW(d)/2).attr("dy",(l,i)=>i?lh:0).text(l=>l);
    });
  
    node.merge(enter).transition().duration(DUR)
        .attr("transform",d=>`translate(${d.x},${d.y})`);
    node.exit().transition().duration(DUR/1.5)
        .attr("transform",d=>`translate(${source.x},${source.y})`).remove();
  
    root.descendants().forEach(d=>{d.x0=d.x;d.y0=d.y;});
  }
  
  /* -------------------- 9. LINK PATH --------------------------------- */
  function diag(d){
    const x0=d.source.x+boxW(d.source)/2,
          y0=d.source.y+boxH(d.source),
          x1=d.target.x+boxW(d.target)/2,
          y1=d.target.y;
    return Math.abs(x1-x0)<1
        ? `M${x0},${y0} V${y1}`
        : `M${x0},${y0} V${y1-10} H${x1} V${y1}`;
  }
  
  /* -------------------- 10. BOOTSTRAP & RESIZE ------------------------ */
  const root=d3.hierarchy(tree,d=>d.children);
  
  // первичная инициализация
  computeLayoutMetrics();
  root.x0=root.y0=0;
  root.descendants().forEach(collapseAll);
  update(root);
  showInfoSvg(root);
  
  // адаптация к ресайзу: пересчитываем метрики и просто ПЕРЕРИСОВЫВАЕМ (без скейла)
  const ro = new ResizeObserver(() => {
    computeLayoutMetrics();
    update(root);
  });
  ro.observe(svg.node());