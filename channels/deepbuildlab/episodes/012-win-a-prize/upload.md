# This Button Posts In Your Name. — Deep Build Lab Upload Sheet

## Title

This Button Posts In Your Name.

## Description

This button says "win a prize". Press it, and your AI helper posts an insult in your name.

The attack is called CSRF, cross-site request forgery. The idea behind it: the confused deputy. A program has your power, but somebody else gives the orders. The name comes from a paper by Norm Hardy, 1988.

How it works:

1. A little AI helper runs only on your computer. Strangers can't reach it.
2. Your browser runs on your computer too, and it opens any website.
3. A bad website can make your browser send the helper a note. The helper thinks it came from you.

The rule: don't trust the place. Check who is asking.

For developers: this is CSRF against an app on localhost that has no login. The fix compares the Origin header, which the browser writes, with our own address, and answers 403 to everybody else: https://github.com/TomStoryAI/comment-agent/pull/15

Our test: our own bot, a fake account, nothing was posted anywhere. The website has to know the port and the comment. Nobody attacked us.

The bot, open source: https://github.com/TomStoryAI/comment-agent

The animation is code, written with Claude. Voice and script are made with AI tools.

Unofficial. Not affiliated with Anthropic.

#AIAgents #WebSecurity #Shorts

## Pinned comment

Which of your tools runs "only on your computer"? Ours did too. The fix: https://github.com/TomStoryAI/comment-agent/pull/15

## Instagram Reel

**Caption:**
> This button says "win a prize". Press it, and your AI helper posts an insult in your name. The attack is called CSRF, the idea behind it is the confused deputy: your power, somebody else's orders. The rule: don't trust the place, check who is asking. We tried it on our own bot with a fake account, then fixed it. Made with AI tools. #aiagents #websecurity #claudecode #buildinpublic

## TikTok

**Caption:**
> One click on "win a prize", and your AI helper posts an insult in your name. The attack is called CSRF. Would your tools fall for it? Tested on our own bot, fake account. #aiagents #cybersecurity #coding #claudecode

## Settings

| Field | Value |
|---|---|
| Category | Science & Technology |
| Language | English |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Public on YouTube, Instagram and TikTok |
| Cover frame | 0:02, the insult has landed |
