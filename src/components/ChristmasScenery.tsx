import christmasGarland from "@/assets/seasonal/christmas-garland.png";
import christmasBorder from "@/assets/seasonal/christmas-border.png";

export function ChristmasScenery({ placement }: { placement: "top" | "bottom" }) {
  return (
    <div className={`christmas-scenery christmas-scenery-${placement}`} aria-hidden="true">
      <img src={placement === "top" ? christmasGarland : christmasBorder} alt="" width={1536} height={512} />
    </div>
  );
}