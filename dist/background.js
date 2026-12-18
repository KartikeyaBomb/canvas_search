(() => {
  // src/background.js
  var getOrigin = async () => (await chrome.storage.local.get("origin")).origin;
  var starting;
  async function engine(m) {
    if (!await chrome.offscreen.hasDocument()) {
      starting ??= chrome.offscreen.createDocument({ url: "offscreen.html", reasons: ["DOM_PARSER", "WORKERS"], justification: "Read Canvas HTML and extract selected documents locally." }).finally(() => {
        starting = null;
      });
      await starting;
    }
    const result = await chrome.runtime.sendMessage({ ...m, to: "engine" });
    if (result?.error) throw Error(result.error);
    return result?.value;
  }
  async function applyToolbarLogo(logo) {
    if (!logo) return chrome.action.setIcon({ path: chrome.runtime.getManifest().icons });
    const image = await createImageBitmap(await (await fetch(logo)).blob());
    try {
      const imageData = {};
      for (const size of [16, 24, 32, 48, 64]) {
        const context = new OffscreenCanvas(size, size).getContext("2d");
        context.drawImage(image, 0, 0, size, size);
        imageData[size] = context.getImageData(0, 0, size, size);
      }
      await chrome.action.setIcon({ imageData });
    } finally {
      image.close();
    }
  }
  async function restoreLogo() {
    const { logo } = await chrome.storage.local.get("logo");
    if (logo) await applyToolbarLogo(logo);
  }
  chrome.runtime.onStartup.addListener(restoreLogo);
  async function setLogo(logo) {
    await applyToolbarLogo(logo);
    if (logo) await chrome.storage.local.set({ logo });
    else await chrome.storage.local.remove("logo");
    const origin = await getOrigin();
    if (origin) {
      const tabs = await chrome.tabs.query({ url: origin + "/*" });
      await Promise.allSettled(tabs.map((tab) => chrome.tabs.sendMessage(tab.id, { op: "logoChanged", logo })));
    }
  }
  async function configure(origin) {
    if (new URL(origin).origin !== origin || !origin.startsWith("https://") || !await chrome.permissions.contains({ origins: [origin + "/*"] })) throw Error("Grant school access first.");
    const old = await getOrigin();
    const config = { id: "canvas", matches: [origin + "/*"], js: ["panel.js"], runAt: "document_start" };
    if ((await chrome.scripting.getRegisteredContentScripts({ ids: ["canvas"] })).length) await chrome.scripting.updateContentScripts([config]);
    else await chrome.scripting.registerContentScripts([config]);
    await chrome.storage.local.set({ origin });
    if (old && old !== origin) await chrome.permissions.remove({ origins: [old + "/*"] });
    for (const tab of await chrome.tabs.query({ url: origin + "/*" })) await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["panel.js"] }).catch(() => {
    });
  }
  async function open(tab, toolbar) {
    const origin = await getOrigin();
    if (!origin || !tab?.url?.startsWith(origin + "/")) {
      if (toolbar) await chrome.runtime.openOptionsPage();
      return;
    }
    await chrome.tabs.sendMessage(tab.id, { op: "open" }).catch(async () => {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["panel.js"] });
      await chrome.tabs.sendMessage(tab.id, { op: "open" });
    });
  }
  chrome.action.onClicked.addListener((t) => open(t, true));
  chrome.commands.onCommand.addListener(async (_, tab) => open(tab || (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0], false));
  chrome.runtime.onInstalled.addListener(async ({ reason }) => {
    await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    await restoreLogo();
    if (reason === "install") await chrome.runtime.openOptionsPage();
  });
  async function tick() {
    const origin = await getOrigin();
    if (origin && (await chrome.tabs.query({ url: origin + "/*" })).length) await engine({ op: "tick", origin });
  }
  chrome.alarms.create("index", { periodInMinutes: 1 });
  chrome.alarms.onAlarm.addListener(() => tick().catch(() => {
  }));
  chrome.runtime.onMessage.addListener((m, s, reply) => {
    if (m.to === "engine" || s.id !== chrome.runtime.id) return;
    (async () => {
      if (s.url === chrome.runtime.getURL("settings.html") && m.op === "configure") return configure(m.origin);
      if (s.url === chrome.runtime.getURL("settings.html") && m.op === "setLogo") return setLogo(m.logo);
      const origin = await getOrigin();
      if (!origin || s.frameId !== 0 || s.origin !== origin) throw Error("Open your configured Canvas school.");
      if (m.op === "logo") return (await chrome.storage.local.get("logo")).logo || null;
      if (m.op === "settings") return chrome.runtime.openOptionsPage();
      if (!["view", "courses", "refreshCatalog", "clear", "save"].includes(m.op)) throw Error("Unknown action");
      const value = await engine({ ...m, origin });
      if (m.op === "save") tick().catch(() => {
      });
      return value;
    })().then((value) => reply({ value })).catch((e) => reply({ error: e.message }));
    return true;
  });
})();
