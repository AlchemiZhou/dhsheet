import type { ProfessionThemeId } from "@/character/appearance/theme";
import { usePrintAsset } from "@/components/print/local-print-assets";
import { getBasePath } from "@/lib/utils";

/** One original banner and geometry for both editable page headers. */
export function ProfessionHeaderArt({
  id,
  alt = "",
}: {
  id: ProfessionThemeId;
  alt?: string;
}) {
  const url = usePrintAsset(`${getBasePath()}/print-templates/profession-headers/${id}.webp`);
  return (
    <img
      className="native-profession-art"
      src={url}
      width={264.431}
      height={74.071}
      alt={alt}
      draggable={false}
    />
  );
}
