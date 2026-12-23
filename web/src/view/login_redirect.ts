import { ViewWindow } from './types';

// The app is only useful with an account, and Deezer's logged out home page is
// a white advert: go straight to the login page. Once per window, so that a
// login that fails can never turn into a loop.

const LOGIN_URL = 'https://account.deezer.com/fr/login/';
const DONE_KEY = 'dze-login-redirect';
const POLL_INTERVAL = 100;
const GIVE_UP_AFTER = 20_000;

export const redirectToLogin = () => {
  const since = Date.now();
  const poll = () => {
    const user = (window as ViewWindow).dataLayer?.[0]?.deezer_user_id;
    if (user === undefined) {
      if (Date.now() - since < GIVE_UP_AFTER) setTimeout(poll, POLL_INTERVAL);
      return;
    }
    if (Number(user) !== 0) {
      sessionStorage.removeItem(DONE_KEY);
    } else if (sessionStorage.getItem(DONE_KEY) === null) {
      sessionStorage.setItem(DONE_KEY, '1');
      window.location.assign(LOGIN_URL);
    }
  };
  poll();
};
