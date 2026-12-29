# Claude Crashed My PC. Every Limit Worked. — Deep Build Lab Upload Sheet

## Title

Claude Crashed My PC. Every Limit Worked.

## Description

On December 22 my whole computer went down: black screen, hard reset. Several Claude Code sessions were rendering 3D pictures side by side. Every command had its own limit of six renders. Nobody counted them together.

What we changed:
1. One gate for the whole computer: two renders at a time, the others wait in line.
2. A PreToolUse hook that checks every shell command first. Starting the renderer directly is blocked, and Claude is told which command to use.

Copy this: "Turn this rule into a PreToolUse hook that blocks the command and tells you what to do instead."

A hook like this reads the command text. It stops the usual ways, it is not a security wall.

The hook: https://github.com/TomStoryAI/youtube-factory/blob/main/.claude/hooks/render-guard.mjs
The gate: https://github.com/TomStoryAI/youtube-factory/blob/main/channels/pysio/tools/blender/guard.py

The whole YouTube Shorts factory, open source: https://github.com/TomStoryAI/youtube-factory

The animation is code, written with Claude. Voice and script are made with AI tools.

Unofficial. Not affiliated with Anthropic, OpenAI or Google.

#ClaudeCode #AICoding #Shorts

## Pinned comment

Which rule does Claude keep forgetting in your project? That one should be a hook. The factory behind this film: https://github.com/TomStoryAI/youtube-factory

## Instagram Reel

**Caption:**
> Every render had a limit. Together they took my whole computer down. Now a Claude Code hook stops it before it starts. The factory is open source: github.com/TomStoryAI/youtube-factory. Made with AI tools. #claudecode #hooks #coding #developer #blender

## TikTok

**Caption:**
> Every render had a limit. Together they took my whole computer down. Now a Claude Code hook stops it before it starts. Open source on GitHub: TomStoryAI/youtube-factory. #claudecode #hooks #coding #developer #blender

## Settings

| Field | Value |
|---|---|
| Category | Science & Technology |
| Language | English |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Not decided. All three films go out together on YouTube, TikTok and Instagram, after the human has approved them (G5) |
| Cover frame | 0:00 |
