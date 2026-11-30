---
title: Lethal Company Mods - Locker and Malfunctions
navigation: Lethal Company
heading: Lethal Company
description: Two Lethal Company mods with over 3.4 million downloads between them. Locker adds an enemy that hunts your attention, Malfunctions breaks the ship and gives you a way to fix it.
image: /og/lethal-company.jpg
date: 2026-10-17
scene: SceneLethal
order: 20
category: Projects
style: lethal-company
kit: lethal
lede: Two mods, both still maintained, on Thunderstore since February 2024. More than 3.4 million downloads between them.
mods:
  - name: Locker
    kind: Enemy
    anchor: locker
  - name: Malfunctions
    kind: Ship failures
    anchor: malfunctions
art:
  src: /img/lethal-company/art.webp
  alt: My entry to the Lethal Company community art competition, the crew at work inside the ship
  caption: My entry to the community art competition.
links:
  - name: Thunderstore
    icon: box
    url: https://thunderstore.io/c/lethal-company/p/zealsprince/
  - name: Locker
    icon: github
    url: https://github.com/zealsprince/lc-locker
  - name: Malfunctions
    icon: github
    url: https://github.com/zealsprince/lc-malfunctions
---

::lethal-memo{to: 'All crew', re: 'Why these two exist', filed: 'February 2024'}
Lethal Company is the game I have modded most, and by reach it is comfortably the widest-travelled work I have done. Two mods, both still maintained, with more than 3.4 million downloads between them.

Both exist for the same reason. Lethal Company's core loop is excellent and it settles. Once a crew knows the maps and the monsters, the game stops surprising them, and the tension that made it worth playing drains out. These two put pressure back without arguing with the rules the game already taught you.
::

::lethal-quota{total: 3400000, mods: [{name: 'Locker', value: 2400000, label: '2.4M'}, {name: 'Malfunctions', value: 1000000, label: '1M'}], dependents: 1900, since: 'February 2024', maintained: 2}::

::lethal-creature{id: 'locker', name: 'Locker', image: '/img/lethal-company/locker.webp', alt: 'Locker icon', video: '/img/lethal-company/locker-bestiary.mp4', poster: '/img/lethal-company/locker-bestiary.webp', summary: 'A new enemy that responds to what players can and cannot see.', fields: [{label: 'Class', value: 'Enemy'}, {label: 'On file since', value: 'February 2024'}, {label: 'Status', value: 'Maintained'}], assessment: 'For a new player it is a scare. For an experienced crew it is the moment the map stops being memorised.', addendum: 'The part I did not expect is how many community modpacks depend on it. Plenty of people have run into Locker without ever knowing whose mod it was, which is about the best outcome a mod can have.', href: 'https://thunderstore.io/c/lethal-company/p/zealsprince/Locker/', cta: 'On Thunderstore'}
It borrows the instinct behind the coilhead, where looking is the mechanic, then does something else with it. The goal was situational rather than constant. It is not another thing patrolling the halls padding out the encounter table, it is something that turns a corridor you had already solved back into a decision.
::

::lethal-status{id: 'malfunctions', name: 'Malfunctions', image: '/img/lethal-company/malfunctions.webp', alt: 'Malfunctions icon', summary: 'Random ship failures, and a way to deal with them.', since: 'February 2024', systems: [{name: 'Lockdown', fault: 'Door sealed until 10pm, controls disabled', effect: 'Seals the door until 10pm with the controls disabled, so your usual retreat is gone.'}, {name: 'Navigation', fault: 'Routing overwritten, destination unknown', effect: 'Waits until the ship is back in orbit, overwrites the routing commands and steers you to a random moon for free, with no read on the moon or its weather.'}], recovery: 'When a malfunction is scheduled for the day, a repair bot is guaranteed to spawn in the dungeon. Bring it back and it clears everything.', href: 'https://thunderstore.io/c/lethal-company/p/zealsprince/Malfunctions/', cta: 'On Thunderstore'}
The point was never damage for its own sake. Each malfunction takes something the crew relies on and removes it, then hands back a route to recovery, so the day becomes a problem to solve rather than a run to write off.

That guarantee is the whole design. It turns a malfunction into an objective instead of a punishment, and it gives the crew a reason to go somewhere they otherwise would not have gone.
::

I also maintain the Vanilla Enhanced and Extended modpacks for people who would rather not assemble a mod list themselves.
