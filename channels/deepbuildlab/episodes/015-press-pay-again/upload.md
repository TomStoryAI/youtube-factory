# Your Payment Froze. Press Again? — Deep Build Lab Upload Sheet

## Title

Your Payment Froze. Press Again?

## Description

You press Pay. The screen freezes. If you press again, you may pay twice.

Programs get stuck like that too. Our AI helper posts a reply for us, and the line goes dead. Did it arrive? The helper can't know.

So before it sends, it writes the comment's number on a list:

1. Number not there? Write it down, then send.
2. Number already there? Don't send again. A human takes a look.

The name for it is idempotency: do it twice, it counts once.

The rule: write it down first. Then do it.

Our test: 40 sample comments on a fake platform on our own computer, nothing was posted anywhere. We cut the line during every send and pressed Send again. Without the list, 40 got two answers. With it, nobody.

Good to know: the list has a price. If the first reply never arrived, it is not sent again by itself either. That's why a human looks.

For developers: the comment's ID is the primary key, and "sending" is stored before we post: https://github.com/TomStoryAI/comment-agent/pull/17

The payment is an everyday example. We did not test a shop.

The animation is code, written with Claude. Voice and script are made with AI tools.

Unofficial. Not affiliated with Anthropic.

#Programming #AIAgents #Shorts

## Pinned comment

Do you press again when a payment freezes? How our bot handles it: https://github.com/TomStoryAI/comment-agent/pull/17

## Instagram Reel

**Caption:**
> You press Pay. The screen freezes. Do you press it again? Our AI helper has the same problem when it posts a reply and the line goes dead. So it writes the number down first, then it sends. The name for it: idempotency. Do it twice, it counts once. Tested with 40 sample comments, nothing was posted. Made with AI tools. #programming #aiagents #softwareengineering #buildinpublic

## TikTok

**Caption:**
> Your payment froze. Do you press again? Our AI bot has the same problem, and one list fixes it. The name for it: idempotency. #programming #coding #aiagents #learntocode

## Settings

| Field | Value |
|---|---|
| Category | Science & Technology |
| Language | English |
| Audience | Not made for kids |
| Altered / synthetic content disclosure | Yes |
| Visibility | Scheduled for 2027-01-01, 21:00 (GMT+1) on YouTube, Instagram and TikTok |
| Cover frame | 0:02, the payment is frozen |
