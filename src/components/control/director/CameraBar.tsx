/**
 * Camera bar — top-centre of the mirror (control layer). One button per
 * camera view; the active (last sent) view is the group's one solid primary.
 */
import { Button, GlassCard } from "../ui";
import { CAMERA_LABEL, CAMERA_ORDER, type CameraView } from "./constants";

export function CameraBar({
  camera,
  onSelect,
}: {
  camera: CameraView | null;
  onSelect: (view: CameraView) => void;
}) {
  return (
    <GlassCard
      as="div"
      padding="none"
      gap=""
      className="pointer-events-auto absolute left-1/2 top-3 -translate-x-1/2"
    >
      <div role="group" aria-label="Camera" className="flex gap-1 p-1">
        {CAMERA_ORDER.map((view) => {
          const active = camera === view;
          return (
            <Button
              key={view}
              size="sm"
              variant={active ? "primary" : "ghost"}
              aria-pressed={active}
              onClick={() => onSelect(view)}
            >
              {CAMERA_LABEL[view]}
            </Button>
          );
        })}
      </div>
    </GlassCard>
  );
}
