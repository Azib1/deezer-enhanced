// Deezer's search field, hidden by the complete themes until it is asked for.

// Read when needed: this script runs before the page has an <html>.
const marks = () => document.documentElement.dataset;

const field = () =>
  document.querySelector<HTMLInputElement>(
    '#page_topbar [data-testid="search_container"] input, #page_topbar input'
  );

const isSearchPage = () => /\/search(\/|$)/.test(window.location.pathname);

export const isSearchOpen = () => 'enhancedSearch' in marks();

export const openSearch = () => {
  marks().enhancedSearch ??= '';
  field()?.focus();
};

export const closeSearch = () => {
  delete marks().enhancedSearch;
};

export const initializeSearch = () => {
  let wasSearchPage = false;
  setInterval(() => {
    const here = isSearchPage();
    // The results need the field; it goes away when leaving them.
    if (here) marks().enhancedSearch = 'page';
    else if (wasSearchPage) closeSearch();
    wasSearchPage = here;
  }, 300);

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!isSearchOpen() || isSearchPage() || field()?.value) return;
      const inside = event
        .composedPath()
        .some(
          (node) =>
            node instanceof HTMLElement &&
            (node.dataset.testid === 'search_container' || node.id === 'dze-menu')
        );
      if (!inside) closeSearch();
    },
    true
  );
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isSearchOpen() && !isSearchPage()) closeSearch();
  });
};
