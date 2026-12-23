// disabled: option off. connecting: login in progress.
// connected: Discord answered. unavailable: Discord not running, retrying.
export type DiscordStatus =
  | 'disabled'
  | 'connecting'
  | 'connected'
  | 'unavailable';
