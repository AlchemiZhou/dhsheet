import type { ReactNode } from "react";
import { printFontUrl } from "@/character/print-reference/asset-plan";
import { usePrintAsset } from "@/components/print/local-print-assets";

/** The bevelled section frame used by the native character card. */
export function EditorPanel({
  title,
  children,
  action,
  className = "",
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`native-panel ${className}`} aria-label={title}>
      <div className="native-panel-heading">
        <h3>
          {title}
          {action}
        </h3>
      </div>
      <div className="native-panel-content">{children}</div>
    </section>
  );
}

export function EditorTypeface() {
  const url = usePrintAsset(printFontUrl());
  return (
    <style data-reference-font={url}>{`@font-face{font-family:'Reference Ink';src:url('${url}') format('woff2');font-display:swap}`}</style>
  );
}
