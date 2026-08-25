import { useEffect, useMemo, useRef, useState } from "react";

type Col = "todo" | "doing" | "done";
type Priority = "low" | "normal" | "high";
type Card = { id: string; title: string; col: Col; priority: Priority; note: string };

const columns: { id: Col; label: string }[] = [
  { id: "todo", label: "Ready" },
  { id: "doing", label: "In motion" },
  { id: "done", label: "Shipped" },
];

const priorityOrder: Priority[] = ["low", "normal", "high"];

const seed: Card[] = [
  { id: "1", title: "Write the first scene", col: "todo", priority: "high", note: "" },
  { id: "2", title: "Tighten the hero type", col: "doing", priority: "normal", note: "Second pass on kerning." },
  { id: "3", title: "Ship the preview", col: "done", priority: "low", note: "" },
];

const STORAGE_KEY = "studio-board-v1";

function loadCards(): Card[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seed;
    return parsed.filter(
      (card): card is Card =>
        card != null &&
        typeof card.id === "string" &&
        typeof card.title === "string" &&
        typeof card.note === "string" &&
        columns.some((column) => column.id === card.col) &&
        priorityOrder.includes(card.priority),
    );
  } catch {
    return seed;
  }
}

export default function App() {
  const [cards, setCards] = useState<Card[]>(loadCards);
  const [title, setTitle] = useState("");
  const [newPriority, setNewPriority] = useState<Priority>("normal");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [openNoteId, setOpenNoteId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<Col | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const cancelEditRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch {
      // storage unavailable; keep going in-memory
    }
  }, [cards]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function move(id: string, col: Col) {
    setCards((current) => current.map((card) => (card.id === id ? { ...card, col } : card)));
  }

  function remove(id: string) {
    setCards((current) => current.filter((card) => card.id !== id));
  }

  function cyclePriority(id: string) {
    setCards((current) =>
      current.map((card) =>
        card.id === id
          ? { ...card, priority: priorityOrder[(priorityOrder.indexOf(card.priority) + 1) % priorityOrder.length] }
          : card,
      ),
    );
  }

  function startEdit(card: Card) {
    cancelEditRef.current = false;
    setEditingId(card.id);
    setDraftTitle(card.title);
  }

  function commitEdit() {
    if (editingId == null) return;
    if (cancelEditRef.current) {
      cancelEditRef.current = false;
      setEditingId(null);
      return;
    }
    const trimmed = draftTitle.trim();
    if (trimmed) {
      setCards((current) => current.map((card) => (card.id === editingId ? { ...card, title: trimmed } : card)));
    }
    setEditingId(null);
  }

  function setNote(id: string, note: string) {
    setCards((current) => current.map((card) => (card.id === id ? { ...card, note } : card)));
  }

  function clearDone() {
    setCards((current) => current.filter((card) => card.col !== "done"));
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return cards;
    return cards.filter(
      (card) => card.title.toLowerCase().includes(needle) || card.note.toLowerCase().includes(needle),
    );
  }, [cards, query]);

  return (
    <main className="board">
      <header className="top">
        <div>
          <h1>Studio board</h1>
          <p className="sub">
            {cards.length} {cards.length === 1 ? "card" : "cards"} · drag cards between columns · press / to search
          </p>
        </div>
        <input
          ref={searchRef}
          className="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search cards…"
          aria-label="Search cards"
        />
      </header>

      <div className="columns">
        {columns.map((column) => {
          const columnCards = visible.filter((card) => card.col === column.id);
          return (
            <section
              key={column.id}
              className={"col" + (dragOverCol === column.id ? " drop" : "")}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOverCol(column.id);
              }}
              onDragLeave={() => setDragOverCol((current) => (current === column.id ? null : current))}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("text/plain");
                if (id) move(id, column.id);
                setDragOverCol(null);
              }}
            >
              <div className="col-head">
                <h2>
                  {column.label} <span className="count">{columnCards.length}</span>
                </h2>
                {column.id === "done" && cards.some((card) => card.col === "done") && (
                  <button type="button" className="clear" onClick={clearDone}>
                    Clear
                  </button>
                )}
              </div>

              {column.id === "todo" && (
                <form
                  className="add"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const trimmed = title.trim();
                    if (!trimmed) return;
                    setCards((current) => [
                      { id: crypto.randomUUID(), title: trimmed, col: "todo", priority: newPriority, note: "" },
                      ...current,
                    ]);
                    setTitle("");
                  }}
                >
                  <button
                    type="button"
                    className={"dot " + newPriority}
                    aria-label={"New card priority: " + newPriority}
                    title="Cycle priority"
                    onClick={() =>
                      setNewPriority(priorityOrder[(priorityOrder.indexOf(newPriority) + 1) % priorityOrder.length])
                    }
                  />
                  <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="New card…" />
                  <button type="submit">Add</button>
                </form>
              )}

              {columnCards.length === 0 && (
                <p className="empty">{query ? "No matches here." : "Nothing here yet."}</p>
              )}

              {columnCards.map((card) => (
                <article
                  key={card.id}
                  className="card"
                  draggable={editingId !== card.id}
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", card.id);
                    event.dataTransfer.effectAllowed = "move";
                  }}
                >
                  <div className="card-top">
                    <button
                      type="button"
                      className={"dot " + card.priority}
                      aria-label={"Priority: " + card.priority}
                      title="Cycle priority"
                      onClick={() => cyclePriority(card.id)}
                    />
                    {editingId === card.id ? (
                      <input
                        className="edit"
                        value={draftTitle}
                        autoFocus
                        onChange={(event) => setDraftTitle(event.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") commitEdit();
                          if (event.key === "Escape") {
                            cancelEditRef.current = true;
                            setEditingId(null);
                          }
                        }}
                      />
                    ) : (
                      <p className="card-title" title="Click to rename" onClick={() => startEdit(card)}>
                        {card.title}
                      </p>
                    )}
                  </div>

                  <div className="row">
                    {columns
                      .filter((item) => item.id !== card.col)
                      .map((item) => (
                        <button key={item.id} type="button" onClick={() => move(card.id, item.id)}>
                          {item.label}
                        </button>
                      ))}
                    <span className="spacer" />
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setOpenNoteId(openNoteId === card.id ? null : card.id)}
                    >
                      {openNoteId === card.id ? "Hide note" : "Note"}
                    </button>
                    <button type="button" className="danger" onClick={() => remove(card.id)}>
                      Delete
                    </button>
                  </div>

                  {openNoteId === card.id && (
                    <textarea
                      className="note"
                      rows={2}
                      value={card.note}
                      placeholder="Add a note…"
                      onChange={(event) => setNote(card.id, event.target.value)}
                    />
                  )}
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </main>
  );
}
