import { isCalm } from "./calm";

/**
 * Lets things marked with `data-in` make their entrance when they scroll into view (globals.css has
 * the entrances). Only what is still below the window is held back, so nothing that can already be
 * seen ever disappears, and without scripts everything simply stands there.
 */
export function watch(root: ParentNode): () => void {
  if (isCalm()) return () => {};
  const held = new Set<Element>();
  const free = (el: Element, moving: boolean) => {
    io.unobserve(el);
    held.delete(el);
    el.removeAttribute("data-wait");
    if (moving) el.setAttribute("data-now", "");
  };
  /** A quick jump can go right past something. It should simply stand there when someone scrolls back. */
  const passed = () => {
    for (const el of [...held]) if (el.getBoundingClientRect().bottom < 0) free(el, false);
  };
  const io = new IntersectionObserver(
    (seen) => {
      for (const { isIntersecting, target } of seen) if (isIntersecting) free(target, true);
      passed();
    },
    { rootMargin: "0px 0px -11% 0px" },
  );
  for (const el of root.querySelectorAll("[data-in]:not([data-now])")) {
    if (el.getBoundingClientRect().top < innerHeight * 0.95) continue;
    el.setAttribute("data-wait", "");
    held.add(el);
    io.observe(el);
  }
  addEventListener("scrollend", passed);
  return () => {
    removeEventListener("scrollend", passed);
    io.disconnect();
    held.forEach((el) => el.removeAttribute("data-wait"));
  };
}
