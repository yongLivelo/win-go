# Win Go

Win Go calls the balls for a bingo party. You run the game on one PC, the TV shows the board, and everybody can follow along on their phone. It can also print bingo cards and tell you, privately, who has won.

## Contents

1. [How it works](#how-it-works)
2. [What you need](#what-you-need)
3. Set up, once: [Arch Linux](#set-up-on-arch-linux) or [Windows 10](#set-up-on-windows-10)
4. [Rehearse before the party](#rehearse-before-the-party)
5. [Party night](#party-night)
6. [Shortcut keys](#shortcut-keys)
7. [What players can see](#what-players-can-see)
8. [If something goes wrong](#if-something-goes-wrong)
9. [Update, move or remove Win Go](#update-move-or-remove-win-go)
10. [For developers](#for-developers)

## How it works

Win Go runs on your PC. It has two sides:

| Side        | Address                                   | Who can open it                                     |
| ----------- | ----------------------------------------- | --------------------------------------------------- |
| Your side   | <http://localhost:5173>                   | Only you, on this PC                                |
| Player side | The player link, with a secret code in it | Everyone you give the link to. They can only watch. |

There are two ways to let players in. Set up the one you need, or both:

- **Same Wi-Fi:** phones at the party open the link through your Wi-Fi.
- **Internet:** anyone, anywhere, opens a public link. This uses Tailscale, which is free. Only your PC needs it, not the players.

You need neither if you only use the TV.

## What you need

- A PC with Arch Linux or 64-bit Windows 10, and an up-to-date browser such as Chrome, Edge or Firefox.
- Internet for the setup. On the night, you need it only for the public link.
- About 500 MB of free disk space.
- Optional: a TV as a second screen, and a printer for the cards.

Set everything up a few days before the party. **Use the same PC and the same browser for everything.** The cards you print are saved only there.

## Set up on Arch Linux

### 1. Install

```sh
sudo pacman -Syu --needed nodejs npm git
```

Win Go was tested with Node.js 26.15.1. Check yours with `node --version`.

Get the Win Go folder, go into it and install its parts. If you already have the folder, skip the `git clone` line. This needs internet once. Warnings are normal, as long as it does not end with an error:

```sh
git clone https://github.com/yongLivelo/win-go.git
cd win-go
npm install
```

### 2. Start it

```sh
npm run party
```

Wait for "Win Go is running" and keep the terminal open. Open <http://localhost:5173> in your browser. You should see the Dashboard. To stop Win Go, press Ctrl+C in the terminal.

To start it another day, go into the folder first: `cd win-go`, then `npm run party`.

### 3. Let phones on your Wi-Fi in

Only needed if this PC has a firewall. Check with `systemctl is-active firewalld ufw`. If both say `inactive`, skip this step.

With **firewalld**, find the zone of your network, then open the port in that zone (here `public`):

```sh
sudo firewall-cmd --get-active-zones
sudo firewall-cmd --zone=public --add-port=8787/tcp
```

This lasts until you restart the PC, so do it again on the day. To close it sooner:

```sh
sudo firewall-cmd --zone=public --remove-port=8787/tcp
```

With **ufw**, open it, and close it after the party:

```sh
sudo ufw allow 8787/tcp
sudo ufw delete allow 8787/tcp
```

### 4. Keep the PC awake

On the night, start Win Go with this command instead. The PC goes back to normal when you stop it:

```sh
systemd-inhibit --what=idle:sleep:handle-lid-switch npm run party
```

Also turn off the screen saver and screen lock in your desktop settings, because some desktops ignore this command. Plug in the charger.

### 5. Let anyone on the internet watch (optional)

This uses Tailscale Funnel, which is free. It gives your PC a public web address, only for the player page. You do not need step 3 or any change on your router for this.

**Install and sign in, once.** The last line lets you use Tailscale without `sudo`:

```sh
sudo pacman -Syu --needed tailscale
sudo systemctl enable --now tailscaled
sudo tailscale up
sudo tailscale set --operator=$USER
```

`tailscale up` shows a link. Open it and sign in. If `tailscaled` does not start, restart the PC and try again: `pacman` may have updated the kernel.

**Rename the PC, if you like.** Its name is part of the public address, and it is also written in public certificate records that cannot be erased. Choose a name that says nothing about you, before you turn Funnel on for the first time:

```sh
tailscale set --hostname=PC-NAME
```

**Turn it on.** While Win Go runs, open a second terminal:

```sh
tailscale funnel --https=8443 8787
```

The first time, it shows a link where you must allow Funnel. Then it shows your address, like `https://PC-NAME.NETWORK-NAME.ts.net:8443`. Keep this terminal open.

Type the command exactly. 8787 is the player page. Never use 5173, which is your control side. Do not leave out `--https=8443`: without it, Tailscale uses port 443, where you may already share something else.

**Use the address.** On the Win Go Dashboard, press **Detect** next to "Public address", or paste the address there. The player link and QR code now use it.

**Test it.** Open the player link on a phone with Wi-Fi off, using mobile data. A new address can take up to 10 minutes to work.

**Turn it off.** Press Ctrl+C in the second terminal, then check:

```sh
tailscale funnel status
```

Nothing in the list may say "Funnel on". If something with `:8443` does, run `tailscale funnel --https=8443 off` and check again. Then empty the "Public address" field on the Dashboard.

Your Arch setup is ready. Continue with [the rehearsal](#rehearse-before-the-party).

## Set up on Windows 10

Type all commands in **Command Prompt**: press Start, type `cmd`, press Enter. PowerShell often blocks `npm` with a message about scripts being disabled.

### 1. Install

1. Download Node.js from <https://nodejs.org>: the Windows Installer (.msi), version 26. Run it and keep the suggested choices. Win Go was tested with Node.js 26.15.1 on Windows 10 (22H2).
2. Get the Win Go folder. Open <https://github.com/yongLivelo/win-go>, press **Code**, then **Download ZIP**. Right-click the file, choose **Extract All**, and move the folder that has `package.json` directly inside it to `C:\win-go`.

   You can also copy the folder from another PC, for example with a USB stick. Leave out `node_modules`: it works only on the system where it was installed.

3. Open a new Command Prompt, go into the folder and install its parts. This needs internet once. Warnings are normal, as long as it does not end with an error:

```bat
node --version
cd /d C:\win-go
npm install
```

### 2. Start it

```bat
cd /d C:\win-go
npm run party
```

Wait for "Win Go is running" and keep the window open. Open <http://localhost:5173> in your browser. To stop Win Go, press Ctrl+C in that window. If it asks "Terminate batch job (Y/N)?", type `Y` and press Enter.

### 3. Let phones on your Wi-Fi in

The first time you start Win Go, Windows Firewall asks about Node.js. Tick **Private networks** only, not public ones, and press **Allow access**. You need an administrator account.

Your Wi-Fi must also be a private network: Start > Settings > Network & Internet > Wi-Fi > your network > **Private**. Do this only at home, not on a hotel or café network.

If you pressed Cancel, Windows keeps blocking and does not ask again. Open "Allow an app through Windows Firewall" from the Start menu, press **Change settings**, and tick **Private** for Node.js.

If Windows never asked, right-click Command Prompt in the Start menu, choose **Run as administrator**, and open the port yourself. The second line closes it again after the party:

```bat
netsh advfirewall firewall add rule name="Win Go" dir=in action=allow protocol=TCP localport=8787 profile=private
netsh advfirewall firewall delete rule name="Win Go"
```

### 4. Keep the PC awake

Start > Settings > System > **Power & sleep**. Write down the current values, then set Screen and Sleep to **Never**. On a laptop, plug in the charger and leave the lid open. Put the old values back after the party.

### 5. Let anyone on the internet watch (optional)

This uses Tailscale Funnel, which is free. It gives your PC a public web address, only for the player page. You do not need step 3 or any change on your router for this.

**Install and sign in, once.** Download the installer from <https://tailscale.com/download/windows> and run it. Right-click the Tailscale icon next to the clock (it can be behind the small arrow) and choose **Log in**. Command Prompt windows that were already open do not know the `tailscale` command yet, so open a new one.

**Rename the PC, if you like.** Its name is part of the public address, and it is also written in public certificate records that cannot be erased. Choose a name that says nothing about you, before you turn Funnel on for the first time:

```bat
tailscale set --hostname=PC-NAME
```

**Turn it on.** While Win Go runs, open a second Command Prompt:

```bat
tailscale funnel --https=8443 8787
```

If access is denied, close it, right-click Command Prompt in the Start menu, choose **Run as administrator**, and try again.

The first time, it shows a link where you must allow Funnel. Then it shows your address, like `https://PC-NAME.NETWORK-NAME.ts.net:8443`. Keep this window open.

Type the command exactly. 8787 is the player page. Never use 5173, which is your control side. Do not leave out `--https=8443`: without it, Tailscale uses port 443, where you may already share something else.

**Use the address.** On the Win Go Dashboard, press **Detect** next to "Public address", or paste the address there. The player link and QR code now use it.

**Test it.** Open the player link on a phone with Wi-Fi off, using mobile data. A new address can take up to 10 minutes to work.

**Turn it off.** Press Ctrl+C in the second Command Prompt, then check:

```bat
tailscale funnel status
```

Nothing in the list may say "Funnel on". If something with `:8443` does, run `tailscale funnel --https=8443 off` and check again. Then empty the "Public address" field on the Dashboard.

Your Windows setup is ready. Continue with [the rehearsal](#rehearse-before-the-party).

## Rehearse before the party

Play one short game with the real TV, speakers, printer and a few phones:

- [ ] Win Go starts, and the Dashboard opens at <http://localhost:5173>.
- [ ] You hear the shaker and the voice from the right speakers.
- [ ] The TV window fills the TV.
- [ ] A phone on your Wi-Fi opens the player link and shows each new ball.
- [ ] A phone with Wi-Fi off opens the public link, if you use one.
- [ ] You can read a printed card, and **Verify card** finds its number.
- [ ] The PC stays awake for as long as the party lasts.

Then press **Reset**. Keep the cards you printed.

## Party night

1. **Start.** Connect the TV as a second screen (extend, not duplicate). Start Win Go and open <http://localhost:5173>.
2. **Set up the event** on the Dashboard: title, date, theme, winning pattern, and sound. There is built-in music **while playing**, which starts after you finalize and gets quieter while a ball is called, and **while celebrating**. Press **Use my own** to choose your own file, or untick **Music** or **BINGO! music** for silence. When you press **Celebrate**, the BINGO! music starts from its beginning and the other pauses, until you press **Back to the game**. Both play only on your PC.
   - **Celebration:** mix confetti, fireworks, balloons, streamers, golden rain, party lights, party horns, a drum roll and cheering. Press **Try it** to see and hear your mix. Players do not see this preview. The **Effects** slider sets how loud the effects are on your PC.
3. **Choose the cards.**
   - **Their own cards:** players bring cards, and you check them yourself.
   - **Cards from this app:** pick a design, type how many, and press **Create cards**. You can add names under **Cards and player names**. Press **Download PDF** and print it on A4 paper at 100%. There are 4 cards on each page.
4. **Finalize.** Press **Finalize and get the link**. Until then, players see "Waiting for the game to start".
5. **Share.** Press **Copy link** and send it, or let people scan the QR code. You find this window again under **Player link** in the game controls (key M).
6. **TV.** Press **Open the TV window**, drag that window to the TV, click it and press F11.
7. **Play.** Press **Call** for one ball, or **Auto** to keep calling. You can still change the settings.
8. **Check a winner.** Press **BINGO!**.
   - With cards from this app, type the card number and press **Verify card**. If it is right, press **Celebrate**. A small notice such as "2 cards won" also tells you, only on your screen, that somebody has won. Press it to see which cards.
   - With their own cards, compare the card with the board yourself, then press **Celebrate**.
9. **Next game.** Open the game controls (key M) and press **Reset**. The finished game is saved under **Finished games** on the Dashboard. To change the event first, press **Set up a new game** on the Dashboard instead.

## Shortcut keys

They work on the Game screen.

| Key   | What it does               |
| ----- | -------------------------- |
| Space | Call a ball                |
| A     | Start or stop auto-calling |
| B     | BINGO! check               |
| M     | Open or close controls     |
| Esc   | Close controls             |
| ↑     | Longer auto pause          |
| ↓     | Shorter auto pause         |
| F     | Fullscreen on or off       |
| R     | Reset the balls            |
| ?     | Show this list             |

## What players can see

They **can** see the title, theme, winning pattern, called balls, and a full-screen BINGO! with your effects when you press Celebrate.

They **cannot** see cards, names, who has won, how many cards won, or finished games. They cannot change anything or open your Dashboard, and their page is silent until they tap **Turn on sound**.

Anyone who has the link can watch and pass it on. The link stays the same after a restart. To stop an old link, press **Make a new link** in the Player link window.

## If something goes wrong

- **"Port ... is already used".** Win Go is probably already running in another window. Close that one and start again.
- **"Players are not updating".** The window with `npm run party` was closed or stopped. Start it again and the phones catch up by themselves. You can keep calling balls, but do not refresh your own page until it runs again.
- **"Another browser is controlling the players' screens".** The Dashboard is open in two browsers, for example Chrome and Firefox, or in a private window. Only one of them can show its game to the players. Close the one you do not need, or press **Use this one instead** in the window you want. The other window then says "Another browser took over the players' screens". Each browser has its own game and cards, so continue in the one where you made the cards.
- **Phones cannot open the link.** The Wi-Fi link works only on the same Wi-Fi, not on a guest network. Check the firewall step of your setup. If `npm run party` shows more than one link, try the others. For the public link, check that the Funnel window is still open. After **Make a new link**, only the newest link works.
- **No sound on a phone.** Tap **Turn on sound** at the top of the player page. Phones need this tap again after a refresh, and sometimes after the screen was locked. Turn up the media volume. The sound can come about a second later than on your PC, so in the same room it is nicer to leave the phones silent. Music plays only on your PC.
- **No sound on the PC.** Sound comes from your window, not from the TV window. Check **Voice** and **Shaker** in the settings, the volume of the PC, and which speakers it uses. With an HDMI cable, sound may go to the TV.
- **Effects do not move.** The device is set to reduce motion or animations. Turn that off in its accessibility settings.
- **The music does not start.** Browsers block sound until you click. Click anywhere in your window. If it says it cannot play the file, try an MP3.
- **The PC went to sleep.** Wake it. The game is saved. If phones stay on "Reconnecting", start `npm run party` again, and the Funnel too if you use it. Then repeat the keep-awake step.
- **"Win Go is already open in another window or tab".** Use the first window, or close it.
- **Printed cards.** Never press **Delete all cards** after printing. New cards get other numbers, so the app can no longer check the printed ones.
- **My cards or finished games are gone.** They are saved in one browser on one PC. Another browser, a private window, another PC or clearing the browser data starts empty. Always open <http://localhost:5173>.

- **"npm" is not recognized, or command not found.** Node.js is not installed, or this window was open before you installed it. Open a new one. On Windows, use Command Prompt, not PowerShell.
- **"Could not read package.json".** You are in the wrong folder. Go into the Win Go folder first, with `cd`.
- **`npm install` ends with an error.** Check the internet connection and run it again. If the folder came from another PC, delete `node_modules` in it first.
- **"tailscale" is not recognized, or access is denied.** On Windows, open a new Command Prompt, as administrator if needed. On Arch, run `sudo tailscale set --operator=$USER` once.
- **Detect finds no public address.** Funnel must be running in the second window, for port 8787. You can also paste the address that window shows.

## Update, move or remove Win Go

**Update.** Not on party day. Stop Win Go, get the new version, and run `npm install` and `npm run party` again. With `git`, get it with `git pull`. With a ZIP, extract it to a new folder. Cards and finished games stay, because they are saved in your browser and not in the folder.

**Move to another PC.** Cards and finished games do not move with the folder. Set up the other PC, and create and print the cards there.

**Remove.**

1. Turn Funnel off, as described in your setup.
2. Close the firewall port again.
3. Delete the Win Go folder.
4. To delete the cards and finished games too, clear the browser data for `localhost:5173`.

## For developers

```sh
npm run dev      # organizer side only, with live reload
npm test         # unit tests
npm run lint     # code check
npm run build    # type check and build into dist/
npm run party    # build, then start both servers
```

With `npm run dev` there is no player page, so it always says "Players are not updating". The ports can be changed with the environment variables `ORGANIZER_PORT` and `PLAYER_PORT`.

It is a React and TypeScript app built with Vite, plus a small Node server without a framework. The organizer's browser owns the game and keeps it in localStorage (the music file is in IndexedDB). On every change it sends a small public snapshot, defined in `src/utils/snapshot.ts`, to `server/`. That server has two listeners: one for the organizer, only on this PC, and one for players, which is read-only and serves just the files of `player.html` and the snapshot behind a secret code in the link. The player page (`src/player/`) asks for the snapshot about once a second. Cards, names, winners and history never leave the organizer's browser.
