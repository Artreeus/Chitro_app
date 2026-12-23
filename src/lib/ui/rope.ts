/**
 * A straight line that can be plucked. While it is at rest it is the plain element that was there
 * all along. While it moves, a drawn curve takes its place, and whoever hangs from it hears how far.
 */
const TIGHT = 470;
const LOSS = 4.4;
const MOST = 26;

export function rope(line: HTMLElement, moved: (y: number) => void) {
  const thick = line.offsetHeight;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  const path = document.createElementNS(NS, "path");
  svg.append(path);
  svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;display:none";
  path.setAttribute("fill", "none");
  path.setAttribute("stroke-width", String(thick));
  path.style.stroke = getComputedStyle(line.firstElementChild ?? line).backgroundColor;
  line.append(svg);

  let y = 0;
  let v = 0;
  let x = 0.5;
  let raf = 0;
  let before = 0;
  const rest = (on: boolean) => {
    svg.style.display = on ? "none" : "block";
    (line.firstElementChild as HTMLElement).style.visibility = on ? "" : "hidden";
  };
  const step = (now: number) => {
    const dt = Math.min(0.03, (now - before) / 1000 || 0.016);
    before = now;
    v += (-TIGHT * y - LOSS * v) * dt;
    y = Math.max(-MOST, Math.min(MOST, y + v * dt));
    if (Math.abs(y) < 0.12 && Math.abs(v) < 3) {
      y = v = raf = 0;
      rest(true);
      return moved(0);
    }
    const w = line.clientWidth;
    const m = thick / 2;
    // Both ends are nailed down outside the window. The curve bends most where it was touched.
    path.setAttribute("d", `M-20 ${m}Q${(w * x).toFixed(1)} ${(m + 2 * y).toFixed(2)} ${w + 20} ${m}`);
    moved(y);
    raf = requestAnimationFrame(step);
  };
  const pluck = (speed: number, at = 0.5) => {
    v += speed;
    x = Math.max(0.12, Math.min(0.88, at));
    if (raf) return;
    before = performance.now();
    rest(false);
    raf = requestAnimationFrame(step);
  };

  let was: number | null = null;
  const cross = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const at = line.getBoundingClientRect().top + thick / 2;
    const side = e.clientY - at;
    // A long way in one step is a scrolled page or a window that got the pointer back, not a touch.
    if (was !== null && side * was < 0 && Math.abs(side - was) < 260) pluck(Math.max(-460, Math.min(460, (side - was) * 26)), e.clientX / innerWidth);
    was = side || null;
  };
  addEventListener("pointermove", cross, { passive: true });
  return {
    pluck,
    free: () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", cross);
      rest(true);
      moved(0);
      svg.remove();
    },
  };
}
