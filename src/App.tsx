import { useState } from "react";

type Col = "todo" | "doing" | "done";
type Card = { id: string; title: string; col: Col };

const columns: { id: Col; label: string }[] = [
  { id: "todo", label: "Ready" },
  { id: "doing", label: "In motion" },
  { id: "done", label: "Shipped" },
];

const seed: Card[] = [
  { id: "1", title: "Write the first scene", col: "todo" },
  { id: "2", title: "Tighten the hero type", col: "doing" },
  { id: "3", title: "Ship the preview", col: "done" },
];

export default function App() {
  const [cards, setCards] = useState(seed);
  const [title, setTitle] = useState("");

  function move(id: string, col: Col) {
    setCards((current) => current.map((card) => (card.id === id ? { ...card, col } : card)));
  }

  return (
    <main className="board">
      <h1>Studio board</h1>
      <div className="columns">
        {columns.map((column) => (
          <section className="col" key={column.id}>
            <h2>{column.label}</h2>
            {column.id === "todo" && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!title.trim()) return;
                  setCards((current) => [
                    { id: crypto.randomUUID(), title: title.trim(), col: "todo" },
                    ...current,
                  ]);
                  setTitle("");
                }}
              >
                <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="New card" />
              </form>
            )}
            {cards
              .filter((card) => card.col === column.id)
              .map((card) => (
                <article className="card" key={card.id}>
                  <p>{card.title}</p>
                  <div className="row">
                    {columns
                      .filter((item) => item.id !== card.col)
                      .map((item) => (
                        <button key={item.id} type="button" onClick={() => move(card.id, item.id)}>
                          {item.label}
                        </button>
                      ))}
                  </div>
                </article>
              ))}
          </section>
        ))}
      </div>
    </main>
  );
}
