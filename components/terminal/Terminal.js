"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ticketImage from "@/images/ticket.png";
import anniversaryReasons from "@/data/anniversary25.json";

const USER = "guest";
const HOST = "jubilee";
const HOME_PATH = "/home/anniversary";
const MEMORY_PATH = "/home/anniversary/memories";
const MILESTONES_PATH = "/home/anniversary/milestones";
const NOTES_PATH = "/home/anniversary/notes";
const NOTE_FILE = `${NOTES_PATH}/letter.txt`;
const MEMORY_API_BASE = "/api/memories";

// Edit this structure to match your desired terminal journey.
const DIRECTORY_TREE = {
  "/": ["home"],
  "/home": ["anniversary"],
  "/home/anniversary": ["memories", "milestones", "notes", "tickets", "readme.md"],
  "/home/anniversary/memories": [],
  "/home/anniversary/milestones": [],
  "/home/anniversary/notes": ["letter.txt"],
  "/home/anniversary/tickets": ["secret.boarding-pass"],
};

// Edit these file payloads for your custom command output.
const FILE_PAYLOADS = {
  "/home/anniversary/readme.md":
    "# Silver Jubilee Terminal\nUse `help` to list commands.",
  "/home/anniversary/tickets/secret.boarding-pass":
    "Access restricted.\nRun `ticket` to unlock the visual reveal.",
  [NOTE_FILE]: "family-letter",
};

// Edit this with your real details.
const TICKET_INFO = {
  passenger: "Mummy and Papa",
  fromCode: "SFO",
  fromCity: "San Francisco",
  toCode: "OGG",
  toCity: "Maui",
  flight: "SJ-2525",
  gate: "C5",
  seat: "12A",
  boardingTime: "9:15 AM",
  departDate: "June 3",
  returnDate: "June 7",
  imagePath: ticketImage,
};

const HELP_ITEMS = [
  { command: "help", detail: "Show available commands" },
  { command: "ls [path]", detail: "List files and folders" },
  { command: "cd [path]", detail: "Change directory" },
  { command: "pwd", detail: "Print working directory" },
  {
    command: "cat [file|number]",
    detail: "Display text, open image, or a milestone number after unlock",
  },
  { command: "cd notes", detail: "Open a family letter from Varun and Kartik" },
  { command: "next / prev", detail: "In ~/milestones, move through 1 to 25" },
  { command: "progress", detail: "In ~/milestones, show viewed count" },
  { command: "whoami", detail: "Identity check" },
  { command: "date", detail: "Current local date/time" },
  { command: "echo [text]", detail: "Print text" },
  { command: "ticket", detail: "Reveal surprise boarding pass" },
  { command: "clear", detail: "Clear terminal output" },
];

const ANNIVERSARY_25 = [...anniversaryReasons]
  .filter((entry) => Number.isInteger(entry?.id))
  .sort((a, b) => a.id - b.id)
  .map((entry) => ({
    id: entry.id,
    title: typeof entry.title === "string" ? entry.title : "",
    body: typeof entry.body === "string" ? entry.body : "",
    status: entry.status === "draft" ? "draft" : "ready",
  }));

const ANNIVERSARY_25_TOTAL = ANNIVERSARY_25.length;
const ANNIVERSARY_25_MAP = new Map(
  ANNIVERSARY_25.map((entry) => [entry.id, entry])
);

export default function Terminal() {
  const outputRef = useRef(null);
  const inputRef = useRef(null);
  const idRef = useRef(0);

  const [cwd, setCwd] = useState(HOME_PATH);
  const [commandInput, setCommandInput] = useState("");
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [currentReasonIndex, setCurrentReasonIndex] = useState(null);
  const [reasonsStarted, setReasonsStarted] = useState(false);
  const [reasonsIntroShown, setReasonsIntroShown] = useState(false);
  const [viewedReasons, setViewedReasons] = useState([]);
  const [memoryFiles, setMemoryFiles] = useState([]);
  const viewedReasonsRef = useRef([]);
  const [lines, setLines] = useState(() => [
    line("system", "silver-jubilee terminal v2"),
    line("muted", "Type `help` to list commands."),
    line("muted", "Try `cd milestones`, `cd memories`, or `cd notes` to start."),
  ]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!outputRef.current) {
      return;
    }
    outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [lines, commandInput]);

  useEffect(() => {
    let canceled = false;

    async function loadMemoryFiles() {
      try {
        const response = await fetch(MEMORY_API_BASE, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`memory index request failed: ${response.status}`);
        }
        const payload = await response.json();
        const files = Array.isArray(payload.files)
          ? payload.files.filter((value) => typeof value === "string")
          : [];
        if (!canceled) {
          setMemoryFiles(files);
        }
      } catch {
        if (!canceled) {
          setMemoryFiles([]);
        }
      }
    }

    void loadMemoryFiles();
    return () => {
      canceled = true;
    };
  }, []);

  useEffect(() => {
    if (!ticketOpen) {
      return;
    }

    function onEscape(event) {
      if (event.key === "Escape") {
        closeTicketReveal();
      }
    }

    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [ticketOpen]);

  useEffect(() => {
    viewedReasonsRef.current = viewedReasons;
  }, [viewedReasons]);

  function line(tone, text) {
    idRef.current += 1;
    return { id: idRef.current, kind: "line", tone, text };
  }

  function block(type, data = {}) {
    idRef.current += 1;
    return { id: idRef.current, kind: "block", type, data };
  }

  function appendLine(tone, text) {
    setLines((prev) => [...prev, line(tone, text)]);
  }

  function appendBlock(type, data = {}) {
    setLines((prev) => [...prev, block(type, data)]);
  }

  function isMemoryImagePath(filePath) {
    if (!filePath.startsWith(`${MEMORY_PATH}/`)) {
      return false;
    }
    const filename = filePath.slice(MEMORY_PATH.length + 1);
    return memoryFiles.includes(filename);
  }

  function getDirectoryEntries(targetPath) {
    if (targetPath === MEMORY_PATH) {
      return memoryFiles;
    }
    return DIRECTORY_TREE[targetPath] ?? [];
  }

  function getSortedMemoryFiles() {
    return [...memoryFiles].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );
  }

  function stripImageExtension(filename) {
    return filename.replace(/\.(jpg|jpeg|png|webp|gif|avif)$/i, "");
  }

  function getMemoryDisplayEntries() {
    const files = getSortedMemoryFiles();
    const usage = new Map();

    return files.map((file) => {
      const base = stripImageExtension(file);
      const key = base.toLowerCase();
      const count = (usage.get(key) ?? 0) + 1;
      usage.set(key, count);

      return {
        file,
        label: count === 1 ? base : `${base} (${count})`,
      };
    });
  }

  function formatReasonListLine(reason) {
    return `${reason.id}. ${reason.title}`.trimEnd();
  }

  function areReasonsUnlocked() {
    return viewedReasonsRef.current.length >= ANNIVERSARY_25_TOTAL;
  }

  function markReasonAsViewed(reasonId) {
    const previous = viewedReasonsRef.current;
    if (previous.includes(reasonId)) {
      return false;
    }

    const next = [...previous, reasonId].sort((a, b) => a - b);
    viewedReasonsRef.current = next;
    setViewedReasons(next);
    return next.length === ANNIVERSARY_25_TOTAL;
  }

  function openReason(reasonId) {
    const reason = ANNIVERSARY_25_MAP.get(reasonId);
    if (!reason) {
      return false;
    }

    appendBlock("reason-card", { reason });
    setCurrentReasonIndex(reason.id);
    markReasonAsViewed(reason.id);

    return true;
  }

  function closeTicketReveal() {
    setTicketOpen(false);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function submitCommand() {
    const raw = commandInput.trim();
    if (!raw) {
      return;
    }

    const prompt = `${USER}@${HOST}:${displayPath(cwd)}$ ${raw}`;
    appendLine("prompt", prompt);
    setCommandInput("");
    setHistory((prev) => [...prev, raw]);
    setHistoryIndex(-1);
    void runCommand(raw);
  }

  function onInputKeyDown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      submitCommand();
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!history.length) {
        return;
      }
      setHistoryIndex((prev) => {
        const nextIndex = prev < 0 ? history.length - 1 : Math.max(0, prev - 1);
        setCommandInput(history[nextIndex] ?? "");
        return nextIndex;
      });
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!history.length) {
        return;
      }
      setHistoryIndex((prev) => {
        if (prev < 0) {
          return -1;
        }
        const nextIndex = prev + 1;
        if (nextIndex >= history.length) {
          setCommandInput("");
          return -1;
        }
        setCommandInput(history[nextIndex]);
        return nextIndex;
      });
      return;
    }

    if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault();
      setLines([]);
    }
  }

  async function runCommand(raw) {
    const tokens = tokenize(raw);
    const command = (tokens[0] || "").toLowerCase();
    const args = tokens.slice(1);

    if (!command) {
      return;
    }

    if (command === "help") {
      appendBlock("help");
      return;
    }

    if (command === "25") {
      appendLine("error", "Use `cd milestones` and then `next`.");
      return;
    }

    if (command === "reasons" || command === "milestones") {
      appendLine("muted", "Use `cd milestones` and then `next`.");
      return;
    }

    if (command === "ls") {
      const target = resolvePath(args[0] || ".", cwd);
      if (!isDirectory(target)) {
        appendLine("error", `ls: cannot access '${args[0] || "."}': No such directory`);
        return;
      }

      if (target === MILESTONES_PATH) {
        if (!areReasonsUnlocked()) {
          const viewedCount = viewedReasonsRef.current.length;
          if (!reasonsStarted) {
            appendLine("muted", "The list unlocks after the 1 to 25 reveal.");
            appendLine("muted", "Run `next` to begin.");
            return;
          }
          appendLine(
            "muted",
            `Sequence in progress: ${viewedCount}/${ANNIVERSARY_25_TOTAL}. Use \`next\` or \`prev\`.`
          );
          return;
        }

        const numbered = ANNIVERSARY_25.map((reason) => formatReasonListLine(reason));
        appendLine("text", numbered.join("\n"));
        return;
      }

      const values = getDirectoryEntries(target)
        .map((entry) => {
          const fullPath = joinPath(target, entry);
          return isDirectory(fullPath) ? `${entry}/` : entry;
        })
        .sort((a, b) => a.localeCompare(b));
      if (target === MEMORY_PATH) {
        if (!values.length) {
          appendLine("text", "(no images found)");
          appendLine("muted", "Add files to /images/memories");
          return;
        }
        const memoryEntries = getMemoryDisplayEntries();
        const numbered = memoryEntries.map(
          (entry, index) => `${index + 1}. ${entry.label}`
        );
        appendLine("text", numbered.join("\n"));
        return;
      }

      appendLine("text", values.join("  "));
      return;
    }

    if (command === "next") {
      if (cwd !== MILESTONES_PATH) {
        appendLine("error", "next: available inside ~/milestones");
        return;
      }

      if (!ANNIVERSARY_25_TOTAL) {
        appendLine("error", "next: milestones data not loaded");
        return;
      }

      if (!reasonsStarted) {
        setReasonsStarted(true);
        appendLine("system", "25 numbers. 25 milestones from your journey together.");
        appendLine("muted", "Are you ready to see it?");
        openReason(1);
        return;
      }

      if (currentReasonIndex == null) {
        openReason(1);
        return;
      }

      if (currentReasonIndex >= ANNIVERSARY_25_TOTAL) {
        appendLine("muted", `next: already at ${ANNIVERSARY_25_TOTAL}`);
        if (areReasonsUnlocked()) {
          appendLine(
            "system",
            "Milestones unlocked. Run `ls` to view all and `cat <n>` to open one."
          );
        }
        return;
      }

      openReason(currentReasonIndex + 1);
      return;
    }

    if (command === "prev") {
      if (cwd !== MILESTONES_PATH) {
        appendLine("error", "prev: available inside ~/milestones");
        return;
      }

      if (!ANNIVERSARY_25_TOTAL) {
        appendLine("error", "prev: milestones data not loaded");
        return;
      }

      if (currentReasonIndex == null) {
        appendLine("error", "prev: no active milestone. Run `next` first.");
        return;
      }

      if (currentReasonIndex <= 1) {
        appendLine("muted", "prev: already at 1");
        return;
      }

      openReason(currentReasonIndex - 1);
      return;
    }

    if (command === "progress") {
      if (cwd !== MILESTONES_PATH) {
        appendLine("error", "progress: available inside ~/milestones");
        return;
      }

      const viewedCount = viewedReasonsRef.current.length;
      appendLine("text", `${viewedCount}/${ANNIVERSARY_25_TOTAL} milestones viewed`);
      return;
    }

    if (command === "cd") {
      const target = resolvePath(args[0] || "~", cwd);
      if (!isDirectory(target)) {
        appendLine("error", `cd: no such file or directory: ${args[0] || "~"}`);
        return;
      }
      setCwd(target);

      if (target === MILESTONES_PATH && !reasonsIntroShown) {
        setReasonsIntroShown(true);
        appendLine("system", "25 numbers. 25 milestones from your journey together.");
        appendLine("muted", "Are you ready to see it? Run `next`.");
      }
      if (target === NOTES_PATH) {
        appendLine("muted", "Run `cat letter.txt`.");
      }
      return;
    }

    if (command === "pwd") {
      appendLine("text", cwd);
      return;
    }

    if (command === "whoami") {
      appendLine("text", "two kids planning a surprise");
      return;
    }

    if (command === "date") {
      appendLine("text", new Date().toLocaleString());
      return;
    }

    if (command === "echo") {
      appendLine("text", args.join(" "));
      return;
    }

    if (command === "cat") {
      const rawTarget = args.join(" ").trim();
      const target = rawTarget || args[0];
      if (!target) {
        appendLine("error", "cat: missing file path");
        return;
      }

      if (cwd === MILESTONES_PATH) {
        if (!areReasonsUnlocked()) {
          appendLine("error", "cat: finish 1 to 25 with `next`/`prev` first.");
          return;
        }

        if (!/^\d+$/.test(target)) {
          appendLine("error", "cat: in milestones, use a number from 1 to 25");
          return;
        }

        const reasonId = Number.parseInt(target, 10);
        if (!ANNIVERSARY_25_MAP.has(reasonId)) {
          appendLine("error", `cat: milestone index out of range: ${target}`);
          return;
        }

        openReason(reasonId);
        return;
      }

      let resolvedTarget = target;
      if (cwd === MEMORY_PATH) {
        const memoryEntries = getMemoryDisplayEntries();

        if (/^\d+$/.test(target)) {
          const selectedIndex = Number.parseInt(target, 10) - 1;
          if (selectedIndex < 0 || selectedIndex >= memoryEntries.length) {
            appendLine("error", `cat: memory index out of range: ${target}`);
            return;
          }
          resolvedTarget = memoryEntries[selectedIndex].file;
        } else {
          const normalized = target.toLowerCase();
          const matches = memoryEntries.filter((entry) => {
            const exactFile = entry.file.toLowerCase() === normalized;
            const exactLabel = entry.label.toLowerCase() === normalized;
            const exactBase = stripImageExtension(entry.file).toLowerCase() === normalized;
            return exactFile || exactLabel || exactBase;
          });

          if (matches.length === 1) {
            resolvedTarget = matches[0].file;
          } else if (matches.length > 1) {
            appendLine("error", `cat: '${target}' is ambiguous. Use the number from ls.`);
            return;
          }
        }
      }

      const resolved = resolvePath(resolvedTarget, cwd);
      if (isDirectory(resolved)) {
        appendLine("error", `cat: ${target}: Is a directory`);
        return;
      }
      if (resolved === NOTE_FILE) {
        appendBlock("family-note");
        return;
      }
      if (isMemoryImagePath(resolved)) {
        const filename = resolved.slice(MEMORY_PATH.length + 1);
        appendBlock("memory-image", { filename });
        return;
      }
      if (!isFile(resolved)) {
        appendLine("error", `cat: ${target}: No such file`);
        return;
      }
      appendLine("text", FILE_PAYLOADS[resolved]);
      return;
    }

    if (command === "ticket" || command === "reveal") {
      appendLine("system", "decrypting anniversary payload...");
      await sleep(320);
      appendLine("muted", "validating signed surprise token...");
      await sleep(420);
      appendLine("muted", "launching reveal window...");
      await sleep(300);
      setTicketOpen(true);
      appendLine("muted", "reveal active. press esc to close.");
      return;
    }

    if (command === "clear") {
      setLines([]);
      return;
    }

    appendLine("error", `command not found: ${command}. Run 'help'.`);
  }

  return (
    <>
      <section
        className={`terminal-shell ${ticketOpen ? "ticket-open" : ""}`}
        onClick={() => inputRef.current?.focus()}
      >
        <header className="terminal-topbar">
          <div className="terminal-lights" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p>anniversary_terminal.sh</p>
          <p className="terminal-tip">type `help`</p>
        </header>

        <section className="terminal-output" ref={outputRef} aria-live="polite">
          {lines.map((entry) => {
            if (entry.kind === "line") {
              return (
                <p key={entry.id} className={`terminal-line ${entry.tone}`}>
                  {entry.text}
                </p>
              );
            }

            if (entry.type === "help") {
              return (
                <div key={entry.id} className="help-grid">
                  {HELP_ITEMS.map((item) => (
                    <article className="help-item" key={item.command}>
                      <strong>{item.command}</strong>
                      <span>{item.detail}</span>
                    </article>
                  ))}
                </div>
              );
            }

            if (entry.type === "memory-image") {
              return <MemoryImageBlock key={entry.id} filename={entry.data.filename} />;
            }

            if (entry.type === "reason-card") {
              return <ReasonCardBlock key={entry.id} reason={entry.data.reason} />;
            }

            if (entry.type === "family-note") {
              return <FamilyNoteBlock key={entry.id} />;
            }

            return null;
          })}

          <p className="terminal-live-prompt">
            <span className="prompt-label">
              <span className="prompt-user">{USER}</span>
              @<span className="prompt-host">{HOST}</span>:
              <span className="prompt-path">{displayPath(cwd)}</span>$
            </span>
            <span className="terminal-live-command">
              {commandInput || <span className="terminal-empty-input" />}
            </span>
            <span className="terminal-cursor" aria-hidden="true" />
          </p>
        </section>

        <input
          ref={inputRef}
          value={commandInput}
          onChange={(event) => setCommandInput(event.target.value)}
          onKeyDown={onInputKeyDown}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="terminal-hidden-input"
          aria-hidden="true"
        />
      </section>

      {ticketOpen ? (
        <TicketRevealOverlay info={TICKET_INFO} onClose={closeTicketReveal} />
      ) : null}
    </>
  );
}

function MemoryImageBlock({ filename }) {
  if (!filename) {
    return null;
  }

  return (
    <figure className="terminal-media">
      <Image
        src={`${MEMORY_API_BASE}/${encodeURIComponent(filename)}`}
        width={1800}
        height={1200}
        alt={filename}
        className="terminal-media-image"
        unoptimized
      />
    </figure>
  );
}

function ReasonCardBlock({ reason }) {
  if (!reason) {
    return null;
  }

  const title = (reason.title || "").trim();
  const body = (reason.body || "").trim();

  return (
    <article className="reason-card">
      <header className="reason-card-header">
        <span className="reason-card-index">{reason.id}</span>
        <p className="reason-card-title">{title}</p>
      </header>
      {body && body !== title ? <p className="reason-card-body">{body}</p> : null}
    </article>
  );
}

function FamilyNoteBlock() {
  return (
    <article className="family-note-card">
      <p className="family-note-kicker">To Mom and Dad &lt;3</p>
      <h3 className="family-note-title">A Letter From Your Sons</h3>

      <section className="family-note-section">
        <p>
          Hi Mom and Dad,
          <br />
          Happy wedding anniversary. Very happy that somehow both of y&apos;all met many
          years ago. As your son I have been very fortunate to receive your love,
          guidance and support along the way. The one thing that stands out a lot to
          me is how much you both respect and value each other&apos;s opinion no matter how
          annoyed you guys get with each other. I have observed that a lot and it&apos;s
          very sweet. To many more years!
        </p>
        <p className="family-note-signoff">Best,<br />Varun</p>
      </section>

      <section className="family-note-section">
        <p>
          Hello Mom and Dad,
          <br />
          Happy 25th wedding anniversary. I am very happy and proud to be your son. I
          am very grateful to call myself your son and the love you guys have shown me
          for 19 years and counting too. I have cherished all the memories, trips,
          talks, etc and even if I have a sulky mood when taking photos I really
          appreciate them.
        </p>
        <p className="family-note-signoff">Best,<br />Kartik</p>
      </section>
    </article>
  );
}

function TicketCard({ info }) {
  return (
    <article className="ticket-card">
      <div className="ticket-photo-wrap">
        <Image
          src={info.imagePath}
          width={1400}
          height={680}
          alt="Boarding pass"
          className="ticket-photo"
          priority
        />
      </div>
    </article>
  );
}

function TicketRevealOverlay({ info, onClose }) {
  return (
    <section
      className="ticket-reveal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Ticket reveal"
      onClick={onClose}
    >
      <div className="ticket-reveal-stage" onClick={(event) => event.stopPropagation()}>
        <button className="ticket-reveal-close" type="button" onClick={onClose}>
          close [esc]
        </button>
        <p className="ticket-reveal-title">surprise unlocked</p>
        <ScratchTicket info={info} />
      </div>
    </section>
  );
}

function ScratchTicket({ info }) {
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const brushRef = useRef(null);
  const scratchingRef = useRef(false);
  const lastPointRef = useRef(null);
  const strokeCountRef = useRef(0);
  const [isFullyRevealed, setIsFullyRevealed] = useState(false);

  useEffect(() => {
    paintScratchLayer();

    if (!frameRef.current || !window.ResizeObserver) {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      paintScratchLayer();
      setIsFullyRevealed(false);
      strokeCountRef.current = 0;
      lastPointRef.current = null;
    });

    observer.observe(frameRef.current);
    return () => observer.disconnect();
  }, []);

  function paintScratchLayer() {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const base = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    base.addColorStop(0, "#d8d8d8");
    base.addColorStop(0.5, "#bfbfbf");
    base.addColorStop(1, "#d9d9d9");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, rect.width, rect.height);

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = "#ffffff";
    for (let y = -rect.height; y < rect.height * 2; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(rect.width, y + rect.width * 0.32);
      ctx.stroke();
    }
    ctx.restore();
  }

  function moveBrush(clientX, clientY) {
    const frame = frameRef.current;
    const brush = brushRef.current;
    if (!frame || !brush) {
      return;
    }

    const rect = frame.getBoundingClientRect();
    brush.style.setProperty("--x", `${clientX - rect.left}px`);
    brush.style.setProperty("--y", `${clientY - rect.top}px`);
  }

  function setBrushVisible(visible) {
    const brush = brushRef.current;
    if (!brush) {
      return;
    }
    brush.classList.toggle("is-visible", visible);
  }

  function setBrushActive(active) {
    const brush = brushRef.current;
    if (!brush) {
      return;
    }
    brush.classList.toggle("is-active", active);
  }

  function scratchAt(clientX, clientY) {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const radius = Math.max(22, rect.width * 0.025);
    const last = lastPointRef.current;
    const point = { x, y };

    ctx.save();
    ctx.globalCompositeOperation = "destination-out";

    if (!last) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const dx = point.x - last.x;
      const dy = point.y - last.y;
      const distance = Math.hypot(dx, dy);
      const spacing = Math.max(2, radius * 0.35);
      const steps = Math.max(1, Math.ceil(distance / spacing));

      for (let index = 0; index <= steps; index += 1) {
        const t = index / steps;
        const px = last.x + dx * t;
        const py = last.y + dy * t;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    lastPointRef.current = point;
    strokeCountRef.current += 1;

    if (strokeCountRef.current % 12 === 0) {
      const percent = measureRevealPercent(canvas, ctx);
      if (percent >= 56) {
        setIsFullyRevealed(true);
        setBrushActive(false);
        setBrushVisible(false);
      }
    }
  }

  function onPointerDown(event) {
    if (isFullyRevealed) {
      return;
    }
    event.preventDefault();
    scratchingRef.current = true;
    lastPointRef.current = null;
    moveBrush(event.clientX, event.clientY);
    setBrushVisible(true);
    setBrushActive(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    scratchAt(event.clientX, event.clientY);
  }

  function onPointerMove(event) {
    moveBrush(event.clientX, event.clientY);

    if (!scratchingRef.current || isFullyRevealed) {
      return;
    }

    event.preventDefault();
    const points =
      typeof event.getCoalescedEvents === "function"
        ? event.getCoalescedEvents()
        : [event];

    points.forEach((point) => scratchAt(point.clientX, point.clientY));
  }

  function onPointerUp(event) {
    scratchingRef.current = false;
    lastPointRef.current = null;
    setBrushActive(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
  }

  function onPointerEnter(event) {
    moveBrush(event.clientX, event.clientY);
    setBrushVisible(true);
  }

  function onPointerLeave(event) {
    setBrushVisible(false);
    onPointerUp(event);
  }

  return (
    <div className="scratch-scene">
      <div className="scratch-ticket" ref={frameRef}>
        <TicketCard info={info} />
        <canvas
          ref={canvasRef}
          className={`scratch-layer ${isFullyRevealed ? "is-cleared" : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerEnter={onPointerEnter}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerLeave}
          aria-label="Scratch card layer"
        />
        <span ref={brushRef} className="scratch-brush" aria-hidden="true" />
      </div>
    </div>
  );
}

function measureRevealPercent(canvas, ctx) {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let cleared = 0;
  let sampled = 0;
  const step = 4 * 14;

  for (let index = 3; index < imageData.length; index += step) {
    sampled += 1;
    if (imageData[index] < 12) {
      cleared += 1;
    }
  }

  if (!sampled) {
    return 0;
  }

  return Math.round((cleared / sampled) * 100);
}

function tokenize(raw) {
  return (raw.match(/(?:[^\s"]+|"[^"]*")+/g) || []).map((segment) =>
    segment.replace(/^"|"$/g, "")
  );
}

function resolvePath(inputPath, currentPath) {
  if (!inputPath || inputPath === ".") {
    return currentPath;
  }

  if (inputPath === "~") {
    return HOME_PATH;
  }

  let absolutePath = inputPath;
  if (inputPath.startsWith("~/")) {
    absolutePath = `${HOME_PATH}${inputPath.slice(1)}`;
  } else if (!inputPath.startsWith("/")) {
    absolutePath = joinPath(currentPath, inputPath);
  }

  const segments = [];
  absolutePath.split("/").forEach((segment) => {
    if (!segment || segment === ".") {
      return;
    }
    if (segment === "..") {
      segments.pop();
      return;
    }
    segments.push(segment);
  });

  return `/${segments.join("/")}`;
}

function displayPath(path) {
  if (path === HOME_PATH) {
    return "~";
  }
  if (path.startsWith(`${HOME_PATH}/`)) {
    return `~${path.slice(HOME_PATH.length)}`;
  }
  return path;
}

function joinPath(basePath, fragment) {
  if (basePath === "/") {
    return `/${fragment}`;
  }
  return `${basePath}/${fragment}`;
}

function isDirectory(path) {
  return Object.prototype.hasOwnProperty.call(DIRECTORY_TREE, path);
}

function isFile(path) {
  return Object.prototype.hasOwnProperty.call(FILE_PAYLOADS, path);
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
