/* ==========================================================================
   User-Uploaded Video (PSL) & Audio Explanation Renderers
   Supports uploaded media files + built-in Read-Aloud speech playback
   for English & Urdu transcripts with clear error/voice diagnostics.
   ========================================================================== */

window.IDC_PLAYERS = (function () {
  const objectUrls = [];
  let speechQueueCancelled = false;

  function cleanup() {
    speechQueueCancelled = true;
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    while (objectUrls.length) {
      URL.revokeObjectURL(objectUrls.pop());
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toVttUrl(captionText) {
    if (!captionText || !captionText.trim()) return null;
    const trimmed = captionText.trim();
    const content = trimmed.startsWith("WEBVTT")
      ? trimmed
      : `WEBVTT\n\n00:00:00.000 --> 00:10:00.000\n${trimmed}`;
    const blob = new Blob([content], { type: "text/vtt" });
    const url = URL.createObjectURL(blob);
    objectUrls.push(url);
    return url;
  }

  function getAvailableVoices() {
    if (!window.speechSynthesis) return Promise.resolve([]);
    const existing = window.speechSynthesis.getVoices();
    if (existing && existing.length > 0) return Promise.resolve(existing);
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(window.speechSynthesis.getVoices() || []);
      };
      window.speechSynthesis.onvoiceschanged = done;
      window.setTimeout(done, 450);
    });
  }

  async function speakText(text, langCode, onStatus) {
    if (!window.speechSynthesis) {
      onStatus("Your browser does not support text-to-speech playback. Please use an uploaded audio file or read the transcript.", true);
      return;
    }
    const cleanText = String(text || "").trim();
    if (!cleanText) {
      onStatus("No transcript text is available to read aloud.", true);
      return;
    }

    speechQueueCancelled = false;
    window.speechSynthesis.cancel();

    const voices = await getAvailableVoices();
    const langPrefix = langCode.split("-")[0].toLowerCase();
    const matchedVoice = voices.find((v) => v.lang && v.lang.toLowerCase() === langCode.toLowerCase())
      || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(langPrefix));

    if (langPrefix === "ur" && !matchedVoice) {
      onStatus("No Urdu text-to-speech voice is installed on this browser/device. Upload an Urdu MP3/WAV recording in the Owner Portal, or read the Urdu transcript below.", true);
      return;
    }

    // Split into smaller chunks so Chrome does not cut off speech after ~15 seconds
    const chunks = cleanText.match(/[^.!?\n۔؟]+[.!?\n۔؟]*/g) || [cleanText];
    const cleanChunks = chunks.map((c) => c.trim()).filter(Boolean);

    let idx = 0;
    function nextChunk() {
      if (speechQueueCancelled || idx >= cleanChunks.length) {
        if (!speechQueueCancelled) {
          onStatus("Playback finished.", false);
        }
        return;
      }
      const utter = new SpeechSynthesisUtterance(cleanChunks[idx]);
      utter.lang = matchedVoice ? matchedVoice.lang : langCode;
      if (matchedVoice) utter.voice = matchedVoice;
      utter.rate = 0.94;
      utter.onstart = () => {
        onStatus(`Reading segment ${idx + 1} of ${cleanChunks.length} (${langPrefix === "ur" ? "Urdu" : "English"})...`, false);
      };
      utter.onend = () => {
        idx++;
        nextChunk();
      };
      utter.onerror = (ev) => {
        if (!speechQueueCancelled) {
          onStatus(`Audio speech error (${ev.error || "unavailable"}). Use uploaded audio or read the transcript.`, true);
        }
      };
      window.speechSynthesis.speak(utter);
    }

    nextChunk();
  }

  function getYouTubeEmbedUrl(url) {
    if (!url) return "";
    const str = String(url).trim();
    const m = str.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?cc_load_policy=1` : "";
  }

  async function renderUploadedPSLPlayer(container, pslData, topicId) {
    if (!container) return;
    const isOwner = window.IDC_STORE.isOwnerUnlocked();
    const hasVideoFile = pslData && pslData.mediaId;
    const hasVideoUrl = pslData && pslData.mediaUrl && pslData.mediaUrl.trim();
    const hasCaptions = pslData && pslData.captionsText && pslData.captionsText.trim();
    const hasNote = pslData && pslData.interpreterNote && pslData.interpreterNote.trim();

    if (!hasVideoFile && !hasVideoUrl && !hasCaptions && !hasNote) {
      container.innerHTML = `
        <div class="empty-state-card" style="padding:24px;">
          <p style="margin:0 0 6px; font-weight:700;">No PSL video or captions added to this lesson yet.</p>
          ${window.IDC_I18N.biBlock("اس سبق کے لیے اشاروں کی زبان (PSL) کی ویڈیو یا کیپشن ابھی شامل نہیں کیے گئے۔")}
          ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(topicId)}" class="btn btn-sm btn-secondary no-print" style="margin-top:10px;">Upload PSL Video &amp; Captions</a>` : ""}
        </div>
      `;
      return;
    }

    let videoUrl = "";
    let videoType = "";
    if (hasVideoFile) {
      try {
        const rec = await window.IDC_STORE.getMediaRecord(pslData.mediaId);
        if (rec && rec.blob) {
          videoUrl = URL.createObjectURL(rec.blob);
          videoType = rec.type || "";
          objectUrls.push(videoUrl);
        }
      } catch (_) {
        videoUrl = "";
      }
    } else if (hasVideoUrl) {
      videoUrl = pslData.mediaUrl.trim();
    }

    const ytEmbed = getYouTubeEmbedUrl(videoUrl);
    const vttUrl = toVttUrl(pslData ? pslData.captionsText : "");

    let playerMarkup = `
      <div class="media-preview-box">
        <p style="margin:0; font-weight:700;">No video file attached yet.</p>
        <p style="margin:4px 0 0; font-size:0.9rem; color:var(--ink-secondary);">Captions or interpreter notes for this lesson are shown alongside.</p>
      </div>
    `;

    if (ytEmbed) {
      playerMarkup = `
        <div style="position:relative; padding-bottom:56.25%; height:0; overflow:hidden; border-radius:8px; background:#0d1621;">
          <iframe src="${ytEmbed}" title="PSL Interpreter Video" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
        </div>
      `;
    } else if (videoUrl) {
      playerMarkup = `
        <video class="lesson-video-el" controls preload="metadata" playsinline>
          <source src="${escapeHtml(videoUrl)}" ${videoType ? `type="${escapeHtml(videoType)}"` : ""}>
          ${vttUrl ? `<track kind="captions" src="${vttUrl}" srclang="en" label="Captions" default>` : ""}
          Your browser does not support embedded video playback.
        </video>
      `;
    }

    container.innerHTML = `
      <div class="media-split">
        <div>${playerMarkup}</div>

        <div class="transcript-panel">
          <h4 style="margin:0 0 8px; font-size:0.98rem;">${window.IDC_I18N.bi("Video Captions & PSL Interpreter Notes", "ویڈیو کیپشن اور PSL مترجم کے نوٹس")}</h4>
          ${hasCaptions ? `
            <div style="white-space:pre-wrap; font-size:0.92rem; background:var(--bg-surface); padding:12px; border-radius:8px; border:1px solid var(--border-subtle);">${escapeHtml(pslData.captionsText)}</div>
          ` : `<p style="font-size:0.9rem; color:var(--ink-muted);">No written captions added yet.</p>`}
          ${hasNote ? `
            <div style="margin-top:12px; font-size:0.9rem;">
              <strong>Interpreter Note:</strong> ${escapeHtml(pslData.interpreterNote)}
            </div>
          ` : ""}
        </div>
      </div>
    `;
  }

  async function renderUploadedAudioPlayer(container, audioData, topicId) {
    if (!container) return;
    const isOwner = window.IDC_STORE.isOwnerUnlocked();
    const hasEn = (audioData && audioData.enMediaId) || (audioData && audioData.enMediaUrl && audioData.enMediaUrl.trim());
    const hasUr = (audioData && audioData.urMediaId) || (audioData && audioData.urMediaUrl && audioData.urMediaUrl.trim());
    const hasTrEn = audioData && audioData.transcriptEn && audioData.transcriptEn.trim();
    const hasTrUr = audioData && audioData.transcriptUr && audioData.transcriptUr.trim();

    if (!hasEn && !hasUr && !hasTrEn && !hasTrUr) {
      container.innerHTML = `
        <div class="empty-state-card" style="padding:24px;">
          <p style="margin:0 0 6px; font-weight:700;">No audio explanations or transcripts added to this lesson yet.</p>
          ${window.IDC_I18N.biBlock("اس سبق کے لیے آڈیو وضاحت یا تحریری متن ابھی شامل نہیں کیا گیا۔")}
          ${isOwner ? `<a href="#/owner?tab=lesson&topic=${encodeURIComponent(topicId)}" class="btn btn-sm btn-secondary no-print" style="margin-top:10px;">Upload Audio &amp; Transcripts</a>` : ""}
        </div>
      `;
      return;
    }

    let enUrl = "";
    let enName = "";
    let urUrl = "";
    let urName = "";

    if (audioData && audioData.enMediaId) {
      try {
        const r = await window.IDC_STORE.getMediaRecord(audioData.enMediaId);
        if (r && r.blob) {
          enUrl = URL.createObjectURL(r.blob);
          enName = r.name || "English Audio";
          objectUrls.push(enUrl);
        }
      } catch (_) {}
    } else if (audioData && audioData.enMediaUrl) {
      enUrl = audioData.enMediaUrl.trim();
      enName = enUrl;
    }

    if (audioData && audioData.urMediaId) {
      try {
        const r = await window.IDC_STORE.getMediaRecord(audioData.urMediaId);
        if (r && r.blob) {
          urUrl = URL.createObjectURL(r.blob);
          urName = r.name || "Urdu Audio";
          objectUrls.push(urUrl);
        }
      } catch (_) {}
    } else if (audioData && audioData.urMediaUrl) {
      urUrl = audioData.urMediaUrl.trim();
      urName = urUrl;
    }

    const showUrduByDefault = window.IDC_I18N.isUrdu() || Boolean(hasUr) || Boolean(hasTrUr && !hasTrEn);

    container.innerHTML = `
      <div class="grid-2">
        <div class="audio-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h4 style="margin:0;">${window.IDC_I18N.bi("English Audio & Transcript", "انگریزی آڈیو اور تحریر")}</h4>
            ${hasTrEn ? `
              <div style="display:flex; gap:6px;" class="no-print">
                <button type="button" class="btn btn-sm btn-primary" id="tts-play-en">Read Aloud (EN)</button>
                <button type="button" class="btn btn-sm btn-ghost" id="tts-stop-en">Stop</button>
              </div>
            ` : ""}
          </div>

          ${enUrl ? `
            <div style="margin-bottom:10px;">
              <audio id="audio-el-en" controls preload="metadata" src="${enUrl}" style="width:100%;"></audio>
              <div style="font-size:0.8rem; color:var(--ink-muted); margin-top:4px;">Uploaded file: ${escapeHtml(enName)}</div>
            </div>
          ` : `<p style="font-size:0.86rem; color:var(--ink-muted); margin:0 0 8px;">No uploaded English audio file${hasTrEn ? " — use Read Aloud (EN) or read the transcript below." : "."}</p>`}

          <div id="tts-status-en" style="font-size:0.84rem; margin-bottom:8px; min-height:1.1em;"></div>

          ${hasTrEn ? `
            <div style="white-space:pre-wrap; font-size:0.92rem; background:var(--bg-surface); padding:12px; border-radius:8px; border:1px solid var(--border-subtle);">${escapeHtml(audioData.transcriptEn)}</div>
          ` : ""}
        </div>

        <div class="audio-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <h4 style="margin:0;">${window.IDC_I18N.bi("Urdu Audio & Transcript", "اردو آڈیو اور تحریر")}</h4>
            ${hasTrUr ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap;" class="no-print">
                <button type="button" class="btn btn-sm btn-primary" id="tts-play-ur">Read Aloud (UR)</button>
                <button type="button" class="btn btn-sm btn-ghost" id="tts-stop-ur">Stop</button>
              </div>
            ` : ""}
          </div>

          ${urUrl ? `
            <div style="margin-bottom:10px;">
              <audio id="audio-el-ur" controls preload="metadata" src="${urUrl}" style="width:100%;"></audio>
              <div style="font-size:0.8rem; color:var(--ink-muted); margin-top:4px;">Uploaded file: ${escapeHtml(urName)}</div>
            </div>
          ` : `<p style="font-size:0.86rem; color:var(--ink-muted); margin:0 0 8px;">No uploaded Urdu audio file${hasTrUr ? " — use Read Aloud (UR) or read the Urdu transcript below." : "."}</p>`}

          <div id="tts-status-ur" style="font-size:0.84rem; margin-bottom:8px; min-height:1.1em;"></div>

          ${hasTrUr ? `
            <div class="urdu-block" id="audio-ur-transcript" style="display:${showUrduByDefault ? "block" : "none"}; white-space:pre-wrap;">${escapeHtml(audioData.transcriptUr)}</div>
            ${!showUrduByDefault ? `<button type="button" class="btn btn-sm btn-secondary no-print" id="toggle-ur-tr-btn">Show Urdu Transcript</button>` : ""}
          ` : ""}
        </div>
      </div>
    `;

    const enAudioEl = container.querySelector("#audio-el-en");
    if (enAudioEl) {
      enAudioEl.addEventListener("error", () => {
        const st = container.querySelector("#tts-status-en");
        if (st) st.innerHTML = `<span style="color:var(--status-error);">Unable to play this audio format in your browser. Try MP3, WAV, or OGG.</span>`;
      });
    }

    const urAudioEl = container.querySelector("#audio-el-ur");
    if (urAudioEl) {
      urAudioEl.addEventListener("error", () => {
        const st = container.querySelector("#tts-status-ur");
        if (st) st.innerHTML = `<span style="color:var(--status-error);">Unable to play this audio format in your browser. Try MP3, WAV, or OGG.</span>`;
      });
    }

    const playEnBtn = container.querySelector("#tts-play-en");
    const stopEnBtn = container.querySelector("#tts-stop-en");
    const statusEnEl = container.querySelector("#tts-status-en");
    if (playEnBtn && statusEnEl) {
      playEnBtn.addEventListener("click", () => {
        speakText(audioData.transcriptEn, "en-GB", (msg, isErr) => {
          statusEnEl.style.color = isErr ? "var(--status-error)" : "var(--brand-primary-ink)";
          statusEnEl.textContent = msg;
        });
      });
    }
    if (stopEnBtn && statusEnEl) {
      stopEnBtn.addEventListener("click", () => {
        speechQueueCancelled = true;
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        statusEnEl.style.color = "var(--ink-muted)";
        statusEnEl.textContent = "Stopped.";
      });
    }

    const playUrBtn = container.querySelector("#tts-play-ur");
    const stopUrBtn = container.querySelector("#tts-stop-ur");
    const statusUrEl = container.querySelector("#tts-status-ur");
    if (playUrBtn && statusUrEl) {
      playUrBtn.addEventListener("click", () => {
        speakText(audioData.transcriptUr, "ur-PK", (msg, isErr) => {
          statusUrEl.style.color = isErr ? "var(--status-error)" : "var(--brand-primary-ink)";
          statusUrEl.textContent = msg;
        });
      });
    }
    if (stopUrBtn && statusUrEl) {
      stopUrBtn.addEventListener("click", () => {
        speechQueueCancelled = true;
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        statusUrEl.style.color = "var(--ink-muted)";
        statusUrEl.textContent = "Stopped.";
      });
    }

    const toggleUrBtn = container.querySelector("#toggle-ur-tr-btn");
    const urTranscriptEl = container.querySelector("#audio-ur-transcript");
    if (toggleUrBtn && urTranscriptEl) {
      toggleUrBtn.addEventListener("click", () => {
        const hidden = urTranscriptEl.style.display === "none";
        urTranscriptEl.style.display = hidden ? "block" : "none";
        toggleUrBtn.textContent = hidden ? "Hide Urdu Transcript" : "Show Urdu Transcript";
      });
    }
  }

  return {
    cleanup,
    renderUploadedPSLPlayer,
    renderUploadedAudioPlayer
  };
})();
