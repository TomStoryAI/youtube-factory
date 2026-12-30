# The factory in the cloud: safe and cheap

Date: 2026-12-30 · Status: proposal, waits for the owner · Nothing is built or rented yet.

**Short answer.** Move only what has to run while the computer is off, and only with a key that can do no harm. That costs 0 € today. A server
is not worth it yet. The Instagram, TikTok and Google sign-ins never leave the owner's computer.

**One rule decides everything:** the cloud only gets what a stranger could steal without being able to post, delete or pay.

## What we have, sorted by that rule

| Part | Needs | Cloud? | Why |
|---|---|---|---|
| Checks and tests | public code | **already there** | GitHub Actions, free for public repos |
| Research, scripts, wiki, code as a pull request | public code | **yes** | Claude's scheduled cloud tasks, part of the plan we pay for; they use up its limits |
| Counting views every 30 minutes | read-only YouTube key | **yes, in a private repo** | a stolen key can only read numbers |
| Publishing at a set time | nothing | **not needed** | YouTube and TikTok already hold scheduled films |
| Rendering | films, voices, much computing | later, by the hour | the computer can do it; a server costs money and care |
| YouTube replies and uploads | key that can change the channel | not now | the click happens at the desk anyway |
| Instagram, TikTok, Gemini, ChatGPT | a full browser sign-in | **no** | a stolen session is the whole account, and a login from a data centre looks like a break-in |

## Steps

1. **Backup first (0 to a few €).** The real risk today is one laptop: voices, finished films and sign-ins are in no repo. An encrypted copy on an
   external disk or in storage the owner already has. Sign-ins do not have to be saved, they can be made again.
2. **One cloud task (0 €).** Once a week Claude reads the public repo and opens a pull request with ideas or wiki repairs. No keys, no connectors,
   network on "Limited". The owner merges.
3. **Counting without the computer (0 €).** A small private repo runs the view counter once an hour with the read-only key as a GitHub secret. The
   numbers stay private. Hourly instead of half-hourly stays below 2,000 minutes a month.
4. **Render server only when it hurts.** If films wait for the computer in two weeks out of four, rent a machine by the hour, render, copy the film
   back, delete the machine. No sign-ins on it, only code, voice and pictures.

Stop after each step and look whether the next one is still needed.

## Prices checked on 2026-12-30

- GitHub: standard machines are free for public repos. For private ones the billing page says 2,000 free minutes a month, the plans page 12 $ of use.
- Claude scheduled cloud tasks: included in Pro and Max, counted against the plan. Ordinary environment variables there are readable by everyone who uses the
  environment, so no key goes in.
- Hetzner, from price comparison pages, not from an order: 2 cores and 4 GB about 6 € a month with address, 8 cores and 16 GB about 16.50 €, plus tax.
  The cheap ones were often sold out. An always-on server also needs updates, which is work.

## Left out on purpose

An always-on server, Docker, a database, a dashboard on the internet, browser sign-ins on a remote machine. None of them solves a problem we have
today. The owner's rule from 2026-12-29 applies: the easiest and most secure version.

## Sources

[GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) ·
[Claude cloud environments](https://code.claude.com/docs/en/cloud-environments) ·
[Claude scheduled tasks](https://code.claude.com/docs/en/routines) ·
Hetzner prices, third party: [ployz](https://ployz.dev/blog/hetzner-pricing), [trackvps](https://trackvps.com/hetzner-cloud-pricing)
