<img src="assets/logo.svg" alt="" width="96">

# fivem-optimize

*[Version française](README.fr.md)*

**[Website](https://senderidentifier.github.io/fivem-optimize/)**

A Claude Code skill that makes a FiveM resource cheaper without changing what it does. It works with ESX, QBCore, Qbox, ox_core, standalone and custom frameworks: it reads your project first and reuses what is there.

It looks for needless `Wait(0)` loops, slow distance checks, events sent in loops, repeated database queries and NUI updates every frame. It leaves per-frame natives such as `DrawMarker` alone, and announces no gain without `resmon` numbers.

## Install

Inside Claude Code:

```
/plugin marketplace add senderidentifier/fivem-optimize
/plugin install fivem-optimize@fivem-optimize
```

Or copy `skills/fivem-optimize` into `~/.claude/skills/`.

## Use

Open your resources folder and ask: "optimize this resource". Commit or back up first, as it edits files. With a custom framework, keep its core resource in the folder so it can be read.

## Status

Early version. In one test on a small invented resource (one run each), results with and without the skill were nearly the same, and nothing was run in game. Feedback from real resources, with `resmon` before and after, is welcome.

## License

[MIT](LICENSE)
