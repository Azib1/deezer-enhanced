// Hides Deezer's "go Premium" nags: the sidebar box (conversionBanner, see
// offline_banner.ts), the "2 mois offerts" pop-up and empty ad slots.
//
// The pop-up is a Chakra modal: hiding it is not enough (it locks page
// scrolling and traps focus), so it is also closed through its own close
// button as soon as it shows up.

const UPSELL_MARKERS = [
  '[data-testid="premium_offer_title"]',
  '[data-testid="premium_offer_primary_cta"]',
  '[data-testid="conversionBoxCTA"]',
];
const MARKER_SELECTOR = UPSELL_MARKERS.join(',');

const css = `
.chakra-modal__content-container:has(${MARKER_SELECTOR}),
.chakra-portal:has(${MARKER_SELECTOR}) .chakra-modal__overlay,
[data-testid="adslot1"] {
  display: none !important;
}
`;

const closeUpsellModals = () => {
  document.querySelectorAll(MARKER_SELECTOR).forEach((marker) => {
    const dialog =
      marker.closest('[role="dialog"], section.chakra-modal__content') ??
      marker.closest('.chakra-modal__content-container');
    if (dialog === null || (dialog as HTMLElement).dataset.dzeClosed) return;
    (dialog as HTMLElement).dataset.dzeClosed = 'true';

    const close = dialog.querySelector<HTMLButtonElement>(
      '.chakra-modal__close-btn, button[aria-label*="lose"], button[aria-label*="ermer"]'
    );
    if (close !== null) {
      close.click();
    } else {
      dialog.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          code: 'Escape',
          bubbles: true,
        })
      );
    }
  });
};

export const initializeUpsells = () => {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  closeUpsellModals();

  let scheduled = false;
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      closeUpsellModals();
    });
  }).observe(document.body, { childList: true, subtree: true });
};
