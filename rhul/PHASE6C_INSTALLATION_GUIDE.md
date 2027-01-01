# RHUL Digital Campus: how to install it

Built by Alex Philip. An independent project, not an official service of Royal Holloway, University of London.

There are three ways to have it. All three are the same program.

| | Needs a connection | For |
|---|---|---|
| **Web page** | the first time | everybody |
| **Web app** (installed from the page) | once, about 5 MB | phones, tablets, computers |
| **Desktop application** | only to download it | Mac, Windows, Linux |

## 1. Web page

Open <https://alexphilip01.github.io/rhul.html>. Nothing to install.

## 2. Web app, for use without a connection

1. Open the page once with a connection.
2. Open **Settings → Screen and device** and wait for **“Ready to use without the internet”**. It says so only when every file has been saved and checked. The bar shows how far it is. If the connection is set to save data, press **Save for offline use**.
3. Put it on the home screen:

| Device | How |
|---|---|
| iPhone, iPad (Safari) | **Share** → **Add to Home Screen** → **Add**. Open it once from the new icon while still connected and wait for “Ready to use…” again: Apple gives the icon its own storage |
| Android (Chrome) | **⋮** → **Add to Home screen** or **Install app**; or **Settings → Install** inside the campus |
| Windows, Mac, Linux (Chrome, Edge) | the install symbol in the address bar, or **Settings → Install** inside the campus |
| Mac (Safari) | **File** → **Add to Dock** |
| Firefox | cannot install web apps on every system. The page itself still opens without a connection once saved |

**Updates.** When the page is opened with a connection it looks for a new version, fetches only the files that changed, checks them, and uses them from the next start. The version is at the bottom of *Screen and device*.

**“Not enough room”.** About 5 MB are needed, and for an update a little more. Free some space and press **Save** again. Until then the page works with a connection.

**Removing it.** Delete the icon. To delete the saved files too, clear the data of alexphilip01.github.io in the browser.

iPhones and iPads may delete saved files of a page that has not been opened for some weeks. Open it once before a journey.

## 3. Desktop application

Download from the release page: <https://github.com/AlexPhilip01/AlexPhilip01.github.io/releases/tag/rhul-v6.3.0>

| System | File |
|---|---|
| Mac with Apple chip (M1 or later), macOS 12 or later | `RHUL_Digital_Campus_Offline_Desktop-6.3.0-mac-arm64.dmg` |
| Mac with Intel chip | `…-mac-x64.dmg` |
| Windows 10 and 11, 64 bit | `…-win-x64.exe` |
| Ubuntu, Debian | `…-linux-amd64.deb` |
| Other Linux | `…-linux-x86_64.AppImage` |

**The application is not signed by Apple or Microsoft.** Signing needs paid developer accounts. The systems therefore warn before the first start. Only go on if the file came from the page above; `SHA256SUMS.txt` there lets you check it.

- **Mac:** open the .dmg and drag the application to *Applications*. At the first start macOS says it cannot check it. Press **Done**, open **System Settings → Privacy & Security**, scroll down and press **Open Anyway**.
- **Windows:** start the .exe. If “Windows protected your PC” appears: **More info → Run anyway**. It installs for the current user, without administrator rights, and can be removed in *Settings → Apps*.
- **Ubuntu, Debian:** `sudo apt install ./RHUL_Digital_Campus_Offline_Desktop-6.3.0-linux-amd64.deb`
- **AppImage:** `chmod +x` the file, then start it. On Ubuntu 24.04 and later it may be refused because of the system's rules for sandboxes; use the .deb there.

It opens in full screen. To leave full screen press **F11** (on a Mac **Ctrl + ⌘ + F**) or use **Settings → Screen and device**. To close it use **Close the application** there or in the pause menu, or **Alt + F4** / **⌘ + Q**.

It makes no connection at all: no account, no login, no updates by itself. For a new version download it again. Settings stay on the computer.

## 4. Controls

Keyboard and mouse: W A S D or arrows, X to get in and out, M for the map, H for all keys. On a touch screen: steering and pedals, or a stick for walking, at the bottom; one finger looks round, two fingers zoom.

## 5. If the picture is slow

**Settings → Effects → Off**, and close other programs. The campus chooses a starting quality from the device; a choice made by hand is kept.
