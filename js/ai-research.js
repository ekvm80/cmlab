const aiResearch = document.querySelector('[data-ai-research]');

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

  selectPanel(0);
  tabList.hidden = false;
}
