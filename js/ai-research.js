const aiResearch = document.querySelector('[data-ai-research]');
const wikiRoot = 'https://ekvm80.github.io/llm-wiki-en/';

function mountDiagramPreview(panel) {
  const controls = Array.from(panel.querySelectorAll('[data-preview-summary]'));
  const detail = panel.querySelector('[data-preview-detail]');
  const detailBox = detail.parentElement;
  const label = panel.querySelector('[data-preview-label]');
  detailBox.id = `${panel.id}-detail`;

  function select(control) {
    controls.forEach(item => item.setAttribute('aria-pressed', String(item === control)));
    label.textContent = control.querySelector('strong').textContent;
    detail.textContent = control.dataset.previewSummary;
  }

  controls.forEach(control => {
    control.disabled = false;
    control.setAttribute('aria-controls', detailBox.id);
    const counts = control.querySelectorAll('meter');
    if (counts.length === 2) {
      const name = control.querySelector('strong').textContent;
      control.setAttribute('aria-label', `${name}, ${counts[0].value} paper cards, ${counts[1].value} claim-evidence rows`);
    }
    control.addEventListener('click', () => select(control));
  });
  select(controls.find(control => control.hasAttribute('data-preview-default')) || controls[0]);
  detailBox.hidden = false;
}

async function mountWikiPreview(panel) {
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const status = panel.querySelector('[data-wiki-status]');
  if (!ctx) return;

  const colors = getComputedStyle(panel);
  const nodeColors = {
    concept: colors.getPropertyValue('--ai-concept').trim(),
    source_note: colors.getPropertyValue('--ai-paper').trim(),
    reference_book: colors.getPropertyValue('--ai-reference').trim(),
    overview: colors.getPropertyValue('--ai-synthesis').trim()
  };

  let graph;
  try {
    const response = await fetch(new URL('data/graph.json', wikiRoot));
    if (!response.ok) throw new Error('Wiki graph data unavailable');
    graph = await response.json();
    if (!graph.nodes?.length || !Array.isArray(graph.links)) throw new Error('Wiki graph data missing');
  } catch {
    return;
  }

  // Reuse the Wiki's published, precomputed positions and draw only when the view changes.
  const { nodes, links } = graph;
  const xPositions = nodes.map(node => node.x);
  const yPositions = nodes.map(node => node.y);
  const minX = Math.min(...xPositions);
  const minY = Math.min(...yPositions);
  const spanX = Math.max(...xPositions) - minX || 1;
  const spanY = Math.max(...yPositions) - minY || 1;
  const format = new Intl.NumberFormat('en');
  const topics = panel.querySelector('.ai-research__topics');
  const buttons = Array.from(topics.querySelectorAll('button'));
  const selection = panel.querySelector('[data-wiki-selection]');
  const note = panel.querySelector('[data-wiki-note]');
  const english = document.documentElement.lang === 'en';
  let selected = -1;
  let neighbors = new Set();
  let focusLinks = [];

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const padX = Math.min(30, width * .07);
    const padY = 15;
    const points = nodes.map((node, index) => ({
      x: padX + (width - 2 * padX) * (node.x - minX) / spanX,
      y: padY + (height - 2 * padY) * (node.y - minY) / spanY,
      radius: node.ty === 'source_note' ? 1.5 : Math.min(7, 2.7 + Math.sqrt(node.g) * .29),
      color: nodeColors[node.ty] || nodeColors.source_note,
      active: selected === -1 || index === selected || neighbors.has(index)
    }));

    function strokeLinks(edges, color, lineWidth) {
      ctx.beginPath();
      for (const [from, to] of edges) {
        if (!points[from] || !points[to]) continue;
        ctx.moveTo(points[from].x, points[from].y);
        ctx.lineTo(points[to].x, points[to].y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }

    strokeLinks(links, selected === -1 ? '#4e625a22' : '#4e625a0f', .6);
    if (selected !== -1) strokeLinks(focusLinks, '#a24d3666', .85);

    for (const point of points) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
      ctx.fillStyle = point.color;
      ctx.globalAlpha = point.active ? .78 : .15;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (selected !== -1) {
      const point = points[selected];
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.radius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = nodeColors.concept;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  function selectTopic(button) {
    selected = nodes.findIndex(node => node.id === button.dataset.wikiTopic);
    focusLinks = selected === -1 ? [] : links.filter(([from, to]) => from === selected || to === selected);
    neighbors = new Set(focusLinks.map(([from, to]) => from === selected ? to : from));
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    if (selected === -1) {
      selection.textContent = english
        ? 'Select a topic to highlight its directly linked notes.'
        : '주제를 선택하면 직접 연결된 노트만 강조됩니다.';
      note.hidden = true;
    } else {
      const node = nodes[selected];
      const count = format.format(neighbors.size);
      selection.textContent = english ? `${node.t} · ${count} linked notes` : `${node.t} · 연결된 노트 ${count}개`;
      note.href = new URL(`viewer.html?note=${encodeURIComponent(node.id)}`, wikiRoot).href;
      note.hidden = false;
    }
    draw();
  }

  panel.querySelector('[data-wiki-counts]').textContent =
    `${format.format(nodes.length)} notes · ${format.format(links.length)} links`;
  panel.querySelector('.ai-research__legend').hidden = false;
  panel.querySelector('.ai-research__selection').hidden = false;
  topics.hidden = false;
  status.hidden = true;
  buttons.forEach(button => {
    button.hidden = Boolean(button.dataset.wikiTopic) && !nodes.some(node => node.id === button.dataset.wikiTopic);
    button.addEventListener('click', () => selectTopic(button));
  });
  selectTopic(buttons[0]);
  new ResizeObserver(draw).observe(canvas.parentElement);
}

if (aiResearch) {
  const tabList = aiResearch.querySelector('.ai-research__tabs');
  const tabs = Array.from(tabList.querySelectorAll('button'));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectPanel(selectedIndex) {
    tabs.forEach((tab, index) => {
      const selected = index === selectedIndex;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[index].hidden = !selected;
    });
  }

  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'AI research tools');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener('click', () => selectPanel(index));
  });

  tabList.addEventListener('keydown', event => {
    const currentIndex = tabs.indexOf(event.target);
    if (currentIndex === -1) return;

    const nextIndex = {
      ArrowRight: (currentIndex + 1) % tabs.length,
      ArrowLeft: (currentIndex + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (typeof nextIndex !== 'number') return;

    event.preventDefault();
    selectPanel(nextIndex);
    tabs[nextIndex].focus();
  });

  const wikiIndex = panels.findIndex(panel => panel.id === 'ai-panel-wiki');
  selectPanel(wikiIndex);
  tabList.hidden = false;
  panels.filter(panel => panel.querySelector('[data-preview-summary]')).forEach(mountDiagramPreview);
  mountWikiPreview(panels[wikiIndex]);
}
