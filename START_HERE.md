# Start here: Your Grind Mode

You do not need to write code, create an API key, or subscribe to Strava. There are two downloads involved, and they serve different purposes:

| Download                                  | What to do with it                             |
| ----------------------------------------- | ---------------------------------------------- |
| **The app ZIP from GitHub**               | Extract/unzip it to get the app and launchers. |
| **Your activity ZIP from Strava's email** | Keep it zipped. Choose it inside the app.      |

## 1. Get the app onto a computer

A Windows PC, Mac, or Linux computer runs Your Grind Mode. Your phone can use that computer over your home Wi-Fi; a phone by itself does not run this local version.

1. Install **Node.js LTS, version 22.16 or newer**, from [the official download page](https://nodejs.org/en/download). Node is the small runtime that runs the app. On Windows/macOS, use the installer for your system and keep its normal options. On Linux, use the Linux installation instructions on that page, or the Docker alternative in the README. If you already have a supported Node version, skip this step.
2. Open [the project on GitHub](https://github.com/Manthan-Halande/Strava-Wrapped).
3. Select the green **Code** button, then **Download ZIP**.
4. Find that download in **Downloads**. Extract it: Windows has **Extract All** in the ZIP's right-click menu; on a Mac, opening the ZIP extracts it. On Linux, use your file manager's archive extraction option.
5. Put the extracted folder somewhere you want to keep the app, such as Documents. Open the folder containing `package.json` and the files named **Start Grind Mode**. Do not run the app from inside the ZIP preview.

## 2. Start it

| Computer | Launcher                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows  | Double-click **Start Grind Mode.cmd**. If extensions are hidden, it may appear as **Start Grind Mode** with type “Windows Command Script.” |
| Mac      | Open **Start Grind Mode.command**.                                                                                                         |
| Linux    | Run **Start Grind Mode.sh** in a terminal.                                                                                                 |

If a Mac/Linux file opens as text, is not executable, or is blocked, open a terminal in the extracted project folder and run:

```sh
sh "Start Grind Mode.sh"
```

Choose **1** for just the computer, or **2** for the computer and your phone. The launcher installs the app's dependencies on the first run, prepares the production app, and opens a browser window. First-time setup needs internet and may take a few minutes. Later launches reuse the installed dependencies.

**Keep the launcher's terminal window open.** Closing it, shutting down, or putting the computer to sleep stops the app. To stop it yourself, press **Ctrl+C** in that window. Start it with the launcher again when you want to return.

If the browser does not open automatically, use the address printed in the terminal. PC-only mode normally uses **http://127.0.0.1:3000** (localhost also reaches the app). The app initially shows clearly labelled fictional demo data so you can explore before importing anything.

For people comfortable with a terminal, these commands do the same thing from the project folder:

```sh
npm start       # computer only; installs/prepares the app as needed
npm run phone   # computer plus paired phone access on home Wi-Fi
```

## 3. Use it on your phone

1. Connect your computer and phone to the **same trusted home Wi-Fi**. Using mobile data on the phone will not reach the local computer.
2. If you previously chose computer-only mode, stop it with Ctrl+C and reopen the launcher, choosing **2**. Or use `npm run phone` in the project folder.
3. The browser opens on the computer and pairs that browser automatically through its private link.
4. In the app on the computer, select **Help & phone**. Find the QR code under **Use on a phone**.
5. Scan it with your phone's camera and open the link. You can also copy the pairing link to your own phone and open it in the browser.
6. The phone pairs and opens the same activity library. You can import a ZIP from the phone's Files app, edit cards, and download them.

Keep the computer on and the launcher running. **Do not type `localhost` on the phone**: that address points to the phone, not the computer.

Pairing links change each time Phone mode starts. Anyone you pair can view, replace, or delete this shared activity library, so only pair your own trusted devices. Phone mode uses HTTP on your local network, without transport encryption; it is intended for trusted home Wi-Fi. Do not forward its port or expose this single-user app to the public internet.

PC and phone browsers each save their own custom-card definitions, headlines, selected cards, and units. Activity data is shared through the computer, while card drafts do not automatically synchronize between browsers. Do the final edits in the browser you will export from.

## 4. Ask Strava for your activities

1. Open **Strava's website in a browser** and sign in. The export is on the website, not inside the Strava mobile app.
2. Go directly to [Strava account settings](https://www.strava.com/account).
3. Find **Download your account**. Choose **Get Started**, then **Request download**.
4. Wait for Strava's email. This can take a few hours. Check that you can access the email address registered to your Strava account.
5. Follow the download link in the email and save the ZIP. This is your **Strava data archive**.

These steps follow [Strava's official export instructions](https://support.strava.com/en-us/articles/15401919-how-do-i-export-my-strava-data). Menu wording can change; the direct account-settings link avoids searching the mobile app.

## 5. Find and import the ZIP

On a computer, check **Downloads**. On a phone, check your **Files/Downloads** app or your browser's Downloads list. You need the ZIP downloaded from **Strava's email**, not the app ZIP downloaded from GitHub.

1. In Your Grind Mode, select **Import Strava archive**.
2. Enter the **name you want on your cards**. This is a display name; it does not need to match a login.
3. Check **Time zone for your year**. Your browser's zone is suggested. Use the zone you want for calendar days, streaks, and year boundaries.
4. Select **Choose or drop your Strava ZIP**. On a phone this opens the file picker; choose the ZIP from Downloads/Files. On a computer you can also drag it onto the drop area.
5. Press **Import archive**. Keep the page open while the file is copied to the local computer and read. Larger archives can take a minute or more.
6. The app opens the newest available year. Change **Your Wrapped** to any other imported year.
7. If an **Import notes** panel appears, open it. Missing GPS files do not discard the activity's distance/time summary; the note explains what was unavailable.

**Keep the Strava ZIP zipped.** It contains `activities.csv` plus activity files used to draw route maps. If you only have `activities.csv`, you can import that file for summary and strength-description cards, but route artwork requires the accompanying files in the ZIP. If your browser extracted the archive automatically, download the ZIP again, or create a ZIP containing `activities.csv` and its `activities` folder.

Supported ZIP size is up to 2 GB. If photos make the archive too large, create a ZIP containing just `activities.csv` and `activities/`, or import the CSV alone. The app ignores photos and unrelated account files.

A successful new import **replaces** the previous activity library rather than adding duplicates. An unreadable archive leaves the old library untouched. Keep your original Strava ZIP as a backup.

## 6. Make your cards

- Select a card to preview it; **View full card** opens a larger view.
- Edit the headline and choose kilometres/kilograms or miles/pounds.
- Use the selection checkbox on each card to include or leave it out of the deck export.
- Use **Card position** to reorder a card.
- Choose **Create custom card** to select an activity, a sport summary, or a top-five list and the statistic to feature. There is **no app-imposed limit** on custom cards.
- Use the sharing preferences to hide your name, activity titles, or route artwork. Route trimming hides points near the start and finish; hiding the whole route is the stronger option for location privacy.

Some achievements share the same activity. The app combines those record wins into one spotlight and labels the other records in its supporting stats. It does not rename a runner-up as a record holder.

## 7. Save and post

**Download this card** saves one PNG image at 1080 × 1920, ready for an Instagram Story. **Export story deck** downloads a ZIP of all selected PNGs. These actions save files; they do not post anything to Instagram.

On a PC, find the images in Downloads and transfer them to your phone using your usual method, or make/download the cards directly in Phone mode.

On a phone, individual PNGs are the easiest starting point. Look in Files/Downloads after downloading. Open the image and use your device's Save Image/Save to Photos/Gallery action if needed. Then open Instagram, create a Story, and select that image from your photos. If you downloaded the deck ZIP, open/extract that ZIP to get the PNGs first. Unlike the Strava import ZIP, this exported deck ZIP is meant to be extracted.

Browser download behaviour varies. If a phone does not save an image correctly or an export is blank, export it on the computer and transfer the PNG. Desktop Chromium and Firefox plus mobile-sized browser flows are tested; no physical iPhone/Android certification is implied.

## Returning, updating, and backups

Your imported library stays in the app's hidden `.data` folder. Do not delete that folder when updating if you want to keep the library. Browser drafts stay in that browser's local storage; clearing site data or changing the address/port can make them unavailable there. If you previously used a localhost bookmark, keep using that address to see its saved drafts; the launcher uses 127.0.0.1 by default.

To update from a new app ZIP, stop the app, keep a backup of `.data`, extract the new app into a normal folder, and copy `.data` into the new project folder before launching. Alternatively, reimport your saved Strava ZIP. People using Git can stop the app, run `git pull`, and launch again; the launcher refreshes dependencies when needed.

To delete the imported library, open **Import Strava archive → Delete imported library**. This does not delete your original downloaded ZIP or your Strava account.

## If something is not working

| What you see                                   | What to try                                                                                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A Node version error or `Unexpected token '?'` | Install Node 22.16+ and reopen the launcher. The new launcher checks this before starting Next.js.                                                                                               |
| The launcher opens as text                     | Use the command shown in step 2 from a terminal inside the extracted app folder.                                                                                                                 |
| “Address already in use”                       | Stop the other app terminal with Ctrl+C, then launch again. Do not run two copies on port 3000.                                                                                                  |
| The phone cannot connect                       | Check same Wi-Fi, computer awake, Phone mode chosen, current QR link, and the computer firewall's private-network permission. Guest Wi-Fi or client isolation can block device-to-device access. |
| A pairing link has expired                     | Open Help & phone on the computer and scan the current QR code. Restart Phone mode if needed; use its newly printed computer link.                                                               |
| The file picker cannot find the ZIP            | Check Downloads/Files and confirm the Strava email download finished.                                                                                                                            |
| No maps or a route fallback                    | Import the full ZIP; indoor/manual activities may have no GPS, and some routes become hidden after trimming. Check Import notes.                                                                 |
| No strength cards                              | The exported descriptions need recognizable weights and reps. The app cannot reconstruct data missing from the archive.                                                                          |
| A huge deck is slow to export on a phone       | Export individual cards or export the deck on the computer. Custom cards are unlimited by the app, but browser storage and device memory remain finite.                                          |
