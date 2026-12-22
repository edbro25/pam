# Pam

**Tap. Talk. Pam answers out loud.**
An audio-only walkie-talkie assistant on Claude. You run it yourself, with your own Anthropic API key.

<!-- DEMO VIDEO: record 15-20 s on your phone (tap, ask, Pam answers out loud), then drag the .mp4
     into this README while editing it on github.com. GitHub turns it into a playable video. -->

**Try it in one click:** [Deploy your own](#path-b-use-it-from-your-phone-5-minutes) · [See it embedded on a web page](#drop-pam-into-any-web-page) · [Build on it](#build-on-pam)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/edbro25/pam)

- **Yours.** You run it and pay Anthropic directly for what you use. There's no account with us, no tracking and no database.
- **Audio only.** There's one button, plus a small log page and settings.
- **API-first.** Other apps can call it over plain HTTP.
- **Tiny.** One TypeScript server file, one HTML page and one dependency. No build step.
- **Made to build on.** Add a persona with a text file, a new ability with one small TypeScript file, or put a talk button on any web page with one line.

## What you need (about 5 minutes)

1. An **Anthropic Console account with credits.** Go to [platform.claude.com](https://platform.claude.com/), open **API keys**, and create a key just for Pam. Add a few dollars of credit, and **set a monthly spend limit** so there are never any surprises.
2. **Chrome, Edge or Safari.** Firefox has no speech recognition.
3. Somewhere to run it. Pick one of the two paths below.

**What it costs:** you pay Anthropic per exchange. Short spoken turns are cheap, roughly a cent or two each on Claude Opus 5.5. That's an estimate, so check your Console usage after a few days. Set `PAM_MODEL=claude-haiku-5-5` for replies that are much cheaper and faster.

## Path A: try it on your computer (2 minutes)

```bash
git clone https://github.com/edbro25/pam && cd pam
```

```bash
npm install && npm start
```

Open **http://localhost:8787** and follow the three setup steps: paste your key and test it, allow the microphone, then say hello. You need Node 23.6 or later.

> This only works on the computer running Pam. Browsers allow the microphone only on `https://` or `localhost`, so opening `http://192.168.x.x` on your phone **won't work**. For your phone, use Path B.

## Path B: use it from your phone (5 minutes)

1. Fork this repo, then click **Deploy to Render** above. Render's free plan is fine.
2. When Render asks, fill in:
   - `ANTHROPIC_API_KEY`: your key
   - `PAM_ACCESS_CODE`: a code of 8 or more characters that you'll type on your devices. Treat it like a password.
3. Open the `https://…onrender.com` address on your phone, enter the access code, allow the microphone, and say hello.
4. **Add to Home Screen.** On iPhone, tap Share, then Add to Home Screen. On Android, open the menu and choose Install app. Pam then opens full screen like a real device.

Your key stays on the server. Your devices only ever hold the access code.

> Render's free plan goes to sleep when idle. The first message after a break can take up to a minute, and the log resets. A paid plan, Railway or Fly.io avoids that. Any Node host that serves HTTPS works.

## Two modes

| | **Bring your own key** (default) | **Self-host** |
|---|---|---|
| Turned on by | nothing set | `ANTHROPIC_API_KEY` **and** `PAM_ACCESS_CODE` both set |
| Each device enters | its own Anthropic key | the access code |
| Who pays | each caller | the server owner |
| Best for | a public instance, or apps integrating Pam | you, your family, your team |

Callers can always send their own `sk-ant-…` key instead, even in self-host mode. If only `ANTHROPIC_API_KEY` is set, Pam ignores it, because an open server would let anyone spend your credits. A wrong access code is limited to 10 tries per IP address every 15 minutes.

## Settings

All of these are optional. Put them in `.env` locally (copy `.env.example`) or in your host's environment settings.

| Var | Default | What |
|---|---|---|
| `ANTHROPIC_API_KEY` | — | Server key for self-host mode |
| `PAM_ACCESS_CODE` | — | Access code for self-host mode, at least 8 characters |
| `PAM_MODEL` | `claude-opus-5-5` | Which Claude model to use |
| `DONATE_URL` | — | Shows a "chip in what you like" link after someone's first exchange |
| `PORT` | `8787` | HTTP port |

## Talking

- **Tap to talk** (default): tap the button and speak. Pam sends what you said when you pause. Tap again to send sooner, or tap before saying anything to cancel.
- **Interrupt:** tap while Pam is speaking to stop it and start talking.
- **Conversation mode** (in Settings): after Pam replies, it starts listening again, so you can talk back and forth hands-free. Stay quiet for a moment, or tap, to stop. Headphones help. On iPhone, Safari may not allow the microphone to restart without a tap; Pam then shows "Tap to reply".
- **Hold to talk** (in Settings): hold the button, speak, let go, like a real walkie-talkie.
- **On a computer**, the space bar always works as push-to-talk.

How long a pause counts as "done" is decided by the browser, usually about a second.

On the page itself, you can also set the voice, speaking rate, recognition language, a persona, an "end replies with Over." toggle and radio chirps. These are saved in that browser.

## Personas

Pam can take on a role. Each role is one short text file in [`personas/`](personas/):

| Id | Persona |
|---|---|
| `copilot` | Driving co-pilot: keeps you company on a long drive |
| `spanish` | Spanish tutor: practice speaking Spanish out loud |
| `kitchen` | Kitchen helper: hands-free help while you cook |
| `bedtime` | Bedtime storyteller: short, gentle stories |
| `rubber-duck` | Rubber duck: talk through a coding problem |

Pick one in **Settings**, or share a link that opens Pam in that role: `https://your-pam.example/?persona=kitchen`.

## Drop Pam into any web page

One line adds a floating walkie-talkie button to any site:

```html
<script src="https://your-pam.example/embed.js" data-persona="kitchen" async></script>
```

- `data-persona` (optional) picks a persona. `data-position="left"` moves the button to the left.
- The button opens Pam in a small panel served by your Pam host, so keys and access codes never touch the host page.
- Visitors set Pam up once per site, with their own Anthropic key or your access code. Only share an access code if you're happy to pay for those visitors, and keep a spend limit on your key.
- See it working at `/embed-demo.html` on your own Pam.

## Build on Pam

- **Add a persona:** copy a file in [`personas/`](personas/), change the words, restart. No code.
- **Add an ability:** copy [`tools/time.ts`](tools/time.ts). Each file in [`tools/`](tools/) is one thing Pam can do, such as checking the time, the weather or your calendar. Claude decides when to use it.
- **Use the API:** any app can send Pam text and speak the reply (below).
- **Costs are visible:** each exchange in the log shows an estimated cost, worked out from the token counts Anthropic returns.

See [CONTRIBUTING.md](CONTRIBUTING.md) to share what you build.

### Ideas

Pick one, or open an issue with your own:

- A hardware walkie-talkie: an ESP32 or Raspberry Pi with a real button, a mic and a speaker, calling `/v1/talk`.
- An iPhone Shortcut or Siri action that sends what you say to Pam.
- A car mode with extra-large controls.
- More tools: weather, a to-do list, smart-home lights, a team's own API.
- More personas, and the interface translated into other languages.

## API

Authenticate with `Authorization: Bearer <token>`, or `x-api-key: <token>`. The token is either an Anthropic key (`sk-ant-…`) or, in self-host mode, the access code. CORS is open, so any app can call Pam. Your app does its own speech-to-text and text-to-speech and sends Pam text.

### `POST /v1/talk`

```bash
curl -s https://your-pam.example/v1/talk \
  -H "Authorization: Bearer $PAM_TOKEN" \
  -H "content-type: application/json" \
  -d '{"text":"What is a good name for a black cat?"}'
```

```js
const r = await fetch("https://your-pam.example/v1/talk", {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({ text: heard, session_id: lastSessionId }),
}).then((r) => r.json());
speak(r.reply); lastSessionId = r.session_id;
```

| Field | Type | Notes |
|---|---|---|
| `text` | string | Required. What the user said, up to 4000 characters. |
| `session_id` | string | Optional. Pass back the id from the last reply to keep the conversation going. Leave it out to start a new channel. |
| `persona_id` | string | Optional. A persona id from `GET /v1/personas`, such as `kitchen`. |
| `persona` | string | Optional. Extra instructions, up to 2000 characters, added after the persona. |
| `timezone` | string | Optional. The user's IANA time zone, such as `Europe/London`, so time-aware answers and tools are right. |
| `say_over` | boolean | Optional, defaults to `true`. When on, Pam ends each reply with "Over." |

Response:

```json
{
  "session_id": "…", "reply": "How about Pepper? Over.", "model": "claude-opus-5-5",
  "refused": false, "ms": 1840, "persona_id": null, "tools_used": [], "cost_usd": 0.006
}
```

A channel keeps 20 turns, then quietly starts fresh. A channel that sits idle for 30 minutes expires.

### Other endpoints

| Endpoint | What it does |
|---|---|
| `GET /v1/personas` | Lists the personas: id, name and description. |
| `POST /v1/check` | Confirms the token works and can use the model. It calls Anthropic's Models API, which isn't billed. |
| `GET /v1/log?limit=50` | Returns your recent turns, newest first. Up to 200 are kept per key, in memory only. |
| `DELETE /v1/log` | Clears your log and conversation memory. |
| `GET /v1/config` | Returns the model, the mode (`byok` or `self-host`) and the donate link. |
| `GET /health` | Liveness check. |

Errors come back as `{ "error": "…" }` with a matching HTTP status: 401 for a bad key or code, 429 for rate limits, 502 when Anthropic can't be reached.

## How it works

- Replies use `effort: "low"` so they come back quickly. The system prompt keeps them short and free of markdown so they sound natural read aloud.
- Prompt caching is on, which makes follow-up turns cheaper.
- Server-side refusal fallback is on. If the model declines a request, the API retries it on a fallback model. If every model in the chain declines, Pam says so out loud.
- Tools run on your server. Claude can call up to four rounds of tools per reply, and each tool call times out after 10 seconds.
- `cost_usd` is an estimate from a small price table in `server.ts` (Opus 5.5, Sonnet 5.5 and Haiku 5.5). It's `null` for other models. Your Anthropic Console has the real numbers.
- State lives in memory, so run a single instance.
- Speech recognition is the browser's own: Chrome sends the audio to Google to transcribe it, and other browsers may use their maker's speech service.

## Support

Pam is free. A way to chip in is coming soon.

## License

Pam is licensed under the [Functional Source License, Version 1.1, ALv2 Future License](LICENSE.md) (FSL-1.1-ALv2). This is a [Fair Source](https://fsl.software/) license.

- **You can** use Pam for any purpose except a competing one. That includes running it for yourself or your team, building it into your own product, changing it, and sharing your changes.
- **You can't** offer Pam, or something substantially similar, to others as a commercial product or service.
- **Two years after each version is released**, that version also becomes available under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0).

This summary is for convenience. [LICENSE.md](LICENSE.md) is what applies. For a commercial license, contact the author through GitHub.
