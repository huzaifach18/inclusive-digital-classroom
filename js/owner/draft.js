/* The owner's working copy.
   Everything the owner changes is kept here, inside the owner's own browser (IndexedDB).
   Visitors do not see any of it until the owner publishes. */
window.IDC = window.IDC || {};

IDC.draft = (function () {
  "use strict";

  const DATABASE = "idc-studio";
  const VERSION = 1;
  const addresses = new Map();

  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, VERSION);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("content");
        request.result.createObjectStore("files", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function run(store, way, action) {
    const database = await open();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(store, way);
        const request = action(transaction.objectStore(store));
        transaction.oncomplete = () => resolve(request ? request.result : undefined);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }

  const load = () => run("content", "readonly", (store) => store.get("draft"));
  const save = (data) => run("content", "readwrite", (store) => store.put(data, "draft"));

  // Remembers the published version this draft started from: { stamp, data }.
  const loadBase = () => run("content", "readonly", (store) => store.get("base"));
  const saveBase = (data) => run("content", "readwrite", (store) => store.put({ stamp: data.updated || "", data }, "base"));

  async function clear() {
    await run("content", "readwrite", (store) => store.clear());
    await run("files", "readwrite", (store) => store.clear());
    addresses.forEach((address) => URL.revokeObjectURL(address));
    addresses.clear();
  }

  // Keeps an uploaded file and returns a reference such as "draft:abc123" to put in the content.
  async function addFile(file) {
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    await run("files", "readwrite", (store) => store.put({ id, name: file.name, type: file.type, size: file.size, blob: file }));
    return `draft:${id}`;
  }

  // Accepts "draft:abc123", or the address the file was given when it was published.
  function file(reference) {
    const [, id] = String(reference).match(/(?:draft:|-)([a-z0-9]+)(?:\.[a-z0-9]+)?$/) || [];
    return id ? run("files", "readonly", (store) => store.get(id)) : Promise.resolve(undefined);
  }

  async function mediaUrl(reference) {
    if (!addresses.has(reference)) {
      const record = await file(reference);
      if (!record) return "";
      addresses.set(reference, URL.createObjectURL(record.blob));
    }
    return addresses.get(reference);
  }

  // Every uploaded file that the content uses, whether it has been published before or not.
  async function filesIn(data) {
    const text = JSON.stringify(data);
    const keys = await run("files", "readonly", (store) => store.getAllKeys());
    return Promise.all(keys.filter((key) => text.includes(key)).map((key) => run("files", "readonly", (store) => store.get(key))));
  }

  // References to files that are not in this browser, for example after a failed upload.
  async function missingFiles(data) {
    const known = new Set((await filesIn(data)).map((record) => record.id));
    return (JSON.stringify(data).match(/draft:[a-z0-9]+/g) || []).filter((reference) => !known.has(reference.replace("draft:", "")));
  }

  // Notes which GitHub repository already has a file, so that it is not sent there twice.
  async function markSent(ids, destination) {
    for (const id of ids) {
      const record = await run("files", "readonly", (store) => store.get(id));
      if (record) await run("files", "readwrite", (store) => store.put({ ...record, sentTo: destination }));
    }
  }

  async function removeUnusedFiles(data) {
    const text = JSON.stringify(data);
    const keys = await run("files", "readonly", (store) => store.getAllKeys());
    await Promise.all(keys.filter((key) => !text.includes(key)).map((key) => run("files", "readwrite", (store) => store.delete(key))));
  }

  return { load, save, loadBase, saveBase, clear, addFile, file, filesIn, missingFiles, markSent, mediaUrl, removeUnusedFiles };
})();
