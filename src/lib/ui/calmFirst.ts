// Apart from calm.ts, because the server writes this into every page.
export const KEY = "chitro.calm";
export const MARK = "data-calm";
/** Runs before the first picture, so a page that should stand still never starts to move. */
export const CALM_FIRST = `try{if(localStorage.getItem("${KEY}"))document.documentElement.setAttribute("${MARK}","")}catch(e){}`;
