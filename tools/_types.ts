// The shape of a Pam tool. Files in this folder starting with "_" are not loaded.
export type ToolContext = {
  /** The caller's IANA time zone, e.g. "Europe/London", when the app sent one. */
  timezone?: string;
};

export type PamTool = {
  /** Letters, digits, _ and -. Claude sees this name. */
  name: string;
  /** Tell Claude when to use it, in a sentence or two. */
  description: string;
  /** JSON Schema for the input Claude sends. */
  input_schema: { type: "object"; properties: Record<string, unknown>; required?: string[]; additionalProperties?: boolean };
  /** Do the work and return text for Claude to read. Throw to report an error. */
  run(input: any, ctx: ToolContext): Promise<string> | string;
};
