/*
 * The name চিত্র as a drawn shape (Anek Bangla ExtraBold, open licence), so it looks the same before
 * the fonts have loaded, or if they never do. Heights are in the units of the drawing.
 */
const NAME =
  "M724 -1818Q833 -1818 931 -1804Q1028 -1791 1116 -1767Q1204 -1744 1282 -1712L1305 -1466H1299Q1203 -1498 1114 -1518Q1025 -1538 939 -1547Q854 -1557 767 -1557Q638 -1557 562 -1532Q486 -1506 453 -1456Q420 -1406 420 -1330V-1259H104V-1355Q104 -1510 173 -1613Q242 -1715 380 -1766Q519 -1818 724 -1818ZM105 0V-1148H424V0ZM-24 -1059 -40 -1308H408V-1059ZM285 -1177H424V-693H285ZM285 -1059V-1308H552L569 -1059ZM1080 3Q850 3 733 -101Q616 -204 616 -426V-1194H935V-421Q935 -347 968 -312Q1002 -277 1073 -277Q1121 -277 1152 -299Q1184 -321 1201 -359Q1210 -380 1218 -407Q1226 -433 1231 -461Q1237 -489 1239 -515Q1242 -540 1242 -558Q1242 -603 1217 -629Q1192 -655 1143 -663L815 -715V-982L1213 -917Q1397 -887 1481 -800Q1565 -713 1565 -554Q1565 -525 1561 -486Q1557 -447 1550 -406Q1543 -364 1532 -326Q1521 -288 1509 -260Q1465 -145 1358 -71Q1251 3 1080 3ZM464 -1059 447 -1308H1638L1655 -1059ZM2385 -320Q2355 -319 2326 -318Q2297 -318 2268 -318Q2096 -318 2009 -392Q1921 -467 1921 -615Q1921 -653 1928 -698Q1935 -743 1946 -781Q1972 -876 2031 -943Q2090 -1010 2178 -1044Q2265 -1079 2377 -1079Q2594 -1079 2704 -975Q2814 -870 2814 -656V165H2534L2510 -39L2495 -255V-670Q2495 -716 2485 -747Q2474 -777 2449 -793Q2424 -808 2379 -808Q2341 -808 2312 -788Q2283 -768 2269 -731Q2263 -722 2258 -704Q2253 -687 2250 -668Q2246 -650 2246 -637Q2246 -611 2264 -595Q2282 -579 2321 -577Q2335 -577 2359 -577Q2383 -576 2402 -576ZM2534 165 2519 141Q2498 108 2456 91Q2415 75 2340 75H2113Q1879 75 1769 -29Q1660 -133 1660 -339Q1660 -349 1660 -360Q1660 -372 1660 -381H1962L1963 -348Q1965 -276 2003 -241Q2042 -207 2118 -207H2302Q2376 -207 2426 -175Q2476 -144 2496 -78H2523ZM1557 -1059 1541 -1308H2942L2958 -1059Z";
const WIDE = 2998;
const LEFT = -40;
/** Where the headstroke begins and how thick it is. What is above it is the arch of the first letter. */
const STROKE_TOP = -1308;
const STROKE = 249;
const ARCH = 510;
const UNDER = 1224;

/**
 * The name, hanging from a line that is `line` pixels thick. Its own headstroke is exactly that thick
 * and lies on the line, so the two become one shape. Put it directly under the line.
 */
export function Name({ line, className }: { line: number; className?: string }) {
  const unit = STROKE / line;
  const up = Math.ceil(ARCH / unit) + 1;
  const w = Math.ceil(WIDE / unit) + 1;
  const h = up + line + Math.ceil(UNDER / unit) + 1;
  return (
    <svg aria-hidden width={w} height={h} viewBox={`${LEFT} ${STROKE_TOP - up * unit} ${w * unit} ${h * unit}`} fill="currentColor" className={className} style={{ display: "block", marginTop: -(up + line) }}>
      <path d={NAME} />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex h-11 items-start gap-2.5">
      <Name line={6} className="shrink-0 text-lime" />
      <span className="wide text-[15px] leading-[44px] tracking-wide max-sm:sr-only">Chitro</span>
    </span>
  );
}
