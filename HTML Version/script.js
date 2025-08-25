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
  
  /* -------------------- 2. DOM REFS ---------------------------------- */
  const diagram = document.getElementById('diagram');
  const canvas  = document.getElementById('links');
  const ctx     = canvas.getContext('2d');
  const nodesEl = d3.select('#nodes');
  const infoEl  = d3.select('#info');
  
  /* -------------------- 3. GEOMETRY (adaptive, без масштабирования) -- */
  let NODE_W_WIDE, NODE_W, NODE_H, OVAL_W, OVAL_H, LIC_W, LIC_H;
  let DX, DY;                        // шаг d3.tree()
  let CANVAS_W, CANVAS_H;            // логический размер (viewBox-эквивалент)
  let DUR = 220;                     // длительность «движения» узлов
  const PAD = 40;                    // внутренний отступ
  
  function computeLayoutMetrics(){
    const rect = diagram.getBoundingClientRect();
    // Чуть крупнее, как просили
    if (rect.width <= 480){               // телефон
      CANVAS_W = 800;  CANVAS_H = 1000;
      NODE_W_WIDE = 160; NODE_W = 130; NODE_H = 50;
      OVAL_W = 80;  OVAL_H = 36;  LIC_W = 110; LIC_H = 26;
      DX = NODE_W + 36; DY = 112;
      DUR = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160;
    } else if (rect.width <= 1024){       // планшет / малый десктоп
      CANVAS_W = 1100; CANVAS_H = 1000;
      NODE_W_WIDE = 190; NODE_W = 150; NODE_H = 54;
      OVAL_W = 90;  OVAL_H = 38;  LIC_W = 120; LIC_H = 28;
      DX = NODE_W + 40; DY = 118;
      DUR = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
    } else {                               // широкий экран
      CANVAS_W = 1400; CANVAS_H = 1050;
      NODE_W_WIDE = 210; NODE_W = 170; NODE_H = 58;
      OVAL_W = 100; OVAL_H = 40;  LIC_W = 130; LIC_H = 30;
      DX = NODE_W + 44; DY = 124;
      DUR = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
    }
  
    // Подгоняем canvas под реальный CSS‑размер контейнера (без скейла содержимого)
    canvas.width  = Math.round(rect.width);
    canvas.height = Math.round(rect.height);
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
  
  function defaultInfo(d){
    if(d.data.type === "license")  return "Mögliche Lizenzen für das Projekt/die Baugruppe";
    if(d.data.type === "strategy") return "Strategische Möglichkeiten";
    if(d.data.type === "answerGroup")
        return "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?";
    return d.data.info || "";
  }
  
  /* -------------------- 5. INFO (HTML) ------------------------------- */
  function showInfoHtml(d, shiftX, shiftY){
    infoEl.selectAll("*").remove();
  
    const text = (d.data.info || defaultInfo(d)).replace(/<br\s*\/?>/gi,"\n");
    const div  = infoEl.append("div").attr("class","info-bubble");
  
    // Позиционируем слева от узла, по центру его высоты
    const x = d.x + shiftX - 16; // предварительно, ширину учтём после вставки
    const y = d.y + shiftY + boxH(d)/2;
  
    div.text(text);
    // После рендера узнаем размеры, чтобы точно поставить слева от узла
    requestAnimationFrame(()=>{
      const bb = div.node().getBoundingClientRect();
      const host = diagram.getBoundingClientRect();
      const left = x - bb.width - 24; // GAP=24
      const top  = y - bb.height/2;
      div.style("left", (left - host.left) + "px");
      div.style("top",  (top  - host.top)  + "px");
    });
  }
  
  /* -------------------- 6. STATE HELPERS ----------------------------- */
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
  
  /* -------------------- 7. CLICK ------------------------------------ */
  function click(e, d){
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
        d.children = splitLic(d.data.license).map((lic, i) => {
          const h = d3.hierarchy({
            id:`${d.data.id}_lic_${i}`, type:"license", label:lic, color:licColor(lic)
          });
          h.depth = d.depth + 1; h.parent = d; return h;
        });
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
  
    render(needUpdate, d);
  }
  
  /* -------------------- 8. RENDER (HTML + canvas) -------------------- */
  const root = d3.hierarchy(tree, d=>d.children);
  root.x0=root.y0=0;
  root.descendants().forEach(collapseAll);
  
  function render(source, infoNode){
    // 1) layout
    d3.tree().nodeSize([DX, DY])
      .separation((a,b)=> (a.parent!==b.parent)?1:Math.max((boxW(a)+boxW(b))/(2*DX),1))
      (root);
  
    // центр Ja/Nein
    if(root.children?.length===2 && !root._focusedChild){
      const [l,r]=root.children,dx=root.x-(l.x+r.x)/2;
      if(dx){l.each(n=>n.x+=dx);r.each(n=>n.x+=dx);}
    }
    // выпрямление и центрирование строк
    const post = root.descendants().slice().reverse();
    post.forEach(straighten); post.forEach(centerRow);
  
    // 2) bbox
    let xmin= 1e9, ymin= 1e9, xmax=-1e9, ymax=-1e9;
    root.descendants().forEach(d=>{
      const x0=d.x, y0=d.y, x1=d.x+boxW(d), y1=d.y+boxH(d);
      if(x0<xmin)xmin=x0; if(y0<ymin)ymin=y0;
      if(x1>xmax)xmax=x1; if(y1>ymax)ymax=y1;
    });
    const contentW = (xmax - xmin), contentH = (ymax - ymin);
  
    // 3) translate — вписываем в реальный CSS‑контейнер (без скейла)
    const r = diagram.getBoundingClientRect();
    const freeW = Math.max(r.width  - 2*PAD - contentW, 0);
    const freeH = Math.max(r.height - 2*PAD - contentH, 0);
    const shiftX = PAD + freeW/2 - xmin;   // центр по X
    const shiftY = PAD - ymin;             // прижатие к верху (можно центрировать: PAD+freeH/2 - ymin)
  
    // 4) узлы (HTML)
    const nodesSel = nodesEl
      .selectAll("div.node")
      .data(root.descendants(), d=>d.data.id);
  
    const enter = nodesSel.enter()
      .append("div")
        .attr("class", d => `node ${d.data.type}${licClass(d)}`)
        .style("left", `${(source?.x0 ?? 0)}px`)
        .style("top",  `${(source?.y0 ?? 0)}px`)
        .on("click", (ev,d)=>{ ev.stopPropagation(); click(ev,d); });
  
    enter.append("div").attr("class","label")
      .each(function(d){
        // строки текста
        const lines = d.data.type==="license" ? [d.data.label]
                    : d.data.type==="answer"  ? [d.data.label]
                    : split2(d.data.label);
        this.innerHTML = lines.map(l=>`<span>${l}</span>`).join("");
      });
  
    // размеры блоков (ширина/высота)
    nodesSel.merge(enter)
      .style("width",  d=> boxW(d) + "px")
      .style("height", d=> boxH(d) + "px");
  
    // позиционирование
    nodesSel.merge(enter)
      .transition().duration(DUR)
      .style("left", d=> (d.x + shiftX) + "px")
      .style("top",  d=> (d.y + shiftY) + "px");
  
    nodesSel.exit()
      .transition().duration(DUR/1.5)
      .style("left", (source?.x ?? 0) + "px")
      .style("top",  (source?.y ?? 0) + "px")
      .remove();
  
    // 5) линии (canvas)
    ctx.clearRect(0,0,canvas.width, canvas.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#7a9b8f";
    ctx.beginPath();
    root.links().forEach(link=>{
      const s = link.source, t = link.target;
      const x0 = s.x + shiftX + boxW(s)/2;
      const y0 = s.y + shiftY + boxH(s);
      const x1 = t.x + shiftX + boxW(t)/2;
      const y1 = t.y + shiftY;
      if (Math.abs(x1-x0) < 1){
        // прямая
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
      } else {
        // колено: вниз, горизонталь, вниз
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y1 - 10);
        ctx.lineTo(x1, y1 - 10);
        ctx.lineTo(x1, y1);
      }
    });
    ctx.stroke();
  
    // 6) инфо-блок около активного/кликнутого узла
    if (infoNode) showInfoHtml(infoNode, shiftX, shiftY);
  
    // 7) сохранить последние координаты
    root.descendants().forEach(d=>{ d.x0=d.x; d.y0=d.y; });
  }
  
  /* -------------------- 9. BOOTSTRAP + RESIZE ------------------------ */
  const rootInit = root; // (просто алиас)
  computeLayoutMetrics();
  render(rootInit); // первичный рендер
  showInfoHtml(root, PAD, PAD); // стартовая подсказка около корня
  
  // Resize: пересчитать метрики и перерисовать
  new ResizeObserver(() => {
    computeLayoutMetrics();
    render(root);  // без изменения масштаба — только перекладка
  }).observe(diagram);