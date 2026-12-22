// Example tool: the current date and time, here or anywhere.
// Copy this file to add your own ability to Pam.
import type { PamTool } from "./_types.ts";

const tool: PamTool = {
  name: "get_current_time",
  description:
    "Get the current date and time. Use it whenever the user asks what time or day it is, here or in another place. " +
    "Leave timezone out for the user's own time.",
  input_schema: {
    type: "object",
    properties: {
      timezone: { type: "string", description: 'IANA time zone for another place, e.g. "Asia/Tokyo".' },
    },
    additionalProperties: false,
  },
  run(input, ctx) {
    const timeZone = input?.timezone || ctx.timezone || "UTC";
    try {
      const now = new Intl.DateTimeFormat("en-US", {
        timeZone, weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
      }).format(new Date());
      return `${now} (${timeZone})`;
    } catch {
      throw new Error(`Unknown time zone "${timeZone}".`);
    }
  },
};

export default tool;
