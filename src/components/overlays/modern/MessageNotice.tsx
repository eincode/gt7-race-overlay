import { AnimatePresence, motion } from "motion/react";
import { createRosterLookup } from "../../../lib/utils";
import type { MessageLevel, MessageTarget, OverlayData } from "../../../types";
import { MOVE, panelPieces } from "./animations";
import { Flag } from "./Flag";
import { MESSAGE_LEVEL_COLORS, messageNoticeStyles as M } from "./styles";
import { useMessageNotice } from "./useMessageNotice";

/** Pieces in the order they come in (PANEL_STAGGER apart); they leave in reverse (body first). */
const [labelWipe, recipientsSlide, bodyDrop] = panelPieces([
  MOVE.boxWipeDown,
  MOVE.slideFromBehind,
  MOVE.barDrop,
]);

const LEVEL_LABEL: Record<MessageLevel, string> = {
  info: "INFO",
  warning: "WARNING",
  penalty: "PENALTY",
};

/** Names shown before the rest collapse into "+N MORE". */
const MAX_NAMED_RECIPIENTS = 4;

/**
 * Top-centre notice for a director message to drivers (`POST /messages`):
 * level box in the level's colour, the recipients, and the message below.
 * Automatic: shows whenever the relay broadcasts a sent message.
 */
export function MessageNotice({ state }: { state: OverlayData }) {
  const notice = useMessageNotice(state.lastMessage);

  return (
    // mode="wait": a newer message plays the old notice out before its own comes in.
    <AnimatePresence mode="wait">
      {notice && (
        <motion.div
          key={notice.message.id}
          layout="position"
          initial="hidden"
          animate="visible"
          exit="exit"
          style={M.panel}
        >
          <div style={M.row}>
            <motion.div
              variants={labelWipe}
              style={{ ...M.label, background: MESSAGE_LEVEL_COLORS[notice.message.level] }}
            >
              {LEVEL_LABEL[notice.message.level]}
            </motion.div>
            <div style={M.slot}>
              <motion.div variants={recipientsSlide} style={M.recipients}>
                <Recipients to={notice.to} roster={state.roster} />
              </motion.div>
            </div>
          </div>

          <motion.div
            variants={bodyDrop}
            style={{ ...M.body, borderLeftColor: MESSAGE_LEVEL_COLORS[notice.message.level] }}
          >
            {notice.message.body}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Recipients({ to, roster }: { to: MessageTarget; roster: OverlayData["roster"] }) {
  if (to === "all") return <span style={M.name}>ALL DRIVERS</span>;

  const byId = createRosterLookup(roster);
  const named = to.slice(0, MAX_NAMED_RECIPIENTS);
  const rest = to.length - named.length;
  return (
    <>
      {named.map((id) => (
        <span key={id} style={M.recipient}>
          <Flag country={byId[id]?.country ?? ""} style={M.flag} />
          <span style={M.name}>{byId[id]?.name ?? `#${id}`}</span>
        </span>
      ))}
      {rest > 0 && <span style={M.more}>+{rest} MORE</span>}
    </>
  );
}
