# Win Go

**Everybody loves bingo night. Nobody loves running it.**

Your TV is the board, everyone's phone is their card, and your PC calls the balls out loud. When somebody presses BINGO!, the game stops and you know right away if the card is good. Then the whole room celebrates.

[![Players join with a QR code, play on their phones, call BINGO! and celebrate](pitch/win-go.gif)](pitch/win-go.mp4)

**[▶ Watch the video, with sound (1.5 minutes)](pitch/win-go.mp4)**

- **Nothing to install for your guests.** They scan one code, type their name, and get a card.
- **No phone? No problem.** Print cards for them.
- **Make it yours.** Pick the theme, the winning pattern, the prize and the music.

Ready to host? Start with [what you need](#what-you-need).

## Contents

1. [How it works](#how-it-works)
2. [What you need](#what-you-need)
3. Set up, once: [Arch Linux](#set-up-on-arch-linux) or [Windows 10](#set-up-on-windows-10)
4. [Rehearse before the party](#rehearse-before-the-party)
5. [Party night](#party-night)
6. [Playing on a phone](#playing-on-a-phone)
7. [Shortcut keys](#shortcut-keys)
8. [What players can see](#what-players-can-see)
9. [If something goes wrong](#if-something-goes-wrong)
10. [Update, move or remove Win Go](#update-move-or-remove-win-go)
11. [For developers](#for-developers)

## How it works

Win Go runs on your PC. It has your side, and links for everyone else:

| Side      | Address                                    | Who can open it                                                                            |
| --------- | ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Your side | <http://localhost:5173>                    | Only you, on this PC                                                                       |
| Display   | The display link, with a secret code in it | Everyone you give the link to. They can only watch: who joined, the board and the pattern. |
| Invite    | The invite link, the same for all players  | Every player. They type their name, get a card, and report BINGO!.                         |

There are two ways to let players in. Set up the one you need, or both:

- **Same Wi-Fi:** phones at the party open the link through your Wi-Fi.
- **Internet:** anyone, anywhere, opens a public link. This uses Tailscale, which is free. Only your PC needs it, not the players. Set it up on [Arch Linux](#5-set-up-tailscale-on-arch-linux-optional) or [Windows 10](#5-set-up-tailscale-on-windows-10-optional).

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

### 5. Set up Tailscale on Arch Linux (optional)

Tailscale Funnel is free and gives your PC a public web address, only for the player page. You do not need step 3 or any change on your router.

**Install and sign in, once.** The last line lets you use Tailscale without `sudo`:

```sh
sudo pacman -Syu --needed tailscale
sudo systemctl enable --now tailscaled
sudo tailscale up
sudo tailscale set --operator=$USER
```

`tailscale up` shows a link. Open it and sign in. If `tailscaled` does not start, restart the PC and try again: `pacman` may have updated the kernel.

**Rename the PC, if you like.** Its name is part of the public address, and it is also written in public certificate records that cannot be erased. Choose a name that says nothing about you, before you turn Funnel on for the first time. If you already share other apps with `tailscale serve`, their address changes too: run their `tailscale serve` command again after this step, and open them at the new address.

To rename:

```sh
tailscale set --hostname=PC-NAME
```

**Turn it on.** While Win Go runs, open a second terminal:

```sh
tailscale funnel --https=8443 8787
```

The first time, it shows a link where you must allow Funnel. Then it shows your address, like `https://PC-NAME.NETWORK-NAME.ts.net:8443`. Keep this terminal open.

Type the command exactly. 8787 is the player page. Never use 5173, which is your control side. Do not leave out `--https=8443`: without it, Tailscale uses port 443, where you may already share something else.

**Use the address.** On the Win Go Dashboard, press **Detect** next to "Public address", or paste the address there. All links and QR codes now use it.

**Test it.** Open the display link on a phone with Wi-Fi off, using mobile data. A new address can take up to 10 minutes to work.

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

### 5. Set up Tailscale on Windows 10 (optional)

Tailscale Funnel is free and gives your PC a public web address, only for the player page. You do not need step 3 or any change on your router.

**Install and sign in, once.**

1. Run the installer from <https://tailscale.com/download/windows>.
2. Right-click the Tailscale icon next to the clock (it can be behind the small arrow), choose **Log in** and sign in.
3. Open a **new** Command Prompt and run `tailscale status`. It should list this PC.

**Rename the PC, if you like.** Its name is part of the public address, and it is also written in public certificate records that cannot be erased. Choose a name that says nothing about you, before you turn Funnel on for the first time. If you already share other apps with `tailscale serve`, their address changes too: run their `tailscale serve` command again after this step, and open them at the new address.

To rename:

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

**Use the address.** On the Win Go Dashboard, press **Detect** next to "Public address", or paste the address there. All links and QR codes now use it.

**Test it.** Open the display link on a phone with Wi-Fi off, using mobile data. A new address can take up to 10 minutes to work.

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
- [ ] The TV window fills the TV, and a phone can scan the QR code on it from where people sit.
- [ ] A phone on your Wi-Fi opens the display link and shows each new ball.
- [ ] Another phone scans the invite QR code and joins with a name, and you see that name on the Dashboard. After you start, it marks a number and reports BINGO!, and you see the report.
- [ ] A phone with Wi-Fi off opens the public link, if you use one.
- [ ] You can read a printed card, and **Verify card** finds its number.
- [ ] The PC stays awake for as long as the party lasts.

Then press **Reset**. Keep the cards you printed.

## Party night

New to Win Go? Press **Watch demo** at the top of the Dashboard. It plays the guide for you, the organizer: a whole game, from setting up to the winner. **Video for players** switches to the one that players see when they press **How to play** on their phone, before the game starts. A voice explains each step in both. **Save video** gives you the file to send to others. To use other videos, replace `src/assets/demo.mp4` or `src/assets/how-to-play.mp4` with an MP4 of the same name and start `npm run party` again.

1. **Start.** Connect the TV as a second screen (extend, not duplicate). Start Win Go and open <http://localhost:5173>.
2. **Set up the event** on the Dashboard: title, date, the prize of the next game if there is one, theme, winning pattern, and sound. There is built-in music **while playing**, which starts with the game and gets quieter while a ball is called, and **while celebrating**. Press **Use my own** to choose your own file, or untick **Music** or **BINGO! music** for silence. When you press **Celebrate**, the BINGO! music starts from its beginning and the other pauses, until you press **Back to the Dashboard**. Both also play on a display that runs on another device, after somebody taps **Turn on sound** there. It follows your **Music** and **BINGO! music** settings, but always plays the built-in music, never your own file. Phones with a card play no music.
   - **Winning pattern:** press **Any line**, **Four corners**, **X** or **Full card**, or mark your own squares. With **Any line**, any full row, column or diagonal wins, and the free center counts. The TV and the phones then show the lines one after the other.
   - **Prize:** everybody sees "Playing for: ..." during the game, and the prize next to the winners when you celebrate. It stays until you change it, so check it before every game.
   - **Celebration:** mix confetti, fireworks, balloons, streamers, golden rain, party lights, party horns, a drum roll and cheering. Press **Try it** to see and hear your mix. Players do not see this preview. The **Effects** slider sets how loud the effects are on your PC.
3. **Choose the cards.**
   - **Their own cards:** players bring cards, and you check them yourself.
   - **Cards from this app:** players join with their phone, or you print cards, or both.
4. **Invite players.** On the Dashboard, press **Invite players**. Everybody scans the same QR code, or you press **Copy link** and send it. They type their name, and the app gives each of them a card.
   - **More cards for everybody:** under **Players on phones**, set **Cards for each player** to 2, 3 or 4. Players who already joined get the same number. You can change it until the first ball, and between games.
   - You see who joined, with their card numbers, in that window and on the Dashboard. Press the X next to a name to remove a player. Their phone loses every card, and they can join again.
   - Every name can be used only once. "Lola" and " lola " count as the same, so the second one must add a last name or a nickname.
   - Joining closes when you press **Start the game**. For somebody who is late, press **Let more players join** next to **BINGO!** on the Game screen. That works until the first ball. Later ones see the board, and can join after you press **Reset**: joining is then open until the next first ball, or until you press **Close joining**.
   - **For players without a phone:** open **Printed cards (optional)**, pick a design, type how many, and press **Create cards**. You can add names under **Cards and player names**. There, each card also says whether you created it or a player joined with it on a phone, and you can delete a single card or remove its player. Press **Print** and print on A4 paper at 100%, or press **Download PDF** to keep a file. There are 4 cards on each page. To print only some cards, for example the ones you added later, type their numbers first, such as `1-5, 8`. To print a single card, you can also press **Print** on that card under **Cards and player names**.
5. **TV.** Press **Display link** on the Dashboard, then **Open the TV window**. Drag that window to the TV, click it and press F11. Before the game, the TV shows a QR code to join and the names of the players who joined. If you change the public address, open the TV window again, so the QR code is right. The same display link is for people who only watch: they see the names, the board and the pattern, but no QR code. You also find it in the game controls (key M).
   - Everybody also sees a line such as "3 players are close to BINGO!". It counts players who need one more number, or none, so it never tells that somebody has already won, and it has no names. Printed cards count too, also the ones nobody uses. To hide it, untick **Show how many players are close to BINGO!** under **TV and links**.
6. **Start.** When everybody has joined, press **Start the game**. The cards appear on the phones by themselves. Until then, players see that they are in and that the game has not started. After you press it, nobody new can join, and the TV and the phones show "Get ready! Joining is closed." until the first ball.
7. **Play.** Press **Call** for one ball, or **Auto** to keep calling. The balls tumble in a cage while the shaker plays, then the next ball comes out on every screen as the voice says it. Without **Shaker**, it comes out at once. If somebody presses BINGO! while the balls tumble, no new ball comes out. A bar shows how long it takes until the next ball. Change the pause with the slider in the game controls (key M) or with ↑ and ↓, and the bar follows at once.
8. **Check a winner.** Press **BINGO!**.
   - **Reports from phones:** a button such as "2 BINGO! reports" appears, only on your screen. Press it. The app shows for each card if it is right or what is missing. Press **Accept** or **Reject**, and only that player sees your answer. There can be several winners: accept them all, then press **Celebrate**. Everybody then sees their names and card numbers, on the TV and the phones too, until you press **Back to the Dashboard**. There, press **Back to the game** to play on for another prize, or **Set up a new game**. Every report also stops **Auto**, right or wrong, so you can check it first. Press **Auto** again to go on. Until you answer, the display shows who called BINGO!, with their name and card number, but not if it is right.
   - **Sleepers:** a card wins only until the next ball comes out. The app gives time for that: when a ball completes a card, **Auto** waits 4 seconds longer. With **Call** you decide yourself how long to wait. A card that nobody claimed in time is a sleeper: it cannot win anymore in this game, also not with another line. The app tells you when a report is for a sleeper. Several cards can win on the same ball.
   - **Disqualify:** for a wrong or late BINGO!, you can also press **Disqualify** and write a reason, which only that player sees. They are out of this game with all their cards, and can play again in the next one. To take it back, press **Reject**.
   - With printed cards from this app, type the card number and press **Verify card**. If it is right, press **Celebrate**. A small notice such as "2 cards won" also tells you, only on your screen, that somebody has won. Press it to see which cards.
   - With their own cards, compare the card with the board yourself, then press **Celebrate**.
9. **Next game.** Open the game controls (key M) and press **Reset**. The finished game is saved under **Finished games** on the Dashboard. If you started a game by mistake, press **Cancel game** instead: it is not saved, and players keep their cards. To change the event first, press **Set up a new game** on the Dashboard instead.

## Playing on a phone

For players who opened the invite link. It works best when the phone is upright.

1. **Join.** Type your name and press **Join**. Keep the page open: your card appears when the game starts.
2. **Mark.** Tap a number on your card after it was called. Tap it again to remove the mark. You can mark any number, called or not, so check the called balls first: only called numbers count. With several cards, mark the number on each card yourself. Scroll down to see them all.
3. **Look.** Press **Board and pattern** to see all called numbers and the pattern you need. Press **My card** to go back.
4. **Win.** **BINGO!** lights up when your marks fill the pattern. Press it before the next ball is called, or your card is a sleeper and is out for this game. The app does not check your marks: the game stops, the organizer checks your card, and the answer appears on your phone. After a wrong BINGO! you can go on, unless the organizer disqualifies you. With several cards, it sends every card that is full.

Your card and marks stay after a refresh. You keep the same card in the next game, without the marks.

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

Before the game starts, everybody with a link can see the names of the players who joined. They **can** also see the title, theme, winning pattern, prize, called balls, how many players are close to BINGO! (if you leave that on), and a full-screen BINGO! with your effects when you press Celebrate. While that is open, they also see the names and card numbers of the winners. When somebody reports BINGO! from a phone, the display shows their name and card number until you answer. To show only the card number, leave the name of a printed card empty.

A player who joined also sees their own cards, and your answer to their own BINGO! reports. Somebody who tries a name that is already used is told so.

They **cannot** see other cards, the names of the players after the game started, who has won before you celebrate, how many cards won, or finished games. Apart from their name, their own marks and their BINGO! report they cannot change or send anything, they cannot open your Dashboard, and their page is silent until they tap **Turn on sound**.

Anyone who has a link can use it and pass it on. The links stay the same after a restart. To stop the old links, press **Make a new link** in the Display link window. The invite link changes too. Players keep their card when they open the new one on the same phone.

## If something goes wrong

- **"Port ... is already used".** Win Go is probably already running in another window. Close that one and start again.
- **"Players are not updating".** The window with `npm run party` was closed or stopped. Start it again and the phones catch up by themselves. You can keep calling balls, but do not refresh your own page until it runs again.
- **"Another browser is controlling the players' screens".** The Dashboard is open in two browsers, for example Chrome and Firefox, or in a private window. Only one of them can show its game to the players. Close the one you do not need, or press **Use this one instead** in the window you want. The other window then says "Another browser took over the players' screens". Each browser has its own game and cards, so continue in the one where you made the cards.
- **Phones cannot open the link.** The Wi-Fi link works only on the same Wi-Fi, not on a guest network. Check the firewall step of your setup. If `npm run party` shows more than one link, try the others. For the public link, check that the Funnel window is still open. After **Make a new link**, only the newest link works.
- **"The name is already taken", but it is the same player.** They use another phone or another browser, for example first inside a chat app and then in Safari. On the Dashboard, open **Cards and player names**, press **QR** next to their card, and let them scan it. Or remove the player with the X, and they can join again with a new card.
- **"You are not in the game anymore" on a phone.** You removed that player or deleted all cards. They can join again.
- **No sound on a phone.** Tap **Turn on sound** at the top of the player page. Phones need this tap again after a refresh, and sometimes after the screen was locked. Turn up the media volume. The sound can come about a second later than on your PC, so in the same room it is nicer to leave the phones silent. Phones with a card play no music.
- **No sound on the PC.** Sound comes from your window, not from the TV window on the same PC. Check **Voice** and **Shaker** in the settings, the volume of the PC, and which speakers it uses. With an HDMI cable, sound may go to the TV.
- **Effects do not move.** The device is set to reduce motion or animations. Turn that off in its accessibility settings.
- **The music does not start.** Browsers block sound until you click. Click anywhere in your window. If it says it cannot play the file, try an MP3.
- **The PC went to sleep.** Wake it. The game is saved. If phones stay on "Reconnecting", start `npm run party` again, and the Funnel too if you use it. Then repeat the keep-awake step.
- **"Win Go is already open in another window or tab".** Use the first window, or close it.
- **Printed cards.** Never press **Delete card** or **Delete all cards** for cards that players have on paper. New cards get other numbers, so the app can no longer check the printed ones.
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

It is a React and TypeScript app built with Vite, plus a small Node server without a framework. The organizer's browser owns the game and keeps it in localStorage (the music file is in IndexedDB). On every change it sends a small public snapshot, defined in `src/utils/snapshot.ts`, to `server/`. That server has two listeners: one for the organizer, only on this PC, and one for players behind a secret code in the link, which serves just the files of `player.html`, the snapshot, and to each player their own card. Players can send only their name to join and a BINGO! report for their own card (`server/cardDesk.ts`). A phone makes its own secret and joins with it; the organizer's browser then makes the card. The player page (`src/player/`) asks for the snapshot about once a second. The browser also sends the cards with the names to the server on this PC, which needs them to refuse double names. Players get only their own card, and the winners while you celebrate. The history never leaves the organizer's browser.
