//* -------------------- 1) DATA ----------------------------------------- *
// Tree model. Every node has: id, type, label, optional info and children.
const decisionTreeData = {
  id: "begin",                      // Unique identifier of the root node
  type: "question",                 // Node category (drives styling)
  label: "Fremdkomponenten verwendet?", // Visible title inside the box
  info: "Werden fremde Komponenten (Designs) verwendet?", // Side info text
  children: [                       // First level: answers “Ja / Nein”
    {
      id: "antwort1",               // “yes” branch id
      type: "answer",               // Category = answer -> drawn as pill/oval
      label: "Ja",                  // Visible text
      info: "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?", // Side info
      children: [                   // Under “Ja” come three groups
        {
          id: "antJaFrei",          // Free license group id
          type: "answerGroup",      // Category = group -> dark green box
          label: "Freizügige Lizenz",
          info: "Strategische Möglichkeiten",
          children: [               // Strategies underneath that group
            { id: "FreiVar1", type: "strategy", label: "Maximale Verbreitung", license: "CERN-OHL-P", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" },
            { id: "FreiVar2", type: "strategy", label: "Dual-Lizenzierung", license: "CERN-OHL-S, CERN-OHL-P", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" },
            { id: "FreiVar3", type: "strategy", label: "Maximale Kontrolle", license: "CERN-OHL-S", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" }
          ]
        },
        {
          id: "antJaSchwach",       // Weak copyleft group id
          type: "answerGroup",
          label: "Schwache Copyleft-Lizenz",
          info: "Strategische Möglichkeiten",
          children: [
            { id: "SchwachVar1", type: "strategy", label: "Dual-Lizenzierung", license: "CERN-OHL-S, CERN-OHL-W", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" },
            { id: "SchwachVar2", type: "strategy", label: "Maximale Kontrolle", license: "CERN-OHL-S", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" }
          ]
        },
        {
          id: "antJaStark",         // Strong copyleft group id
          type: "answerGroup",
          label: "Starke Copyleft-Lizenz",
          info: "Strategische Möglichkeiten",
          children: [
            { id: "StarkVar1", type: "strategy", label: "Maximale Kontrolle", license: "CERN-OHL-S", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" }
          ]
        }
      ]
    },
    {
      id: "antwort2",               // “no” branch id
      type: "answer",
      label: "Nein",
      info: "Strategische Möglichkeiten",
      children: [                   // Strategies directly under “Nein”
        { id: "antNeinVer", type: "strategy", label: "Maximale Verbreitung", license: "CERN-OHL-P", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" },
        { id: "antNeinDual", type: "strategy", label: "Dual-Lizenzierung", license: "CERN-OHL-S, CERN-OHL-W", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" },
        { id: "antNeinMax", type: "strategy", label: "Maximale Kontrolle", license: "CERN-OHL-S", info: "Mögliche Lizenzen für das Projekt/die Baugruppe" }
      ]
    }
  ]
};

//* -------------------- 2) SVG LAYERS ---------------------------------- *
// Main SVG root selection (expects <svg id="canvas"> in HTML).
const svgRoot = d3.select("#canvas");                      // SVG container
// Dedicated group for links/edges; drawing order: links go behind nodes.
const layerLinksGroup = svgRoot.append("g").attr("class", "links");
// Group that will hold all node <g> elements.
const layerNodesGroup = svgRoot.append("g").attr("class", "nodes");
// Optional group for an info panel rendered as SVG text.
const layerInfoGroup = svgRoot.append("g").attr("class", "info");

//* -------------------- 3) GEOMETRY & CANVAS (adaptive) ---------------- *
// Node sizes and layout grid steps will be computed per breakpoint.
let NODE_WIDTH_WIDE, NODE_WIDTH, NODE_HEIGHT, OVAL_WIDTH, OVAL_HEIGHT, LICENSE_WIDTH, LICENSE_HEIGHT; // node sizes
let NODE_STEP_X, NODE_STEP_Y;                                 // d3.tree() steps (x,y)
let CANVAS_WIDTH, CANVAS_HEIGHT;                              // logical viewBox size
let ANIM_DURATION = 220;                                      // base animation duration (ms)
const CANVAS_PADDING = 40;                                    // inner padding for centering

// Compute sizes and layout grid based on the current rendered SVG size.
function computeLayoutMetrics() {
  // Read physical pixel size of the SVG element (after CSS).
  const { width, height } = svgRoot.node().getBoundingClientRect();

  // Choose a logical viewBox (kept constant across DPRs) + geometry.
  if (width <= 480) {                             // Mobile/narrow
    CANVAS_WIDTH = 680; CANVAS_HEIGHT = 900;     // logical drawing area
    NODE_WIDTH_WIDE = 140; NODE_WIDTH = 108; NODE_HEIGHT = 42; // boxes
    OVAL_WIDTH = 64; OVAL_HEIGHT = 28; LICENSE_WIDTH = 96; LICENSE_HEIGHT = 20;
    NODE_STEP_X = NODE_WIDTH + 28; NODE_STEP_Y = 92;           // tree grid
    ANIM_DURATION = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160;
  } else if (width <= 1024) {                     // Tablet / small desktop
    CANVAS_WIDTH = 960; CANVAS_HEIGHT = 900;
    NODE_WIDTH_WIDE = 160; NODE_WIDTH = 120; NODE_HEIGHT = 44;
    OVAL_WIDTH = 70; OVAL_HEIGHT = 30; LICENSE_WIDTH = 100; LICENSE_HEIGHT = 22;
    NODE_STEP_X = NODE_WIDTH + 32; NODE_STEP_Y = 96;
    ANIM_DURATION = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
  } else {                                        // Wide desktop
    CANVAS_WIDTH = 1200; CANVAS_HEIGHT = 900;
    NODE_WIDTH_WIDE = 176; NODE_WIDTH = 132; NODE_HEIGHT = 46;
    OVAL_WIDTH = 76; OVAL_HEIGHT = 32; LICENSE_WIDTH = 108; LICENSE_HEIGHT = 22;
    NODE_STEP_X = NODE_WIDTH + 36; NODE_STEP_Y = 102;
    ANIM_DURATION = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
  }

  // Apply a fixed viewBox so we can pan content inside without scaling it.
  svgRoot
    .attr("viewBox", `0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`)
    .attr("preserveAspectRatio", "xMidYMid meet");
}

// Width helper: returns the box width for the given hierarchy node.
const getNodeWidth = node =>
  node.data.type === "license" ? LICENSE_WIDTH
    : node.data.id === "begin" ? NODE_WIDTH_WIDE
      : (["antwort1", "antwort2"].includes(node.data.id) ? OVAL_WIDTH : NODE_WIDTH);

// Height helper: returns the box height for the given hierarchy node.
const getNodeHeight = node =>
  node.data.type === "license" ? LICENSE_HEIGHT
    : (["antwort1", "antwort2"].includes(node.data.id) ? OVAL_HEIGHT : NODE_HEIGHT);

//* -------------------- 4) UTILS --------------------------------------- *
// Split a label into two lines (rough heuristic for German words).
function splitIntoTwoLines(text, maxChars = 18) {
  if (text === "Dual-Lizenzierung") text = "Dual Lizenzierung";        // soft hyphen
  if (text.length <= 4) return [text];                                 // very short → one line
  if (!text.includes(" ")) {                                           // no spaces -> split middle
    const mid = Math.ceil(text.length / 2);
    return [text.slice(0, mid), text.slice(mid)];
  }
  const cut = text.lastIndexOf(" ", maxChars);                          // try cut before limit
  if (cut > 0) return [text.slice(0, cut), text.slice(cut + 1)];
  const firstSpace = text.indexOf(" ");                                 // fallback: first space
  return [text.slice(0, firstSpace), text.slice(firstSpace + 1)];
}

// Split license string like "CERN-OHL-S, CERN-OHL-W" -> ["CERN-OHL-S","CERN-OHL-W"]
function splitLicenseList(listStr) { return listStr.split(/,\s*/); }

// Map single license token to color-key used by CSS.
const getLicenseColor = token =>
  token.endsWith("-P") ? "blue" : token.endsWith("-W") ? "yellow" : "green";

// Return CSS modifier class(es) for a node based on its licensing.
function getLicenseClass(node, forText = false) {
  // Explicit license node already has color.
  if (node.data.type === "license") return forText ? node.data.color : "";

  // Strategies titled “Dual …” are always yellow (visual language).
  if (node.data.label?.startsWith?.("Dual")) return forText ? "yellow" : " yellow";

  // For non-license nodes without license data -> no class.
  if (!node.data.license) return "";

  // Otherwise derive color from license list string.
  const color =
    /-P\b/.test(node.data.license) ? "blue" :
      /-W\b/.test(node.data.license) ? "yellow" : "green";

  // For text we return the color name; for boxes we map to a CSS class.
  return forText
    ? color
    : color === "blue" ? " blueBox"
      : color === "yellow" ? " yellow"
        : " greenBox";
}

// If a parent has a single child, shift that subtree so the child is exactly under the parent.
// This keeps the “selected path” visually vertical.
function straightenSingleChild(parentNode) {
  if (parentNode.children?.length === 1) {                         // only one child exists
    const childNode = parentNode.children[0];                      // that single child
    // Horizontal delta between parent center and child center:
    const deltaX =
      parentNode.x + getNodeWidth(parentNode) / 2 -
      (childNode.x + getNodeWidth(childNode) / 2);
    if (Math.abs(deltaX) > 1) childNode.each(n => n.x += deltaX);  // shift whole subtree
  }
}

// If a parent has many children, center the whole row under the parent.
// This reduces visual drift when siblings are very wide/narrow.
function centerSiblingsUnderParent(parentNode) {
  if (!(parentNode.children?.length > 1)) return;                  // nothing to center
  let minCenter = Infinity, maxCenter = -Infinity;                 // track left/rightmost centers
  parentNode.children.forEach(c => {
    const cx = c.x + getNodeWidth(c) / 2;                          // each child center X
    if (cx < minCenter) minCenter = cx;
    if (cx > maxCenter) maxCenter = cx;
  });
  const desiredCenter = parentNode.x + getNodeWidth(parentNode) / 2; // parent center X
  const currentCenter = (minCenter + maxCenter) / 2;               // row center
  const deltaX = desiredCenter - currentCenter;                    // amount to move row by
  if (Math.abs(deltaX) > 1) parentNode.children.forEach(c => c.each(n => n.x += deltaX));
}

// Simple multi-line text wrapper that measures text width using a hidden <text>.
function wrapTextToWidth(raw, maxPixelWidth, fontSpec) {
  const measurer = svgRoot.append("text")                // add hidden measurer text
    .attr("font", fontSpec)
    .attr("visibility", "hidden");
  const lines = [];                                      // output lines
  const words = raw.split(/\s+/);                        // tokenize by spaces
  let current = "";                                      // current growing line
  words.forEach(word => {
    measurer.text(current ? current + " " + word : word);               // try candidate
    if (measurer.node().getComputedTextLength() > maxPixelWidth) {      // too wide?
      if (current) lines.push(current);                                  // commit previous
      current = word;                                                    // start new line
    } else {
      current = current ? current + " " + word : word;                   // keep growing
    }
  });
  if (current) lines.push(current);                       // flush last line
  measurer.remove();                                      // cleanup measurer
  return lines;
}

// Fallback info text per node type when explicit node.info is missing.
function getDefaultInfoText(node) {
  if (node.data.type === "license") return "Mögliche Lizenzen für das Projekt/die Baugruppe";
  if (node.data.type === "strategy") return "Strategische Möglichkeiten";
  if (node.data.type === "answerGroup")
    return "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?";
  return node.data.info || "";
}

//* -------------------- 5) SIDE CAPTIONS (left side, auto-hide) ---------
// Draw row captions on the LEFT of the diagram. A caption is shown only
// while there are multiple visible choices in that row. Once the user
// clicks and only one option remains, the caption disappears. The last
// row ("licenses") is shown whenever license leaves are visible.
function renderSideCaptions() {
  const SIDE_GAP = 18;                   // gap between caption block and the leftmost node
  const MAX_LINE_W = 280;                // max wrap width (viewBox pixels)
  const FONT_SIZE = 13;
  const LINE_H = 15;
  const FONT_SPEC = `${FONT_SIZE}px "Open Sans", Arial`;

  // wrap helper (pixel-aware, uses hidden <text> for measurement)
  function wrap(raw) { return wrapTextToWidth(raw, MAX_LINE_W, FONT_SPEC); }

  // measure the widest wrapped line to compute caption block width
  function measureBlockWidth(lines) {
    const probe = svgRoot.append("text")
      .attr("font", FONT_SPEC)
      .attr("visibility", "hidden");
    let widest = 0;
    lines.forEach(l => {
      probe.text(l);
      widest = Math.max(widest, probe.node().getComputedTextLength());
    });
    probe.remove();
    return widest;
  }

  // clear previous captions
  layerInfoGroup.selectAll("*").remove();

  // visible nodes per current state (uses .children, not ._children)
  const visible = root.descendants();

  // collect rows by node type + the caption text for each row
  const rows = [
    {
      // Row 1: "Ja / Nein" answers (question disappears after a choice)
      nodes: visible.filter(n => n.data.type === "answer"),
      text: "Werden fremde Komponenten (Designs) verwendet?",
      showWhen: nodes => nodes.length >= 2
    },
    {
      // Row 2: groups (Freizügige / Schwache / Starke ...)
      nodes: visible.filter(n => n.data.type === "answerGroup"),
      text: "Restriktivste Lizenz (stärkstes Copyleft) der verwendeten Komponenten?",
      showWhen: nodes => nodes.length >= 2
    },
    {
      // Row 3: strategies
      nodes: visible.filter(n => n.data.type === "strategy"),
      text: "Strategische Möglichkeiten",
      showWhen: nodes => nodes.length >= 2
    },
    {
      // Row 4: licenses (shown whenever licenses are visible)
      nodes: visible.filter(n => n.data.type === "license"),
      text: "Mögliche Lizenzen für das Projekt/die Baugruppe",
      showWhen: nodes => nodes.length > 0
    }
  ];

  // render each active row caption on the LEFT side
  rows.forEach(row => {
    if (!row.nodes.length) return;
    if (!row.showWhen(row.nodes)) return; // auto-hide when a row is "resolved"

    // left edge of the row (leftmost node x)
    let minLeft = Infinity;
    // vertical center of the row (average of node centers)
    const centers = [];

    row.nodes.forEach(n => {
      const w = getNodeWidth(n), h = getNodeHeight(n);
      const left = n.x;
      if (left < minLeft) minLeft = left;
      centers.push(n.y + h / 2);
    });

    const cy = centers.reduce((a, b) => a + b, 0) / centers.length;

    // wrap + measure block
    const lines = wrap(row.text);
    const blockW = measureBlockWidth(lines);

    // place caption block to the LEFT of the row
    const cx = minLeft - SIDE_GAP - blockW;

    // draw lines (left-aligned text inside block)
    const g = layerInfoGroup.append("g")
      .attr("transform", `translate(${cx},${cy - (lines.length - 1) * LINE_H / 2})`);

    lines.forEach((line, i) => {
      g.append("text")
        .attr("x", 0)                       // start at block left
        .attr("y", i * LINE_H)
        .attr("text-anchor", "start")       // left alignment
        .attr("font", FONT_SPEC)
        .attr("fill", "#222")
        .text(line);
    });
  });
}

//* -------------------- 6) STATE HELPERS (focus / collapse) ------------- *
// Remove “focused child” state from a node (restore full children list).
function clearFocusState(node) {
  if (node._focusedChild) {                      // only when focus existed
    if (Array.isArray(node._savedChildren)) node.children = node._savedChildren; // restore all
    node._focusedChild = null;                  // clear marker
    node._savedChildren = null;                  // forget backup
  }
}

// Collapse entire tree into _children recursively (initial state & cleanups).
function collapseAllSubtrees(node) {
  if (node.children) {                           // has visible children?
    node._children = node.children;              // move them to hidden store
    node._children.forEach(collapseAllSubtrees); // recurse down
    node.children = null;                        // hide at this level
  }
}

// Remove any license leaf nodes below a node (used when switching choices).
function removeLicenseChildren(node) {
  if (node.children) node.children = node.children.filter(c => c.data.type !== "license");
  if (node._children) node._children = node._children.filter(c => c.data.type !== "license");
  (node.children || []).forEach(removeLicenseChildren);
  (node._children || []).forEach(removeLicenseChildren);
}

// Reset a “strategy” node: remove license leaves and collapse its subtree.
function resetStrategyNode(node) {
  removeLicenseChildren(node);                    // drop license leaves
  if (node.children) {                            // if had children visible
    node._children = node.children;               // move to hidden
    node.children = null;                        // hide
  }
}

// Deeply collapse a subtree, also removing focus and license leaves.
function collapseSubtreeDeep(node) {
  clearFocusState(node);                          // clear focus if any
  if (node.children) {                            // visible children?
    node.children.forEach(collapseSubtreeDeep);   // collapse deeper first
    node._children = node.children;               // store hidden
    node.children = null;                        // hide current level
  }
  if (node._children) {                           // even hidden children?
    node._children.forEach(c => {                 // clean each hidden child
      clearFocusState(c);
      removeLicenseChildren(c);
      collapseSubtreeDeep(c);
    });
  }
}

//* -------------------- 7) CLICK HANDLER (focus logic) ------------------ *
// Implements the UX: after choosing an option, hide siblings, bring the
// chosen node under parent; clicking the parent goes one step back.
function handleNodeClick(event, node) {
  let nodeToReLayout = null;                      // where to re-run layout from

  if (node.data.type === "strategy") {
    // We are at a strategy; ensure clean state before toggling licenses.
    clearFocusState(node);                        // ensure no stale focus
    removeLicenseChildren(node);                  // remove any old license leaves

    const parent = node.parent;
    if (parent && parent._focusedChild !== node) {
      parent._savedChildren = parent.children.slice(); // backup all siblings
      parent._focusedChild = node;                    // mark focus
      parent.children = [node];                  // keep only chosen one
      if (node._children) { node.children = node._children; node._children = null; } // expand
      node.children?.forEach(child => {                // clean deeper
        removeLicenseChildren(child);
        collapseSubtreeDeep(child);
      });
    }

    // Toggle license leaves under this strategy (two-line labels under box).
    if (node.children && node.children.length && node.children[0].data.type === "license") {
      node._children = node.children; node.children = null;  // hide license leaves
    } else {
      // Create license leaf nodes on the fly from node.data.license string.
      const licenseLeaves = splitLicenseList(node.data.license).map((lic, idx) => {
        const licData = { id: `${node.data.id}_lic_${idx}`, type: "license", label: lic, color: getLicenseColor(lic) };
        const licNode = d3.hierarchy(licData);           // wrap as hierarchy node
        licNode.depth = node.depth + 1;                  // keep depth consistent
        licNode.parent = node;                            // assign parent
        return licNode;
      });
      if (node.children && node.children.length) node._children = node.children; // preserve any
      node.children = licenseLeaves;                       // attach new leaves
    }

    nodeToReLayout = parent || node;                       // re-layout starting here
  }
  else if (node._focusedChild) {                           // clicked parent to go **back**
    node.children = node._savedChildren;            // restore full sibling set
    node._focusedChild = null;                           // clear focus markers
    node._savedChildren = null;
    node.children.forEach(child => {                       // clean each child subtree
      if (child.data.type === "strategy") resetStrategyNode(child);
      else { removeLicenseChildren(child); collapseSubtreeDeep(child); }
    });
    nodeToReLayout = node;
  }
  else if (node.parent && !node.parent._focusedChild) {    // choose one of siblings
    node.parent._savedChildren = node.parent.children.slice(); // backup siblings
    node.parent._focusedChild = node;                          // mark this one
    node.parent.children = [node];                        // keep only chosen one
    if (node._children) { node.children = node._children; node._children = null; } // expand
    node.children?.forEach(child => {                           // clean deeper
      removeLicenseChildren(child);
      collapseSubtreeDeep(child);
    });
    nodeToReLayout = node.parent;
  }
  else {                                                    // generic expand/collapse fallback
    if (node.children) {                                    // has visible children? collapse
      clearFocusState(node);
      removeLicenseChildren(node);
      node._children = node.children;
      node.children = null;
    } else {                                                // expand from hidden children
      if (node._children) node._children.forEach(n => { clearFocusState(n); removeLicenseChildren(n); });
      node.children = node._children;
      node._children = null;
    }
    nodeToReLayout = node;
  }

  renderAndLayout(nodeToReLayout);                          // recompute layout + redraw
  renderSideCaptions();                                    // update info panel to clicked node
}

//* -------------------- 8) RENDER / UPDATE ----------------------------- *
// Main render function: computes tree layout, recenters content inside a
// fixed viewBox, draws/updates links and nodes with transitions.
function renderAndLayout(sourceNode) {
  const MIN_SEPARATION = 1;                                // minimal sibling spacing coefficient

  // 1) Compute tree layout (x/y for each node) with nodeSize grid.
  d3.tree()
    .nodeSize([NODE_STEP_X, NODE_STEP_Y])                  // grid step for nodes
    .separation((a, b) =>                                  // sibling spacing rule
      (a.parent !== b.parent)
        ? 1
        : Math.max((getNodeWidth(a) + getNodeWidth(b)) / (2 * NODE_STEP_X), MIN_SEPARATION)
    )(root);                                               // mutate root with x/y

  // 2) Keep “Ja/Nein” symmetric until a focus is chosen.
  if (root.children?.length === 2 && !root._focusedChild) {
    const [leftChild, rightChild] = root.children;
    const deltaX = root.x - (leftChild.x + rightChild.x) / 2; // move row center to root center
    if (deltaX) { leftChild.each(n => n.x += deltaX); rightChild.each(n => n.x += deltaX); }
  }

  // 3) Post-processing: make selected path vertical and center sibling rows.
  const postOrder = root.descendants().slice().reverse(); // bottom-up order
  postOrder.forEach(straightenSingleChild);               // align single child columns
  postOrder.forEach(centerSiblingsUnderParent);           // center rows under parents

  // 4) Compute content bounds (logical coordinates) to center inside canvas.
  let xmin = 1e9, ymin = 1e9, xmax = -1e9, ymax = -1e9; // init bbox extremes
  root.descendants().forEach(n => {                       // compute bbox of all node boxes
    const x0 = n.x, y0 = n.y, x1 = n.x + getNodeWidth(n), y1 = n.y + getNodeHeight(n);
    if (x0 < xmin) xmin = x0; if (y0 < ymin) ymin = y0;
    if (x1 > xmax) xmax = x1; if (y1 > ymax) ymax = y1;
  });
  const contentW = (xmax - xmin);                         // width of all content
  const contentH = (ymax - ymin);                         // height of all content

  // 5) Decide how to shift content so it sits nicely inside fixed viewBox (no scaling).
  const freeW = Math.max(CANVAS_WIDTH - 2 * CANVAS_PADDING - contentW, 0);  // leftover width
  const freeH = Math.max(CANVAS_HEIGHT - 2 * CANVAS_PADDING - contentH, 0);  // leftover height
  const shiftX = CANVAS_PADDING + freeW / 2 - xmin;        // center horizontally if space
  const shiftY = CANVAS_PADDING - ymin;                    // pin to top (or center if you prefer)

  // 6) Apply shift to all layers with a smooth transition.
  const tr = d3.transition().duration(ANIM_DURATION);     // global transition
  layerNodesGroup.transition(tr).attr("transform", `translate(${shiftX},${shiftY})`);
  layerLinksGroup.transition(tr).attr("transform", `translate(${shiftX},${shiftY})`);
  layerInfoGroup.transition(tr).attr("transform", `translate(${shiftX},${shiftY})`);
  renderSideCaptions();
  // 7) LINKS: draw/update/remove with orthogonal path generator.
  layerLinksGroup.selectAll("path")
    .data(root.links(), link => link.target.data.id)       // key by target node id
    .join(
      enterSel => enterSel.append("path")
        .attr("class", "link")
        .attr("d", link => buildOrthogonalLinkPath({ source: sourceNode, target: sourceNode })) // start collapsed
        .call(sel => sel.transition().duration(ANIM_DURATION).attr("d", buildOrthogonalLinkPath)),
      updateSel => updateSel.transition().duration(ANIM_DURATION).attr("d", buildOrthogonalLinkPath),
      exitSel => exitSel.transition().duration(ANIM_DURATION / 1.5)
        .attr("d", link => buildOrthogonalLinkPath({ source: sourceNode, target: sourceNode }))
        .remove()
    );

  // 8) NODES: data join keyed by node id.
  const nodeJoin = layerNodesGroup.selectAll("g.node")
    .data(root.descendants(), n => n.data.id);

  // ENTER: create <g>, append rect + text, attach click handler.
  const nodeEnter = nodeJoin.enter().append("g")
    .attr("class", n => "node " + n.data.type + getLicenseClass(n)) // styling classes
    .attr("transform", `translate(${sourceNode.x0 ?? sourceNode.x},${sourceNode.y0 ?? sourceNode.y})`) // start at old pos
    .on("click", handleNodeClick);                                  // click → focus/expand

  // Rectangles (skip for pure “license” leaves which are rendered as text only).
  nodeEnter.filter(n => n.data.type !== "license").append("rect")
    .attr("width", getNodeWidth)
    .attr("height", getNodeHeight)
    .attr("rx", n => n.data.type === "answer" ? 20 : 4)  // pill for answers
    .attr("ry", n => n.data.type === "answer" ? 20 : 4);

  // Titles: either single line (answer/license) or two lines (groups/strategies).
  nodeEnter.each(function (n) {
    const lines =
      n.data.type === "license" ? [n.data.label] :
        n.data.type === "answer" ? [n.data.label] :
          splitIntoTwoLines(n.data.label);

    const groupSel = d3.select(this);
    const lineHeight = 14;                                   // px
    // Create <text> centered inside the box (vertical center accounts for #lines).
    const textSel = groupSel.append("text")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .attr("x", getNodeWidth(n) / 2)
      .attr("y", getNodeHeight(n) / 2 - (lines.length - 1) * lineHeight / 2)
      .attr("fill",
        n.data.type === "license"                                 // colored license text
          ? (n.data.color === "yellow" ? "#d4a400"
            : n.data.color === "blue" ? "#3d78bf"
              : "#4f7015")
          : null)
      .attr("font-weight", n.data.type === "license" ? "700" : null);

    // Add each line as <tspan>, horizontally centered.
    textSel.selectAll("tspan")
      .data(lines)
      .enter()
      .append("tspan")
      .attr("x", getNodeWidth(n) / 2)
      .attr("dy", (l, i) => i ? lineHeight : 0)
      .text(l => l);
  });

  // MERGE: move nodes to new positions.
  nodeJoin.merge(nodeEnter)
    .transition().duration(ANIM_DURATION)
    .attr("transform", n => `translate(${n.x},${n.y})`);

  // EXIT: animate node collapse toward source, then remove.
  nodeJoin.exit()
    .transition().duration(ANIM_DURATION / 1.5)
    .attr("transform", n => `translate(${sourceNode.x},${sourceNode.y})`)
    .remove();

  // Save current positions for the next transition start.
  root.descendants().forEach(n => { n.x0 = n.x; n.y0 = n.y; });
}

//* -------------------- 9) LINK PATH (orthogonal) ---------------------- *
// Build an orthogonal (down, across, down) path between two nodes.
// If x-centers are almost equal, draw a straight vertical line.
function buildOrthogonalLinkPath(link) {
  const x0 = link.source.x + getNodeWidth(link.source) / 2; // source center X
  const y0 = link.source.y + getNodeHeight(link.source);    // source bottom Y
  const x1 = link.target.x + getNodeWidth(link.target) / 2; // target center X
  const y1 = link.target.y;                                 // target top Y
  return Math.abs(x1 - x0) < 1
    ? `M${x0},${y0} V${y1}`                                  // straight down
    : `M${x0},${y0} V${y1 - 10} H${x1} V${y1}`;             // down, across, down
}

//* -------------------- 10) BOOTSTRAP & RESIZE ------------------------- *
// Wrap raw data as a D3 hierarchy for layout/joins.
const root = d3.hierarchy(decisionTreeData, d => d.children);

// Initial sizing of canvas and grid.
computeLayoutMetrics();
// Initialize old positions (for first transition).
root.x0 = root.y0 = 0;
// Collapse everything (start compact).
root.descendants().forEach(collapseAllSubtrees);
// First render.
renderAndLayout(root);
// Show side info for root initially.
renderSideCaptions();

// Recompute metrics on container resize and re-render without scaling content.
const resizeObserver = new ResizeObserver(() => {
  computeLayoutMetrics();   // recompute viewBox and geometry
  renderAndLayout(root);    // reflow and redraw where nodes currently are
});
// Observe the actual <svg> element for size changes.
resizeObserver.observe(svgRoot.node());
