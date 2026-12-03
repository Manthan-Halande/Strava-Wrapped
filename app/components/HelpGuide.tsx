"use client";
import { X, Monitor, Download, ShieldCheck } from "lucide-react";
export default function HelpGuide({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="help-modal setup-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
      >
        <button
          className="modal-close"
          aria-label="Close help"
          onClick={onClose}
        >
          <X />
        </button>
        <div className="overline">YOUR GRIND MODE · QUICK START</div>
        <h2 id="help-title">
          Your effort.
          <br />
          Ready to share.
        </h2>
        <p>
          No coding or Strava subscription is needed to use the studio. A
          computer runs the app; your browser is where you make the cards.
        </p>
        <details open>
          <summary>
            <Monitor size={18} />
            Use on a computer
          </summary>
          <ol>
            <li>
              Install Node.js 22.16 or newer once from{" "}
              <a
                href="https://nodejs.org/en/download"
                target="_blank"
                rel="noreferrer"
              >
                nodejs.org
              </a>
              . Choose an LTS installer for your computer.
            </li>
            <li>
              Download this project from{" "}
              <a
                href="https://github.com/Manthan-Halande/Strava-Wrapped"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>{" "}
              using <b>Code → Download ZIP</b>. Extract the app ZIP into a
              regular folder.
            </li>
            <li>
              Windows: open <b>Start Grind Mode.cmd</b>. Mac: open{" "}
              <b>Start Grind Mode.command</b>. Linux: run{" "}
              <b>Start Grind Mode.sh</b> in a terminal.
            </li>
            <li>
              The launcher prepares the app and opens your browser on this
              computer. Keep its terminal window open.
            </li>
          </ol>
          <p className="help-tip">
            Already running? Just reopen the browser address. Closing the
            terminal or putting the computer to sleep stops access.
          </p>
        </details>
        <details open>
          <summary>
            <Download size={18} />
            Get your Strava data
          </summary>
          <ol>
            <li>
              Open Strava in your <b>web browser</b>, not the Strava mobile app,
              and sign in.
            </li>
            <li>
              Open{" "}
              <a
                href="https://www.strava.com/account"
                target="_blank"
                rel="noreferrer"
              >
                Strava account settings
              </a>
              . Find <b>Download your account</b>, choose <b>Get Started</b>,
              then <b>Request download</b>.
            </li>
            <li>
              Wait for Strava’s email. Open its download link and save the{" "}
              <b>ZIP file</b>. It may take a few hours to arrive.
            </li>
            <li>
              Look in your computer’s Downloads folder.{" "}
              <b>Leave this Strava ZIP zipped.</b> Unlike the app ZIP, this file
              should not be extracted.
            </li>
          </ol>
        </details>
        <details open>
          <summary>
            <ShieldCheck size={18} />
            Import, create and save
          </summary>
          <ol>
            <li>
              Close this guide and choose <b>Import Strava archive</b>.
            </li>
            <li>
              Enter the name for your cards. Check your time zone; the app
              suggests your browser’s zone.
            </li>
            <li>
              Choose the <b>Strava ZIP from the email</b>, then press{" "}
              <b>Import archive</b>. Stay on the page while it reads your data.
            </li>
            <li>
              Choose a year, explore the cards, and use{" "}
              <b>Create custom card</b> as often as you like. Read any import
              notes for missing maps or data.
            </li>
            <li>
              <b>Download this card</b> saves one PNG. <b>Export story deck</b>{" "}
              saves a ZIP containing your selected PNGs. Find the downloaded
              files in your computer’s Downloads folder. Extract the exported
              deck ZIP to get its images, then transfer them to the device you
              use for Instagram Stories.
            </li>
          </ol>
          <p className="help-tip">
            Archives stay on this computer. Cards and preferences are saved in
            this browser. A new archive replaces the activity library.
          </p>
        </details>
      </section>
    </div>
  );
}
