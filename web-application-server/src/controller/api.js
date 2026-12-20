import { Hono } from "hono";
import games from "./games.js";
import Board, { STARTFEN } from "../model/board.js";
import { FenError } from "../errors.js";
import {
  serializeBoard,
  serializeError,
  serializeFenError,
} from "../server-view/serialize.js";
import { getEngineMove, getLegalMoves, getValidateMove } from "../model/move-generator.js";
import {
  InvalidInput,
  GameOver,
  ServiceUnavailable,
} from "../../../move-generator/src/chess.js";

const board = new Hono();
const SQUARE_PATTERN = /^[a-h][1-8]$/;

function errorResponse(error) {
  if (error instanceof FenError || error instanceof InvalidInput) {
    return Response.json(serializeFenError(error), { status: 400 });
  }
  if (error instanceof GameOver) {
    return Response.json(serializeError(error), { status: 409 });
  }
  if (error instanceof ServiceUnavailable) {
    return Response.json(serializeError(error), { status: 503 });
  }
  return Response.json(serializeError(error), { status: 500 });
}

function serializePiece(piece) {
  return {
    letter: piece.letter,
    color: piece.color,
    name: piece.name,
    square: piece.square,
  };
}

board.get("/", (c) => {
  try {
    const fen = c.req.query("fen") ?? STARTFEN;
    return Response.json(serializeBoard(Board.parse(fen)));
  } catch (error) {
    return errorResponse(error);
  }
});

board.get("/square", (c) => {
  const fen = c.req.query("fen") ?? STARTFEN;
  const square = c.req.query("square");

  if (square === undefined) {
    return Response.json(
      serializeError(
        new Error(
          "Missing required query parameter 'square'; expected a square from a1 to h8.",
        ),
      ),
      { status: 400 },
    );
  }
  if (!SQUARE_PATTERN.test(square)) {
    return Response.json(
      serializeError(
        new Error(
          `Invalid square '${square}'; expected a square from a1 to h8.`,
        ),
      ),
      { status: 400 },
    );
  }

  try {
    const piece = Board.parse(fen).pieceAt(square);
    return Response.json(piece === null ? null : serializePiece(piece));
  } catch (error) {
    return errorResponse(error);
  }
});

board.get("/pieces", (c) => {
  const fen = c.req.query("fen") ?? STARTFEN;
  const color = c.req.query("color");

  if (color !== undefined && color !== "white" && color !== "black") {
    return Response.json(
      serializeError(
        new Error(`Invalid color '${color}'; expected 'white' or 'black'.`),
      ),
      { status: 400 },
    );
  }

  try {
    const pieces = serializeBoard(Board.parse(fen)).pieces;
    return Response.json(
      color === undefined
        ? pieces
        : pieces.filter((piece) => piece.color === color),
    );
  } catch (error) {
    return errorResponse(error);
  }
});

const api = new Hono();
api.route("/games", games);
api.route("/board", board);

api.get("/moves", async (c) => {
  try {
    const fen = c.req.query("fen") ?? STARTFEN;
    const from = c.req.query("from");
    const legalMoves = await getLegalMoves(fen, from);

    return c.json(legalMoves);
  } catch (error) {
    return errorResponse(error);
  }
});

api.get("/move", async (c) => {
  try {
    const fen = c.req.query("fen") ?? STARTFEN;
    const from = c.req.query("from");
    const to = c.req.query("to");
    const promotion = c.req.query("promotion") || null;
    const validateMove = await getValidateMove(fen, { from, to, promotion });

    return c.json(validateMove);
  } catch (error) {
    return errorResponse(error);
  }
});

api.get("/engine-move", async (c) => {
  try {
    const fen = c.req.query("fen") ?? STARTFEN;

    let depth;
    const depthParam = c.req.query("depth");
    const depthRegex = /^[1-3]$/;
    if (depthParam !== undefined) {
      if (!depthRegex.test(depthParam)) {
        throw new InvalidInput(`depth must be an integer from 1 to 3, not "${depthParam}"`);
      }
      depth = Number(depthParam);
    }

    const engineMove = await getEngineMove(fen, depth);

    return c.json(engineMove);
  } catch (error) {
    return errorResponse(error);
  }
});

export default api;
