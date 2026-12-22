# Tools

Each `.ts` file here gives Pam one ability. Pam loads every file at startup (files starting with `_` are skipped), and Claude decides when to use them.

A tool exports a default object (see [`_types.ts`](_types.ts)):

```ts
import type { PamTool } from "./_types.ts";

export default {
  name: "get_current_time",
  description: "Get the current date and time…",
  input_schema: { type: "object", properties: { timezone: { type: "string" } } },
  run(input, ctx) { return "Monday, 3:15 PM"; },
} satisfies PamTool;
```

- `run` returns text for Claude to read. Throw an error to tell Claude it failed.
- `ctx.timezone` is the caller's time zone when the app sends one.
- Keep it quick: the user is waiting to hear an answer.
- A tool runs on your server with your server's access. Don't add tools that can be talked into doing something harmful.

[`time.ts`](time.ts) is a complete example. Ideas: weather, your calendar, smart-home lights, a team's own API.
