#!/usr/bin/env node
/* Keep bootstrap syntax compatible with old Node so setup failures are readable. */
var fs = require("fs");
var path = require("path");
var cp = require("child_process");
var os = require("os");
var crypto = require("crypto");
var root = path.resolve(__dirname, "..");
function supportedVersion(version) {
  var parts = version.replace(/^v/, "").split(".").map(Number);
  return parts[0] > 22 || (parts[0] === 22 && parts[1] >= 16);
}
function phoneAddresses(interfaces) {
  var addresses = [];
  Object.keys(interfaces).forEach(function (name) {
    if (/^(docker|veth|br-|virbr)/i.test(name)) return;
    (interfaces[name] || []).forEach(function (item) {
      var ip = item.address;
      if (
        !item.internal &&
        (item.family === "IPv4" || item.family === 4) &&
        (/^10\./.test(ip) ||
          /^192\.168\./.test(ip) ||
          /^172\.(1[6-9]|2\d|3[01])\./.test(ip))
      )
        addresses.push(ip);
    });
  });
  return addresses
    .filter(function (ip, index) {
      return addresses.indexOf(ip) === index;
    })
    .sort(function (a, b) {
      var score = function (ip) {
        return /^192\.168\./.test(ip) ? 0 : /^10\./.test(ip) ? 1 : 2;
      };
      return score(a) - score(b);
    });
}
function run() {
  process.chdir(root);
  if (!supportedVersion(process.version)) {
    var home = os.homedir();
    var candidates = [path.join(home, ".local/node22/bin/node")];
    var nvm = path.join(home, ".nvm/versions/node");
    if (fs.existsSync(nvm))
      fs.readdirSync(nvm)
        .filter(supportedVersion)
        .sort()
        .reverse()
        .forEach(function (version) {
          candidates.push(path.join(nvm, version, "bin/node"));
        });
    for (var i = 0; i < candidates.length; i++) {
      if (!fs.existsSync(candidates[i])) continue;
      var check = cp.spawnSync(candidates[i], ["--version"], {
        encoding: "utf8",
      });
      if (check.status === 0 && supportedVersion(check.stdout.trim())) {
        var env = Object.assign({}, process.env, {
          PATH: path.dirname(candidates[i]) + path.delimiter + process.env.PATH,
        });
        var result = cp.spawnSync(
          candidates[i],
          [__filename].concat(process.argv.slice(2)),
          { stdio: "inherit", env: env },
        );
        process.exit(result.status || 0);
      }
    }
    console.error(
      "\nYour Grind Mode needs Node.js 22.16 or newer. You have " +
        process.version +
        ".\nInstall an LTS version from https://nodejs.org/en/download, then reopen this launcher.",
    );
    process.exit(1);
  }
  process.env.PATH =
    path.dirname(process.execPath) + path.delimiter + process.env.PATH;
  var mode = process.argv[2] || "start";
  if (mode === "--check") {
    console.log("Your Grind Mode: Node " + process.version + " is ready.");
    return;
  }
  if (["start", "phone", "dev", "build"].indexOf(mode) < 0) {
    console.error("Use start, phone, dev, or build.");
    process.exit(1);
  }
  function execute(command, args) {
    var result = cp.spawnSync(command, args, {
      cwd: root,
      stdio: "inherit",
      env: process.env,
    });
    if (result.error || result.status !== 0) {
      console.error(
        "\nSetup stopped. Check the message above. Your imported data is still in .data.",
      );
      process.exit(result.status || 1);
    }
  }
  var stamp = path.join(root, "node_modules/.grind-install");
  var signature = crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(root, "package-lock.json")))
    .update(process.versions.modules)
    .digest("hex");
  if (!fs.existsSync(stamp) || fs.readFileSync(stamp, "utf8") !== signature) {
    console.log(
      "\nPreparing Your Grind Mode. First-time setup needs internet and may take a few minutes.",
    );
    var npmCli = path.resolve(
      path.dirname(process.execPath),
      "../lib/node_modules/npm/bin/npm-cli.js",
    );
    if (process.platform === "win32")
      npmCli = path.join(
        path.dirname(process.execPath),
        "node_modules/npm/bin/npm-cli.js",
      );
    if (fs.existsSync(npmCli)) execute(process.execPath, [npmCli, "ci"]);
    else if (process.platform === "win32")
      execute(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", "npm ci"]);
    else execute("npm", ["ci"]);
    fs.writeFileSync(stamp, signature);
  }
  var next = path.join(root, "node_modules/next/dist/bin/next");
  if (mode !== "dev" && process.env.GRIND_SKIP_BUILD !== "1") {
    console.log("\nPreparing the app…");
    execute(process.execPath, [next, "build"]);
  }
  if (mode === "build") return;
  var extras = process.argv.slice(3);
  var portIndex = extras.indexOf("--port");
  var port =
    portIndex >= 0 ? extras[portIndex + 1] : process.env.PORT || "3000";
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    console.error("Choose a port from 1 to 65535.");
    process.exit(1);
  }
  var lan = mode === "phone";
  var addresses = lan ? phoneAddresses(os.networkInterfaces()) : [];
  if (lan && !addresses.length) {
    console.error(
      "No home-network address found. Connect the computer to your home Wi-Fi and try again.",
    );
    process.exit(1);
  }
  // A fresh token is issued on each Phone mode launch. It is never stored in source or build output.
  process.env.GRIND_LAN_TOKEN = lan
    ? crypto.randomBytes(24).toString("hex")
    : "";
  process.env.GRIND_ALLOWED_HOSTS = ["localhost", "127.0.0.1"]
    .concat(addresses)
    .join(",");
  process.env.GRIND_PHONE_ADDRESSES = addresses.join(",");
  var url =
    "http://localhost:" +
    port +
    (lan ? "/pair#" + process.env.GRIND_LAN_TOKEN : "");
  console.log("\nYour Grind Mode is starting. Keep this window open.");
  if (process.env.GRIND_QUIET !== "1") {
    console.log("Open on this computer: " + url);
    if (lan)
      console.log(
        "On the computer, open Help & phone and scan the pairing QR code with your phone. Both devices must use the same trusted Wi-Fi.",
      );
  }
  var child = cp.spawn(
    process.execPath,
    [
      next,
      mode === "dev" ? "dev" : "start",
      "--hostname",
      lan ? "0.0.0.0" : "127.0.0.1",
      "--port",
      port,
    ],
    { cwd: root, stdio: "inherit", env: process.env },
  );
  process.on("SIGINT", function () {
    child.kill("SIGINT");
  });
  process.on("SIGTERM", function () {
    child.kill("SIGTERM");
  });
  child.on("exit", function (code) {
    process.exit(code || 0);
  });
  if (process.env.GRIND_NO_OPEN !== "1") {
    var http = require("http");
    var attempts = 0;
    var opened = false;
    var timer = setInterval(function () {
      attempts++;
      if (attempts > 60) {
        clearInterval(timer);
        return;
      }
      var request = http.get(
        "http://127.0.0.1:" + port + "/pair",
        function (response) {
          response.resume();
          if (opened || response.statusCode >= 400) return;
          opened = true;
          clearInterval(timer);
          var command =
            process.platform === "darwin"
              ? "open"
              : process.platform === "win32"
                ? "cmd"
                : "xdg-open";
          var args =
            process.platform === "win32" ? ["/c", "start", "", url] : [url];
          var opener = cp.spawn(command, args, {
            stdio: "ignore",
            detached: true,
          });
          opener.on("error", function () {});
          opener.unref();
        },
      );
      request.on("error", function () {});
      request.setTimeout(1000, function () {
        request.destroy();
      });
    }, 500);
    child.on("exit", function () {
      clearInterval(timer);
    });
  }
}
module.exports = {
  supportedVersion: supportedVersion,
  phoneAddresses: phoneAddresses,
};
if (require.main === module) run();
