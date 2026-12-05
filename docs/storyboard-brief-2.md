# Storyboard brief, round two: rig.wyrd.team

You are one of several designers working on this brief independently. Each of you proposes one idea for what this website is. The operator judges the proposals by looking at them. Do not look at the other designers' folders.

## What the site is for

In the operator's words:

> This is going to be a site that describes how we develop, from infrastructure, tools, apps, to technique.

What a visitor should leave with:

> What elements we have assembled, how they work together.

Who visits:

> Engineers who want to understand how we work, both internal and external. This helps Iradesa learn our stack, and for external engineers that we want to share how we do what we do.

It is a tour of the stack. It is not the story of one change moving through it; that was tried and rejected.

## What the operator asked for

> The website itself is fairly unambitious. I want something more physical, perhaps even 3d.
>
> We could make the experience much more like exploring a space than whatever convoluted 2 column crossed with the same old agent themes bullshit we did. If an agent is saying "swiss whatever", "newsprint whatever", etc then we are just generating slop.
>
> We are Wyrd Company. We need to think about that name. We name our products things like Xolotl, Wyrwood, Deck, Toha, Beholder, Menagerie. Sci-fi, Fantasy, Mythology, Cyberpunk are our creative inspirations.
>
> What could we do combining those two things with our stack, a set of layered interconnected elements? Lets get more creative here.

## What the first round did, and what the operator said about it

A first round of five proposals all read "wyrd" as fate. Two were wells and two were looms. The operator's response:

> The word `wyrd` does refer fate and the loom/threads/weaving.
>
> However, we also think of how it can sound when read: `weird` or `wired`.
>
> I would move away from the wells and looms. I think wells don't work so well just because they are an enclosed space - the only thing that can be done is to enclose the viewer.
>
> The convergence isn't what I expected.
>
> Let's open them up with the two different words you can interpret from `wyrd`. Again, cyberpunk, fantasy, sci-fi, anime. Just technological. What can we come up with when we aren't constrained by fate.

So: no wells, no looms, and not fate. The first round's proposals are in `public/storyboards/a` to `e`. Do not open them.

The operator pointed to three sites as examples of the ambition. Screen recordings and contact sheets of their frames:

- `/tmp/stack-refs/dl/ref1.mp4`, `/tmp/stack-refs/frames/ref1.jpg` (https://assets.awwwards.com/awards/element/2026/11/6af4d59c839dc434704784.mp4)
- `/tmp/stack-refs/dl/ref2.mp4`, `/tmp/stack-refs/frames/ref2.jpg` (https://assets.awwwards.com/awards/element/2026/11/6af765abd2dd8616703627.mp4)
- `/tmp/stack-refs/dl/ref3.mp4`, `/tmp/stack-refs/frames/ref3.jpg` (https://assets.awwwards.com/awards/element/2026/10/6ae31a3da20b3412814127.mp4)

About them, the operator said:

> These are examples of the bar I am setting. The actual design should not be constrained to these 3

## The material

What the stack actually holds is written down in `docs/foundation/` in this worktree. Start at `docs/foundation/README.md`. Your idea has to be able to carry this real material: the real elements, and the real ways they connect.

Ignore `concept.md` and `src/pages/1`, `2` and `3`. They are the rejected direction.

## What you deliver

A storyboard: stills and video that show what your idea is and what it is like to be in it. Not a working site. If the idea is picked, it will be built later with time and care, so do not let what is quick to build limit the idea.

- The operator said: "when the arena proposes a design, I want something visual to judge." The pictures carry the proposal. Words support them.
- The operator also said: "Lets ask for video showing the intended key motions/movement of the site as well as stills." Deliver both. `ffmpeg` is installed.
- Make the pictures by whatever means you have: image generation, rendered 3D stills, drawn or composed scenes, anything. Look at each picture, and at frames from each video, yourself before you deliver, and redo the ones that do not show what you meant.
- One idea, committed. Not a menu of options.
- Deliver a self-contained static page at `public/storyboards/<your letter>/index.html` in the worktree, with its images and video beside it. It is served by the local development server at `/storyboards/<your letter>/`. Open it there and check that it renders before you finish.
- Do not put your model's or provider's name on the page.
- Write only inside your own folder. Do not commit, and do not start or stop the dev server.

How many frames, what they show, and everything about the idea itself are yours to decide.
