/* -------------------- 1. DATA ------------------------------------- */
const tree = {
    id: "begin",
    type: "question",
    label: "Fremdkomponenten verwendet?",
    info: "Werden fremde Komponenten (Designs) verwendet?",
    children: [
      /* ─── JA ──────────────────────────────────────────────────────── */
      {
        id: "antwort1",
        type: "answer",
        label: "Ja",
        info: "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?",
        children: [
          /* ---- Freizügige Lizenz ----------------------------------- */
          {
            id: "antJaFrei",
            type: "answerGroup",
            label: "Freizügige Lizenz",
            info:
              "Strategische Möglichkeiten",
            children: [
              {
                id: "FreiVar1",
                type: "strategy",
                label: "Maximale Verbreitung",
                license: "CERN-OHL-P",
                info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
              },
              {
                id: "FreiVar2",
                type: "strategy",
                label: "Dual-Lizenzierung",
                license: "CERN-OHL-S, CERN-OHL-P",
                info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
              },
              {
                id: "FreiVar3",
                type: "strategy",
                label: "Maximale Kontrolle",
                license: "CERN-OHL-S",
                info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
              }
            ]
          },
  
          /* ---- Schwache Copyleft-Lizenz ---------------------------- */
          {
            id: "antJaSchwach",
            type: "answerGroup",
            label: "Schwache Copyleft-Lizenz",
            info:
              "Strategische Möglichkeiten",
            children: [
              {
                id: "SchwachVar1",
                type: "strategy",
                label: "Dual-Lizenzierung",
                license: "CERN-OHL-S, CERN-OHL-W",
                info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
              },
              {
                id: "SchwachVar2",
                type: "strategy",
                label: "Maximale Kontrolle",
                license: "CERN-OHL-S",
                info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
              }
            ]
          },
  
          /* ---- Starke Copyleft-Lizenz ------------------------------ */
          {
            id: "antJaStark",
            type: "answerGroup",
            label: "Starke Copyleft-Lizenz",
            info:
              "Strategische Möglichkeiten",
            children: [
              {
                id: "StarkVar1",
                type: "strategy",
                label: "Maximale Kontrolle",
                license: "CERN-OHL-S",
                info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
              }
            ]
          }
        ]
      },
  
      /* ─── NEIN ───────────────────────────────────────────────────── */
      {
        id: "antwort2",
        type: "answer",
        label: "Nein",
        info: "Strategische Möglichkeiten",
        children: [
          {
            id: "antNeinVer",
            type: "strategy",
            label: "Maximale Verbreitung",
            license: "CERN-OHL-P",
            info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
          },
          {
            id: "antNeinDual",
            type: "strategy",
            label: "Dual-Lizenzierung",
            license: "CERN-OHL-S, CERN-OHL-W",
            info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
          },
          {
            id: "antNeinMax",
            type: "strategy",
            label: "Maximale Kontrolle",
            license: "CERN-OHL-S",
            info: "Mögliche Lizenzen für das Projekt/die Baugruppe"
          }
        ]
      }
    ]
  };
  
  /* -------------------- 2. GEOMETRY ---------------------------------- */
  const NODE_W_WIDE=160,NODE_W=120,NODE_H=44,
        OVAL_W=70,  OVAL_H=30, LIC_W=100,LIC_H=22;
  
  const boxW=d=> d.data.type==="license" ? LIC_W
              : d.data.id==="begin"      ? NODE_W_WIDE
              : ["antwort1","antwort2"].includes(d.data.id) ? OVAL_W
              : NODE_W;
  const boxH=d=> d.data.type==="license" ? LIC_H
              : ["antwort1","antwort2"].includes(d.data.id) ? OVAL_H
              : NODE_H;
  
  /* -------------------- 3. UTILS ------------------------------------- */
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
    if(d.data.label.startsWith("Dual")) return txt?"yellow":" yellow";
    if(!d.data.license) return "";
    const c=/-P\b/.test(d.data.license)?"blue":/-W\b/.test(d.data.license)?"yellow":"green";
    return txt?c:c==="blue"?" blueBox":c==="yellow"?" yellow":" greenBox";
  }
  
  /* -------------------- 4. SVG LAYERS -------------------------------- */
  const svg=d3.select("#canvas"),
        gLines=svg.append("g").attr("class","links"),
        gNodes=svg.append("g").attr("class","nodes");
        gInfo  = svg.append("g").attr("class","info"); 
  
  /* -------------------- 5. BUILD TREE -------------------------------- */
  const root=d3.hierarchy(tree,d=>d.children);
  root.x0=root.y0=0;
  root.descendants().forEach(collapseAll);
  update(root);
  showInfoSvg(root); 
  
  /* -------------------- 6. HELPERS ----------------------------------- */
  function restoreFocus(n){
    if (n._focusedChild) {
      if (Array.isArray(n._savedChildren)) {
        n.children = n._savedChildren;   // вернуть полный набор детей
      }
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
  function collapseDeep(n){
    // 1) вернуть нормальных детей, если был «фокус»
    restoreFocus(n);
  
    // 2) рекурсивно пройти по текущим children
    if (n.children) {
      n.children.forEach(collapseDeep);
      n._children = n.children;   // спрятать поддерево
      n.children  = null;
    }
  
    // 3) на всякий случай пройтись и по _children (глубже)
    if (n._children) {
      n._children.forEach(c=>{
        // важно: даже в скрытых поддеревьях снимаем фокусные пометки
        restoreFocus(c);
        // лицензии в глубине мы не создаём заранее, но на всякий случай чистим:
        purgeLicenses(c);
        // продолжаем сворачивание вниз
        collapseDeep(c);
      });
    }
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
    // создаём «невидимый» SVG-текст, чтобы точно мерить ширину
    const probe = svg.append("text")
                     .attr("font",font)
                     .attr("visibility","hidden");
  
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
  
  /* ➋ — замените текущую showInfoSvg на ЭТУ версию */
function showInfoSvg(d){
    const GAP   = 40,            // расстояние от текста до узла
          MAX_W = 220,           // макс ширина одной строки
          FS    = 13,            // font-size
          LH    = 15,            // line-height
          FONT  = `${FS}px "Open Sans",Arial`;
  
    // очищаем info-слой
    gInfo.selectAll("*").remove();
  
    // исходный абзац
    const raw = (d.data.info || defaultInfo(d))
                  .replace(/<br\s*\/?>/gi,"\n");
  
    // разбиваем каждый параграф на строки, не длиннее MAX_W
    const lines = raw.split(/\n+/)
                     .flatMap(p => wrapLines(p, MAX_W, FONT));
  
    // реальная ширина блока = ширина самой длинной строки
    const tmp    = svg.append("text")
                      .attr("font",FONT)
                      .attr("visibility","hidden");
    let maxLineW = 0;
    lines.forEach(l=>{
       tmp.text(l);
       maxLineW = Math.max(maxLineW, tmp.node().getComputedTextLength());
    });
    tmp.remove();
  
    const blockW = maxLineW;                 // без лишнего воздуха
    const blockH = lines.length*LH;
    const x      = d.x - GAP - blockW;       // ⇦ постоянный зазор
    const y      = d.y + boxH(d)/2 - blockH/2;
  
    const g = gInfo.append("g")
                   .attr("transform",`translate(${x},${y})`);
  
    g.selectAll("text")
     .data(lines)
     .enter()
     .append("text")
       .attr("x",0)
       .attr("y",(l,i)=> (i+0.8)*LH)
       .attr("font",FONT)
       .attr("fill","#000")
       .text(l=>l);
  }
  function resetStrategy(n){
    // убрать динамически созданные лицензии на всех уровнях
    purgeLicenses(n);
  
    // если сейчас раскрыто – складываем назад в _children
    if (n.children) {
      n._children = n.children;
      n.children  = null;
    }
    // если уже было свернуто – ничего не делаем
  }
  function purgeLicenses(n){
    if (n.children) {
      n.children = n.children.filter(c => c.data.type !== "license");
    }
    if (n._children) {
      n._children = n._children.filter(c => c.data.type !== "license");
    }
    (n.children  || []).forEach(purgeLicenses);
    (n._children || []).forEach(purgeLicenses);
  }
  
  
/* -------------------- 7. CLICK ------------------------------------- */
function click(e, d) {
    let needUpdate = null; // кого перерисовывать в итоге
  
    /* 1) Стратегия: фокус + показать/спрятать лицензии ------------------ */
    if (d.data.type === "strategy") {
      // Сначала убедимся, что на текущем уровне нет «висячего» фокуса/лицензий
      restoreFocus(d);          // снимает фокус с самого d, если вдруг был (редко)
      purgeLicenses(d);         // чистим старые лицензии под стратегией
  
      const p = d.parent;
      if (p) {
        // Если родитель ещё не сфокусирован на этой стратегии — сфокусировать
        if (p._focusedChild !== d) {
          // Сохранить исходных детей родителя и оставить только выбранного
          p._savedChildren = p.children.slice();
          p._focusedChild  = d;
          p.children       = [d];
          // Развернуть выбранную стратегию (если была в _children)
          if (d._children) { d.children = d._children; d._children = null; }
          // Ниже стратегии всё аккуратно сворачиваем (кроме лицензий, их создадим заново)
          d.children?.forEach(node => { purgeLicenses(node); collapseDeep(node); });
        }
      }
  
      // Тоггл лицензий на самой стратегии
      if (d.children && d.children.length && d.children[0].data.type === "license") {
        // Лицензии уже раскрыты → спрятать
        d._children = d.children;
        d.children  = null;
      } else {
        // Создаём свежий набор лицензий
        const licNodes = splitLic(d.data.license).map((lic, i) => {
          const licData = {
            id    : `${d.data.id}_lic_${i}`,
            type  : "license",
            label : lic,
            color : licColor(lic)
          };
          const h = d3.hierarchy(licData);
          h.depth  = d.depth + 1;
          h.parent = d;
          return h;
        });
        // Если под стратегией уже были какие‑то дети (не лицензии) — сохраняем их и прячем,
        // показываем только лицензии (ожидаемое поведение шага выбора).
        if (d.children && d.children.length) {
          d._children = d.children;
        }
        d.children = licNodes;
      }
  
      needUpdate = p || d; // перерисовываем минимум родителя, чтобы центрирование сработало
    }
  
    /* 2) Если кликнули по узлу с активным фокусом — снимаем его -------- */
    else if (d._focusedChild) {
      // вернуть исходных детей
      d.children        = d._savedChildren;
      d._focusedChild   = null;
      d._savedChildren  = null;
  
      // для каждого ребёнка: убрать лицензии,
      // стратегии не сворачиваем насильно, только чистим лицензии
      d.children.forEach(child => {
        if (child.data.type === "strategy") {
          resetStrategy(child);
        } else {
          // для answerGroup/answer идём глубже и снимаем фокусы
          purgeLicenses(child);
          collapseDeep(child);
        }
      });
  
      needUpdate = d;
    }
  
    /* 3) Фокусировка выбранного потомка (в первый раз) ----------------- */
    else if (d.parent && !d.parent._focusedChild) {
      // у родителя сохраняем "копию" детей
      d.parent._savedChildren = d.parent.children.slice();
      d.parent._focusedChild  = d;          // кто в фокусе сейчас
      d.parent.children       = [d];        // оставить только выбранного
  
      // разворачиваем выбранного, а ниже всё аккуратно сворачиваем
      if (d._children) { d.children = d._children; d._children = null; }
      d.children?.forEach(node => {
        purgeLicenses(node);
        collapseDeep(node);
      });
  
      needUpdate = d.parent;
    }
  
    /* 4) Обычное expand/collapse для остальных узлов ------------------- */
    else {
      // Перед сворачиванием всегда снимаем фокус и чистим лицензии
      if (d.children) {
        restoreFocus(d);
        purgeLicenses(d);
        d._children = d.children;
        d.children  = null;
      } else {
        // Перед разворачиванием — тоже снимаем возможные "висячие" фокусы внутри
        if (d._children) {
          d._children.forEach(n => { restoreFocus(n); purgeLicenses(n); });
        }
        d.children  = d._children;
        d._children = null;
      }
      needUpdate = d;
    }
  
    // Итоговая перерисовка + обновление инфоблока
    update(needUpdate);
    showInfoSvg(d);
  }
  /* -------------------- 8. UPDATE ------------------------------------ */
  function update(source){
    const DX=NODE_W+28,DY=95,MIN=1,DUR=250,PAD=40;
  
    d3.tree().nodeSize([DX,DY])
      .separation((a,b)=>(a.parent!==b.parent)?1:Math.max((boxW(a)+boxW(b))/(2*DX),MIN))
      (root);
  
    /* центр Ja/Nein */
    if(root.children?.length===2 && !root._focusedChild){
      const [l,r]=root.children,dx=root.x-(l.x+r.x)/2;
      if(dx){l.each(n=>n.x+=dx);r.each(n=>n.x+=dx);}
    }
  
    /* вертикаль и симметрия */
    const post=root.descendants().slice().reverse();
    post.forEach(straighten); post.forEach(centerRow);
  
    /* viewBox */
    let xmin=1e9,ymin=1e9,xmax=-1e9,ymax=-1e9;
    root.descendants().forEach(d=>{
      const x0=d.x,y0=d.y,x1=d.x+boxW(d),y1=d.y+boxH(d);
      if(x0<xmin)xmin=x0;if(y0<ymin)ymin=y0;
      if(x1>xmax)xmax=x1;if(y1>ymax)ymax=y1;
    });
    svg.attr("viewBox",[xmin-PAD,ymin-PAD,(xmax-xmin)+PAD*2,(ymax-ymin)+PAD*2].join(" "));
  
    /* LINES ------------------------------------------------------------ */
    gLines.selectAll("path")
      .data(root.links(),d=>d.target.data.id)
      .join(
        enter=>enter.append("path").attr("class","link")
                   .attr("d",d=>diag({source,target:source}))
                   .call(p=>p.transition().duration(DUR).attr("d",diag)),
        update=>update.transition().duration(DUR).attr("d",diag),
        exit  =>exit.transition().duration(DUR/1.5)
                   .attr("d",d=>diag({source,target:source})).remove()
      );
  
    /* NODES ------------------------------------------------------------ */
    const node=gNodes.selectAll("g.node")
        .data(root.descendants(),d=>d.data.id);
  
    const enter=node.enter().append("g")
        .attr("class",d=>"node "+d.data.type+licClass(d))
        .attr("transform",`translate(${source.x0},${source.y0})`)
        .on("click",click);
  
    /* прямоугольники (кроме license) */
    enter.filter(d=>d.data.type!=="license").append("rect")
        .attr("width",boxW).attr("height",boxH)
        .attr("rx",d=>d.data.type==="answer"?20:4)
        .attr("ry",d=>d.data.type==="answer"?20:4);
  
    /* текст */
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
  
  /* диагональ --------------------------------------------------------- */
  function diag(d){
    const x0=d.source.x+boxW(d.source)/2,
          y0=d.source.y+boxH(d.source),
          x1=d.target.x+boxW(d.target)/2,
          y1=d.target.y;
    return Math.abs(x1-x0)<1
        ? `M${x0},${y0} V${y1}`
        : `M${x0},${y0} V${y1-10} H${x1} V${y1}`;
  }
  
  /* ZOOM --------------------------------------------------------------- */
  svg.call(
    d3.zoom().scaleExtent([0.5,2]).on("zoom",({transform})=>{
      gNodes.attr("transform",transform);
      gLines.attr("transform",transform);
      gInfo .attr("transform",transform);
    })
  );