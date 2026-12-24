import { ViewTransition, type ReactNode } from "react";

/** Mounted anew on every navigation, so each page rises into place while the header stays put. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
