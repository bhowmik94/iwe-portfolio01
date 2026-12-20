import { Hono } from "hono";
import { InvalidInput } from "../../../move-generator/src/chess.js";
import { STARTFEN } from "../model/board.js";
import {
  createGame,
  getGame,
  legalMovesOfGame,
  makeMove,
  makeEngineMove,
} from "../model/games.js";
import { serializeGame } from "../server-view/serialize.js";

const games = new Hono();

// INCIPIT Task 3.1

async function readBody(c) {
  const text = await c.req.text();
  if (text == "") return {}; // body is optional in some cases

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new InvalidInput("the body is not valid JSON");
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new InvalidInput("the body must be a JSON object");
  }

  return body;
}

games.post("/", async (c) => {
  const body = await readBody(c);
  const game = await createGame(body.fen);
  return c.json(serializeGame(game), 201, {
    Location: `/api/games/${game.id}`,
  });
});

games.get("/:id", (c) => {
  const game = getGame(c.req.param("id"));
  return c.json(serializeGame(game));
});

games.get("/:id/legal-moves", async (c) => {
  const moves = await legalMovesOfGame(c.req.param("id"), c.req.query("from"));
  return c.json(moves);
});

games.post("/:id/moves", async (c) => {
  const body = await readBody(c);
  const game = await makeMove(c.req.param("id"), body);
  return c.json(serializeGame(game));
});

games.post("/:id/engine-move", async (c) => {
  const { depth } = await readBody(c);
  if (
    depth !== undefined &&
    !(Number.isInteger(depth) && depth >= 1 && depth <= 6)
  ) {
    throw new InvalidInput("depth must be an integer from 1 to 6");
  }
  const game = await makeEngineMove(c.req.param("id"), depth);
  return c.json(serializeGame(game));
});

// FINIS Task 3.1

export default games;
