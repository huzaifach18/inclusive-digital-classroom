/* Turns the draft into website files and puts them where visitors can see them:
     1. on GitHub, with the owner's access key, or
     2. in the website folder on the owner's computer, or
     3. in a .zip to copy by hand (for browsers that cannot write to a folder).
   Also makes and reads backups. */
window.IDC = window.IDC || {};

IDC.publish = (function () {
  "use strict";

  const API = "https://api.github.com";
  const FILE_LIMIT = 95 * 1024 * 1024; // GitHub refuses files of 100 MB and more.
  const DIRECT_LIMIT = 35 * 1024 * 1024; // Larger files are often refused when sent from a browser.
  const HEADER = "/* The website's content. This file is written by the owner studio (owner.html). */\n";

  const siteDataFile = (data) => `${HEADER}window.IDC_PUBLISHED = ${JSON.stringify(data, null, 1)};\n`;

  function safeName(name) {
    const [, base, extension] = String(name || "file").match(/^(.*?)(\.[A-Za-z0-9]{1,6})?$/);
    const slug = base.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
    return { slug: slug || "file", extension: (extension || "").toLowerCase() };
  }

  /* The files to publish: the content, the uploaded media, and the sign-in check.
     Media that this GitHub repository already has is left out. A folder or .zip always gets all of it. */
  async function buildFiles(draft, destination) {
    if ((await IDC.draft.missingFiles(draft)).length) {
      throw new Error("One uploaded file is missing from this browser. Upload it again in the lesson, then publish.");
    }
    let json = JSON.stringify({ ...draft, version: 2, updated: new Date().toISOString() });
    const media = [];
    for (const record of await IDC.draft.filesIn(draft)) {
      const { slug, extension } = safeName(record.name);
      const path = `published/media/uploads/${slug}-${record.id}${extension}`;
      json = json.split(`draft:${record.id}`).join(path);
      if (!destination || record.sentTo !== destination) media.push({ id: record.id, path, content: record.blob, size: record.size });
    }
    const data = JSON.parse(json);
    return {
      data,
      media: media.map((file) => file.id),
      files: [
        ...media,
        { path: "published/owner-lock.js", content: IDC.lock.lockFile() },
        { path: "published/site-data.js", content: siteDataFile(data) },
      ],
    };
  }

  /* --- 1. GitHub ---------------------------------------------------------- */

  function explain(status, details) {
    const reason = (details && details.message) || "";
    if (status === 401) return "GitHub did not accept the access key. It may be mistyped or expired. Make a new key and enter it again.";
    if (status === 404) return "GitHub could not find that repository with this access key. Check the user name and repository name, and that the key was made for this repository.";
    if (status === 409) return "The repository is empty. Upload the whole website folder to it once, then publish from here.";
    if (status === 422) return "GitHub received another change at the same moment. Try again.";
    if (status === 403) return `This access key is not allowed to change the repository. It needs the permission “Contents: Read and write”. (${reason})`;
    return `GitHub answered with an error (${status}). ${reason}`;
  }

  async function call(settings, path, method, body) {
    let response;
    try {
      response = await fetch(`${API}/repos/${encodeURIComponent(settings.owner)}/${encodeURIComponent(settings.repository)}${path}`, {
        method: method || "GET",
        cache: "no-store",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${settings.token}`,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      throw new Error("GitHub could not be reached. Check the internet connection and try again.");
    }
    const details = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(explain(response.status, details));
    return details;
  }

  function toBase64(content) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: "text/plain" });
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  // Checks the details before anything is changed.
  async function checkGitHub(settings) {
    const repository = await call(settings, "");
    if (repository.permissions && repository.permissions.push === false) {
      throw new Error("This GitHub account can read the repository but cannot change it. Use the account that owns it.");
    }
    return repository.default_branch;
  }

  // One commit holds every file, so visitors never see half of an update.
  async function toGitHub(settings, files, report) {
    const tooBig = files.find((file) => file.size > DIRECT_LIMIT);
    if (tooBig) {
      throw new Error(`“${tooBig.path.split("/").pop()}” is ${Math.round(tooBig.size / 1048576)} MB, which is too big to send this way. Put the video on YouTube and paste its link, or save into the website folder and upload it with GitHub Desktop.`);
    }
    const branch = settings.branch || await checkGitHub(settings);
    const reference = await call(settings, `/git/ref/heads/${encodeURIComponent(branch)}`);
    const parent = reference.object.sha;
    const commit = await call(settings, `/git/commits/${parent}`);
    const folder = String(settings.folder || "").replace(/^\/+|\/+$/g, "");

    const tree = [];
    for (const [index, file] of files.entries()) {
      report(`Uploading file ${index + 1} of ${files.length}`);
      const blob = await call(settings, "/git/blobs", "POST", { content: await toBase64(file.content), encoding: "base64" });
      tree.push({ path: folder ? `${folder}/${file.path}` : file.path, mode: "100644", type: "blob", sha: blob.sha });
    }
    report("Saving the update");
    const newTree = await call(settings, "/git/trees", "POST", { base_tree: commit.tree.sha, tree });
    const newCommit = await call(settings, "/git/commits", "POST", { message: "Update lessons from the owner studio", tree: newTree.sha, parents: [parent] });
    await call(settings, `/git/refs/heads/${encodeURIComponent(branch)}`, "PATCH", { sha: newCommit.sha });
    return { branch, commit: newCommit.sha };
  }

  /* --- 2. The website folder on this computer ------------------------------ */

  const canUseFolder = () => typeof window.showDirectoryPicker === "function";

  async function toFolder(files, report) {
    const folder = await window.showDirectoryPicker({ id: "idc-website", mode: "readwrite" });
    try {
      await folder.getFileHandle("index.html");
      await folder.getFileHandle("owner.html");
      await folder.getDirectoryHandle("published");
    } catch (error) {
      throw new Error("That is not the website folder. Choose the folder that contains index.html and owner.html.");
    }
    for (const [index, file] of files.entries()) {
      report(`Saving file ${index + 1} of ${files.length}`);
      const parts = file.path.split("/");
      let place = folder;
      for (const part of parts.slice(0, -1)) {
        place = await place.getDirectoryHandle(part, { create: true });
      }
      const handle = await place.getFileHandle(parts[parts.length - 1], { create: true });
      const writer = await handle.createWritable();
      await writer.write(file.content);
      await writer.close();
    }
    return folder.name;
  }

  /* --- 3. A .zip file ------------------------------------------------------ */

  const CRC_TABLE = Uint32Array.from({ length: 256 }, (unused, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
  });

  function crc32(bytes) {
    let value = 0xffffffff;
    for (const byte of bytes) value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
    return (value ^ 0xffffffff) >>> 0;
  }

  async function toZip(files) {
    const encoder = new TextEncoder();
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const body = [];
    const directory = [];
    let offset = 0;

    for (const file of files) {
      const name = encoder.encode(file.path);
      const bytes = new Uint8Array(file.content instanceof Blob ? await file.content.arrayBuffer() : encoder.encode(file.content));
      const shared = new DataView(new ArrayBuffer(26));
      [[0, 20, 2], [2, 0x0800, 2], [4, 0, 2], [6, time, 2], [8, date, 2], [10, crc32(bytes), 4], [14, bytes.length, 4], [18, bytes.length, 4], [22, name.length, 2], [24, 0, 2]]
        .forEach(([at, value, size]) => (size === 4 ? shared.setUint32(at, value, true) : shared.setUint16(at, value, true)));
      const start = new DataView(new ArrayBuffer(4));
      start.setUint32(0, 0x04034b50, true);
      body.push(start, shared, name, bytes);

      const entry = new DataView(new ArrayBuffer(6));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      const rest = new DataView(new ArrayBuffer(14));
      rest.setUint32(10, offset, true);
      directory.push(entry, shared, rest, name);
      offset += 30 + name.length + bytes.length;
    }
    const directorySize = directory.reduce((sum, piece) => sum + piece.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob([...body, ...directory, end], { type: "application/zip" });
  }

  function download(blob, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  /* --- Backups -------------------------------------------------------------- */

  async function backup(draft) {
    const files = {};
    for (const record of await IDC.draft.filesIn(draft)) {
      files[record.id] = { name: record.name, type: record.type, data: await toBase64(record.blob) };
    }
    return new Blob([JSON.stringify({ kind: "inclusive-digital-classroom-backup", version: 2, saved: new Date().toISOString(), data: draft, files })], { type: "application/json" });
  }

  const fromBase64 = (data, type) => new Blob([Uint8Array.from(atob(data), (char) => char.charCodeAt(0))], { type });

  // Returns the content of a backup, with its files stored again in this browser.
  async function restore(text, current) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error("This file is not a backup of this website.");
    }
    if (parsed.kind === "inclusive-digital-classroom-backup" && parsed.data && Array.isArray(parsed.data.books)) {
      // Uploaded files return to this browser under new references, wherever the content used them.
      let json = JSON.stringify(parsed.data);
      for (const [id, file] of Object.entries(parsed.files || {})) {
        const reference = await IDC.draft.addFile(new File([fromBase64(file.data, file.type)], file.name, { type: file.type }));
        json = json.replace(new RegExp(`"(?:draft:|published/media/uploads/[^"]*-)${id}(?:\\.[a-z0-9]+)?"`, "g"), `"${reference}"`);
      }
      return JSON.parse(json);
    }
    if (parsed.syllabus && parsed.lessons) return IDC.older.bringIn(parsed, current);
    throw new Error("This file is not a backup of this website.");
  }

  return { FILE_LIMIT, buildFiles, checkGitHub, toGitHub, canUseFolder, toFolder, toZip, download, backup, restore };
})();
