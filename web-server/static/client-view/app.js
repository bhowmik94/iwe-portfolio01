// INCIPIT Task 4.1

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

let game = null;
let selected = null;
let targets = [];
let busy = false;

function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

const fenInput = element("input", {
  name: "fen",
  placeholder: "Start position (FEN)",
});
const newGameButton = element("button", {
  type: "submit",
  textContent: "New game",
});
const form = element("form", {}, fenInput, newGameButton);
const statusLine = element("p");
const error = element("p", {
  id: "error",
  role: "alert",
});
const board = element("div", { id: "board" });

document.body.append(
  element("main", {}, element("div", {}, form, statusLine, error), board),
);

function createSquare(name, shade) {
  const square = element("button", {
    type: "button",
    className: `square ${shade}`,
  });
  square.dataset.square = name;

  if (selected === name) square.classList.add("selected");
  if (targets.includes(name)) square.classList.add("target");
  if (game?.lastMove?.from === name || game?.lastMove?.to === name) {
    square.classList.add("last-move");
  }

  const piece = game?.pieces.find((candidate) => candidate.square === name);
  if (piece) {
    const color = piece.color === "white" ? "w" : "b";
    const image = element("img", {
      src: `/static/pieces/${color}${piece.letter.toUpperCase()}.svg`,
      alt: `${piece.color} ${piece.name}`,
    });
    square.append(image);
  }

  return square;
}

function render() {
  const squares = [];
  for (let rank = 8; rank >= 1; rank--) {
    for (let fileIndex = 0; fileIndex < FILES.length; fileIndex++) {
      const file = FILES[fileIndex];
      const shade = (fileIndex + rank) % 2 === 0 ? "light" : "dark";
      squares.push(createSquare(`${file}${rank}`, shade));
    }
  }
  board.replaceChildren(...squares);
}

// FINIS Task 4.1

// INCIPIT Task 4.2

async function request(url, body) {
  const options =
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        };

  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("Could not reach the server.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    throw new Error(
      result?.error ?? `The server returned an error (${response.status}).`,
    );
  }
  if (result === null) throw new Error("The server returned an invalid response.");
  return result;
}

async function run(action) {
  if (busy) return;

  busy = true;
  error.textContent = "";
  try {
    return await action();
  } catch (reason) {
    error.textContent = reason instanceof Error ? reason.message : String(reason);
  } finally {
    busy = false;
  }
}

// FINIS Task 4.2

// INCIPIT Task 4.3

function show(newGame) {
  game = newGame;
  selected = null;
  targets = [];
  const turn = game.sideToMove === "white" ? "White" : "Black";
  const check = game.lastMove?.inCheck ? "check" : "no check";
  statusLine.textContent = `${turn} to move · ${check} · ${game.status}`;
  render();
}

async function engineTurn() {
  if (!game || game.status !== "ongoing" || game.sideToMove !== "black") return;
  const updatedGame = await request(`/api/games/${game.id}/engine-move`, {});
  show(updatedGame);
}

async function startGame(fen) {
  const body = fen ? { fen } : {};
  show(await request("/api/games", body));
  await engineTurn();
}

async function selectPiece(square) {
  const moves = await request(
    `/api/games/${game.id}/legal-moves?from=${encodeURIComponent(square)}`,
  );
  selected = square;
  targets = moves.map((move) => move.to);
  render();
}

async function playMove(from, to) {
  const piece = game.pieces.find((candidate) => candidate.square === from);
  const promotion =
    piece?.name === "pawn" &&
    ((piece.color === "white" && to[1] === "8") ||
      (piece.color === "black" && to[1] === "1"))
      ? "q"
      : null;

  show(
    await request(`/api/games/${game.id}/moves`, {
      from,
      to,
      promotion,
    }),
  );
  await engineTurn();
}

async function handleClick(square, piece) {
  if (
    busy ||
    !game ||
    game.status !== "ongoing" ||
    game.sideToMove !== "white"
  ) {
    return;
  }

  if (selected !== null && targets.includes(square)) {
    await run(() => playMove(selected, square));
    return;
  }

  if (piece?.color === "white") {
    await run(() => selectPiece(square));
    return;
  }

  selected = null;
  targets = [];
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void run(() => startGame(fenInput.value.trim()));
});

board.addEventListener("click", (event) => {
  const squareButton = event.target.closest(".square");
  if (!squareButton) return;
  const square = squareButton.dataset.square;
  const piece = game?.pieces.find((candidate) => candidate.square === square);
  void handleClick(square, piece);
});

// FINIS Task 4.3
