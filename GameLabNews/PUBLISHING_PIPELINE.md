# GameLabNews → main GL: publishing pipeline

Status: proposed for review alongside PR #699. **No channels connected, no final master approved, no posting enabled.** This is an operational handoff for Claude (production) and Main dot (publishing), not a change to the show format.

## 1. Scope and responsibilities

- Claude owns editorial research, scripts, film source, the owner-approved final voice, word-aligned captions and actual final exports. Preserve the existing one-object-per-idea editorial/art rules and 9:16-first format.
- Main dot owns the GL News publication queue, connection checks, preflight, platform-specific publishing, public URLs and performance checks. Start on **main GL** rather than creating duplicate news-channel posts. Grok continues its RFH work and existing GL design-teardown posts. No bot may publish the same episode/channel pair already claimed by another bot.
- The owner retains final publication approval on each exact master and destination set. A general approval of the direction or review cut does not release a guide-voice or unsourced episode.
- Leave the separate GameLabNews accounts unchanged until the owner explicitly requests those destinations. Do not delete, hide, or alter existing posts; no paid subscriptions, promotion or advertising without approval.

## 2. Connect and test once

1. Owner connects the Upload-Post ChatGPT integration through its setup flow, signs in to Upload-Post, and grants the official platform permissions for the correct brand.
2. In Upload-Post, connect the actual main GL Instagram **@gameplaylaboratory** (not the suspended older @gameplay.laboratory). Connect further destinations only as appropriate: X **@GameplayLabHki**, YouTube **@GameplayLaboratory**, TikTok **@gameplay.laboratory**, Bluesky **@gameplaylaboratory.bsky.social**. Verify profile identity using account/connection reads and compare against current public profile and Grok's log. Do not store credentials in Git, chat, queue, or any exported media. The credential vault remains private.
3. Before any publishing, check account permissions, available video formats, platform quotas and recent history. A free-tier pilot is suitable for one destination; multi-channel volume and TikTok may require a plan change. Never upgrade or spend without approval.
4. Start with one owner-approved GL News master on one destination. The pilot succeeds only when the connector returns a job/post ID, the final public URL is verified on the intended account, and the receipt is recorded. Do not publish a throwaway test post.

## 3. Producer handoff (each episode)

Use `episodes/<id>/script.md`, `sources.md`, `meta.json`, `timing.json`, and the credited asset list as the authority. Place the actual final 9:16 MP4 and any separately approved 16:9 master in a **private authorized file library** or shared production workspace, not this public Git repository. The public queue may record a SHA-256 fingerprint and status only; no private download URLs, credentials or access tokens.

Required before approval:
- versioned title, episode ID and exact file fingerprint; final commercially permitted narration, not guide voice, and a final mix; captions aligned and proofread;
- 1080×1920 H.264 MP4 with appropriate audible AAC mix for the primary vertical cut; inspect opening and closing frames, subject crop, caption safety and end card; test decode and playback;
- primary sources opened and claims checked for current accuracy; clearly attribute reported figures; mark uncertain facts as holds; no Sony coverage under current editorial rules;
- rights and credits cleared for footage, graphics, font, sound and voice; avoid protected trailer audio/music; real official visual footage only when authorized for the chosen use; use the approved main GL logo and approved NEWS/main GL branding variant;
- exact per-platform titles/captions, hashtags/source links, target handles, desired publish window, and owner sign-off on the exact master + copy + destinations.

The owner may record their own voice or approve a commercially licensed alternative; do not silently substitute either.

## 4. Queue and release gate

`PUBLISH_QUEUE.json` is the GL News staging manifest. Each episode has a production state and a destination-level receipt list. Initial entries are held for final work, and the release list is empty by design. A file being present in Git, footage being rendered, a draft caption, a positive review comment, or a proposed date is never enough to release it.

States: **review** → **final_checks** → **awaiting_owner_approval** → **approved** → **claimed** → **scheduled / submitted** → **published_verified**. **hold** blocks release; **uncertain** blocks retries. Move to approved only after verifying all required evidence and the owner's explicit approval; record approval date and approved master fingerprint. Use one unique idempotency key per episode/version/account. Create a durable claim before uploading: writer, episode ID, media fingerprint, exact account, UTC time. Cross-check Grok's [existing POSTED ledger](https://github.com/mbace1/Suds-Jack/blob/claude/radio-free-helsinki-pvtsw5/radiofree/studio/art-motion/POSTED.md), the current queue and Upload-Post's platform history. If a claim or receipt already exists, stop instead of starting another upload. A pending or uncertain result is not a failure; query the job/history and the actual channel before retrying. Do not post a changed master under old approval.

After one successful pilot, expand only to connected and approved destinations within quota. Use the existing show cadence as a target (Mon/Wed/Fri 17:00 Helsinki), not an instruction to publish unapproved content on those days. A readiness check can run before slots, but cannot create or send a post until the release gate passes.

## 5. Evidence, handoff back, measurement

- After submit, record per-destination job ID, state, schedule, public URL when visible, timestamp, and exact final caption revision. Verify public URL/account; only then set `published_verified`. No post count is inferred from a successful upload.
- Keep the master receipt in the established Grok ledger using its normal review/change process. Until agreed by the production agents, this queue is staging only; do not edit another bot's published row or claim. The first owner-visible status is a concise list of verified URLs and any failures/holds.
- On day 7, record actual views/reach, completion or retention when available, comments and one concrete creative lesson. Do not invent unavailable metrics. Keep analytics separate from approval.
- Channel comments may be monitored; replying or deleting/moderating is out of this pilot's scope unless separately authorized.

## 6. Initial queue

The 23 December production status reports six review cuts with temporary guide voices; no final publication approvals. Episode 02 was explicitly parked. Recent editorial checks identify 05 (Tiny Patch) and 04 (Keep the Sand) as the best first candidates, but they still need final production and owner approval.

- 05: use [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading) and [Valve's review guidance](https://partner.steamgames.com/doc/store/review_process); app-level encryption **can** make patches much larger, not inevitably force redownloading the whole game. Avoid implying Valve's recommendation is a prohibition.
- 04: the [developer's first-week milestone](https://steamcommunity.com/app/3216520/allnews) is confirmed. Use the developer interview's re-scope framing, not a categorical claim that every prior asset was discarded.
- 01, 03, 06: complete the source checks identified in the episode source packs and then obtain final voice/render approvals.
- 02: hold. Trailer and motion/anchor tests: internal only, not the launch master.

The queue remains blocked until the final review files, explicit approved release and a verified connected publishing account exist.
