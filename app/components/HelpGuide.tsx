"use client";
import { useEffect, useState } from "react";
import { X, Monitor, Smartphone, Download, ShieldCheck } from "lucide-react";
export default function HelpGuide({ onClose }: { onClose: () => void }) {
  const [access, setAccess] = useState<{
    phoneMode: boolean;
    links?: { url: string; qr: string }[];
  } | null>(null);
  useEffect(() => {
    fetch("/api/device-access")
      .then((r) => (r.ok ? r.json() : null))
      .then(setAccess)
      .catch(() => {});
  }, []);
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
              Choose <b>1</b> for this computer, or <b>2</b> to also use a
              phone. The launcher prepares the app and opens your browser. Keep
              its terminal window open.
            </li>
          </ol>
          <p className="help-tip">
            Already running? Just reopen the browser address. Closing the
            terminal or putting the computer to sleep stops access.
          </p>
        </details>
        <details open>
          <summary>
            <Smartphone size={18} />
            Use on a phone
          </summary>
          {access?.phoneMode && access.links?.length ? (
            <div className="phone-pairing">
              <p>
                Connect your phone to the same trusted Wi-Fi as this computer.
                Scan this QR code with the phone camera and open the link.
              </p>
              <img
                src={access.links[0].qr}
                alt="Scan to pair your phone with Your Grind Mode"
                width={260}
                height={260}
              />
              <label>
                Or send this private pairing link to your own phone:
                <input
                  aria-label="Phone pairing link"
                  readOnly
                  value={access.links[0].url}
                  onFocus={(event) => event.currentTarget.select()}
                />
              </label>
              {access.links.length > 1 && (
                <details>
                  <summary>Other network addresses</summary>
                  {access.links.slice(1).map((link) => (
                    <a key={link.url} href={link.url}>
                      {link.url.split("/pair")[0]}
                    </a>
                  ))}
                </details>
              )}
              <p className="help-tip">
                <ShieldCheck size={14} />
                Only pair your own devices. They share this computer’s imported
                library. Restart Phone mode to invalidate old pairing links.
              </p>
            </div>
          ) : (
            <ol>
              <li>
                Stop the running app with <b>Ctrl+C</b> in its terminal.
              </li>
              <li>
                Reopen the Start Grind Mode launcher and choose <b>2</b>. Or run{" "}
                <code>npm run phone</code> from the project folder.
              </li>
              <li>
                The computer’s browser opens. Open <b>Help & phone</b> here and
                scan the QR code with your phone.
              </li>
              <li>
                Keep both devices on the same home Wi-Fi. The computer must stay
                on. Do not use <b>localhost</b> on the phone; it refers to the
                phone itself.
              </li>
            </ol>
          )}
          <p className="help-tip">
            Phone mode is for trusted home Wi-Fi and uses HTTP, without
            transport encryption. It is not a public hosted service or a
            standalone phone app. A firewall or guest Wi-Fi may block the
            connection.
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
              Look in your computer’s Downloads folder, or the Files/Downloads
              app on your phone. <b>Leave this Strava ZIP zipped.</b> Unlike the
              app ZIP, this file should not be extracted.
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
              saves a ZIP containing your selected PNGs. On a phone, start with
              individual cards; find them in Downloads/Files and save to Photos
              or Gallery before choosing them in Instagram Stories.
            </li>
          </ol>
          <p className="help-tip">
            Archives stay on the computer running the app. Cards and preferences
            belong to each browser, so your phone and PC can have different
            drafts. A new archive replaces the shared activity library.
          </p>
        </details>
      </section>
    </div>
  );
}
