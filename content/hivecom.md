---
title: Hivecom - A Community of Friends Since 2013
navigation: Hivecom
heading: Hivecom
description: The online community I started with Jokler and Trif in 2013 and still help run. Our own IRC and TeamSpeak servers with Discord bridged in, an open-source Nuxt and Supabase platform behind it, and Orbit, a communication platform built on IRC, up next.
image: /og/hivecom.jpg
date: 2026-10-17
scene: none
order: 30
category: Projects
style: hivecom
kit: hivecom
satellites:
  - title: Since 2013
    text: Started as a TeamSpeak server on a Raspberry Pi.
  - title: The people
    text: A few hundred friends around the world, free to join.
  - title: How we talk
    text: IRC on our own server, bridged to Discord, Telegram and Matrix.
    section: How we talk
  - title: Voice and the rest
    text: TeamSpeak for voice, plus movie nights and game servers.
    section: How we talk
  - title: The platform
    text: hivecom.net, open source under AGPL-3.0.
    section: The platform
  - title: What's next
    text: Orbit, a communication platform built on IRC.
    section: What's next
links:
  - name: Website
    icon: globe
    url: https://hivecom.net
  - name: GitHub
    icon: github
    url: https://github.com/hivecom/hivecom.net
---

Hivecom started in 2013 as a TeamSpeak server hosted at home on a Raspberry Pi. Jokler, Trif and I wanted somewhere to talk while we played, and that was the cheapest way to get one. Thirteen years on it's a few hundred friends from all around the world with its own infrastructure, website, forum and events calendar, and it is comfortably the longest-running thing I've been part of.

::cta{actions: [{label: 'Visit hivecom.net', href: 'https://hivecom.net'}, {label: 'Source on GitHub', href: 'https://github.com/hivecom/hivecom.net'}], note: 'Free to join.'}::

It isn't a company and it doesn't sell anything. Joining is free, the servers are paid for through Patreon and Ko-fi with the expenses published, and none of it is tied to a studio or publisher. It's a group of people who like playing games and building things together and have kept doing that across time zones for over a decade.

## How we talk

IRC is the primary chat, on our own Ergo server. That's a decision rather than nostalgia. We run the server, so nobody gets to change the terms under us, and a protocol that has worked for thirty years is not going to be discontinued. For the people who would rather stay in Discord, Telegram or Matrix, Matterbridge relays those rooms into the IRC channels and back, so nobody is cut off by their choice of client. Try it: pick where you're typing from and watch how each network shows it.

::hivecom-bridge{}
The labels and nick formats are the ones in our Matterbridge config. On IRC a relayed line arrives through Ergo's RELAYMSG as `nick/label`, so you always know which side someone is on.
::

TeamSpeak still carries voice, the same job it had on the Pi. Syncplay keeps movie nights in sync, and we host game servers for whatever the community is playing at the time.

All of it runs on NixOS. The server fleet is one flake, every host and service declared in it and deployed with deploy-rs, so a change is a commit and a redeploy is one command. The same host that runs the chat stack also runs photo sharing through Immich, monitoring through Netdata and a handful of community bots.

::hivecom-fleet::

## The platform

[hivecom.net](https://hivecom.net) is the front door, and the part of Hivecom I spend most of my time on. It's a Nuxt 4 and Vue 3 app on Supabase, with @dolanske/vui for the components, prerendered and deployed to GitHub Pages through GitHub Actions. The source is public under AGPL-3.0.

::hivecom-cells{items: [{title: 'Events', path: '/events', text: 'Listing and calendar, mirrored to Google Calendar and Discord scheduled events on every change, with an iCal feed to subscribe to.'}, {title: 'Servers', path: '/servers', text: 'Live game server listings and a live TeamSpeak channel viewer.'}, {title: 'Forum', path: '/forum', text: 'Threaded discussions. Every profile, event, game server, project, referendum and theme gets a linked discussion of its own the moment it is created.'}, {title: 'Community', path: '/community', text: 'Member profiles, projects, badges for things like years of membership, event hosting and forum activity, and a funding page that breaks down where the money goes.'}, {title: 'Votes', path: '/votes', text: 'A referendum system for community decisions and event planning.'}, {title: 'Chat', path: '/chat', text: 'An IRC web client built into the site, connected to our Ergo server over WebSocket.'}]}::

Under the hood it leans on Postgres more than most front ends. Roles and permissions ride in the session token as custom JWT claims. The linked discussions are triggers, kept in sync with their entity in both directions. Steam presence for members who opt in runs through a Postgres message queue that fans out to as many edge function workers as the backlog needs. Pick a flow and follow it through.

::hivecom-stack::

The chat is the piece that points at where this is going. A signed-in member authenticates to IRC with the same Supabase session they use for the site, and the auth bridge that checks it is already a piece of Orbit.

## Where the money goes

The funding page is the reason "expenses published" is more than a promise. This month's Patreon and Ko-fi income sits against a goal, and the goal is nothing more than the sum of the expenses that are running right now. The numbers below are a toy model with no units. The real ones are on [hivecom.net/community/funding](https://hivecom.net/community/funding).

::hivecom-ledger::

## How we got here

::hivecom-rings{items: [{year: '2013', title: 'Hivecom', role: 'Founded with Jokler and Trif', text: 'A home-hosted TeamSpeak server on a Raspberry Pi, back when I still went by Catlinman.'}, {year: '2022', title: 'hivecom.net', role: 'The repository opens', text: 'Jokler opened it in May with a license and a readme. The day after, Jan Dolanský put a static site in it, plain HTML and JavaScript.'}, {year: '2024', title: 'The current platform', role: 'Rebuilt on Nuxt and Supabase', text: 'I started the Nuxt project in May, in the same repository, with Supabase and the GitHub Pages deploy added the same day. Everything above grew out of that.'}, {year: '2025', title: 'docker-control', role: 'Containers from the admin panel', text: 'A small Hono and Deno API I wrote so the admin panel can list, start, stop and restart the containers the community runs.'}, {year: '2026', title: 'servers.nix', role: 'The fleet becomes a flake', text: 'The NixOS flake every host and service is declared in gets its first commit in January.'}, {year: '2026', title: 'Orbit', role: 'Spec and early prototype', text: 'The spec went up in April. The client repository and the Depot prototype followed in June.'}]}::

## What's next

Orbit is what we're building next: a communication platform built on IRC, everything your friend group needs from Discord, privately, on a $5 VPS. It's a polished client layer, a voice and video service and a file storage gateway, orchestrated into one product on top of infrastructure communities have trusted for thirty years, brought up with `docker compose up`.

::hivecom-orbit::

The reasoning comes from watching every Discord alternative die the same way: a custom protocol, a custom server, years spent chasing feature parity. Orbit owns only the parts where the product value lives. The IRC server is stock and so is the identity provider. Orbit builds the clients, Satellite and Depot, and everything else is someone else's maintenance burden.

The [spec](https://github.com/hivecom/orbit-spec) is written and public. The client, a Vue 3 monorepo, is an early prototype. Pieces are already in production on Hivecom: the auth bridge and Depot both run on our main server, and the web chat on hivecom.net is the deliberately disposable client that Orbit's embedded client is meant to replace. One rule from the spec I'm fond of: the code is written by humans. An LLM can be consulted, but it doesn't get to drive.
