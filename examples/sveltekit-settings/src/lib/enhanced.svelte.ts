/**
 * False on the server, without JavaScript, and until the first page is hydrated. Fields that need a script render
 * a native control before that.
 */
export const enhanced = $state({ current: false });
