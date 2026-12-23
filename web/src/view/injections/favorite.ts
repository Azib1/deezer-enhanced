// By test id: the label of the button depends on the language of the account.
const SELECTOR = '#page_player [data-testid*="favorite_button"]';

const findButton = () => document.querySelector<HTMLButtonElement>(SELECTOR);

export const favorite = () => findButton()?.click();

export const isFavorite = () => {
  const id = findButton()?.dataset.testid;
  return id !== undefined && !id.endsWith('_off');
};
