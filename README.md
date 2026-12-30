# Baranda

An Android app that remembers when you last did things. *Baranda* is Bengali for
balcony.

**[Download the app](https://github.com/Dhritidipta/baranda/releases/latest)** or [try it in the browser](https://dhritidipta.github.io/baranda/)

![Four screens: the balcony by day, one plant, the garland of a month, and the balcony at night](docs/screens.jpg)

## What it is for

To-do apps nag about dates. Most of life has no date, only "it has been a while".

When did you last call Ma? Get a haircut? Change the gas cylinder? Each of those
gets a potted plant. It stays fresh while you keep up and droops when it has been
a while. Touch **Did it** and it stands back up.

- **It learns your pace.** You give a rough number to start with. After a few
  times the plant goes by the gap you really leave, so it droops when it has been
  long *for you*. You can also hold yourself to a fixed number.
- **It notices when a habit slips.** A plant that learns your pace also gets used
  to being neglected. When every three days has quietly become every seven, it
  says so and offers to hold you to the old pace.
- **A note for each time.** Who cut your hair, what the gas cylinder cost. Prices such
  as ₹905 are added up for the year.
- **Give a cutting.** Send a friend a link with one of your plants, to grow on their own
  balcony. It carries the name and the pace, never your history or notes.
- **Going away?** Pick the day you are back. It lists what will get thirsty
  meanwhile, to do before you leave, and lets the rest wait.
- **Garland.** Everything you do adds a flower to the month. The year view shows
  which months were good to which plant.
- **A widget** on the home screen shows what is due, with a button to tick it off.
- **One reminder a day**, only on days when something is thirsty.
- **Private.** The app has no internet permission and stays out of Google's cloud
  backup. Your data stays on the phone. To move it to a new one, save a copy as a
  file and open it there. It reminds you when the last copy is getting old.

Plants never die. The sky follows the clock, it rains from June to September,
lights go up for Diwali and New Year, and a cat visits when nothing is thirsty.

## Install it

On the phone, download `baranda.apk` from the
[latest release](https://github.com/Dhritidipta/baranda/releases/latest) and open it. Android will ask once whether to
allow installs from that app, and may warn that it doesn't know the developer.
Needs Android 8 or later.

[The website](https://dhritidipta.github.io/baranda/) is the same app without the widget and reminders. It
keeps its data in your browser. Add it to the home screen, also on an iPhone, and
it opens without internet.

## How it works

The screens are plain JavaScript bundled into one page, which the Android
app shows in a WebView. The phone side is a small amount of Java for what a page
can't do.

| Folder | What is there |
|---|---|
| `src/core/` | The rules, with no browser code: dates, rhythm, the garden, the drawing of plants |
| `src/ui/` | The screens |
| `src/web/` | What makes the website installable: manifest, icons, service worker |
| `android/java/` | WebView, widget, reminder, files |
| `android/test/` | Tests of the Java code |

**Rhythm.** A plant's pace is the median of your last six gaps. Until there are
four real gaps, your first guess counts as two of them. A median, not an average,
so one month away doesn't undo what it has learned.

**Plants.** Nothing is a stored picture. Each stem is walked segment by segment
from a random seed, and thirst bends the walk towards the ground. That is why a
plant can visibly recover when you water it.

**Cuttings.** The plant is written into the link after a `#`, a part that browsers never
send to a website. Whoever opens it sees a filled-in form, and nothing is planted before
they say so.

**Page and phone.** The rules exist only in JavaScript. On every change the page
hands Android a finished list of due dates for the widget and the reminder. What
you tick off there waits in a file until the page next opens and adds it to the
history.

## Develop

Needs Node 22 or later.

```
npm install
npm test
npm run build    # writes the website to dist/; index.html works on its own too
```

To build the Android app you need Ubuntu 24.04, for example in WSL. It uses the
Android tools packaged by Ubuntu, so there is no Android Studio or Gradle.

```
sudo apt install openjdk-21-jdk-headless aapt apksigner zipalign \
  dalvik-exchange android-framework-res maven curl zip
android/build.sh    # writes android/build/baranda.apk
android/test.sh     # runs the Java code on Android 14 classes
```

Run `npm run build` first. The first build makes a signing key in
`android/signing/`, which Git ignores. Keep a private copy of that folder. Android
only installs an update over an app signed with the same key.

## Releases

Every push to `main` runs the tests and updates the website. To release, raise the version in
`package.json` in your change. When that reaches `main`, GitHub makes the release with
its notes and download. A version that is already out is never replaced.

The release needs the signing key, kept as two
[repository secrets](https://docs.github.com/actions/security-guides/using-secrets-in-github-actions):

| Secret | Value |
|---|---|
| `SIGNING_KEYSTORE` | `android/signing/baranda.keystore`, encoded as base64 |
| `SIGNING_PASSWORD` | The text in `android/signing/password.txt` |

In PowerShell, this copies the first one to the clipboard:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\android\signing\baranda.keystore")) | Set-Clipboard
```

## Licence

MIT. The fonts, Tiro Bangla and Hind Siliguri, are under the SIL Open Font
License; their licences are in `src/fonts/`.
