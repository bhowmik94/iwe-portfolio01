// INCIPIT Task 1

import { randomUUID } from "node:crypto";
import Board, { STARTFEN } from "./board.js";
import {
  getLegalMoves,
  getValidateMove,
  getEngineMove,
} from "./move-generator.js";
import { GameNotFound, IllegalMove } from "../errors.js";
import { GameOver } from "../../../move-generator/src/chess.js";

const games = new Map();

function isDraw(board) {
  if (board.halfmoveClock >= 100) return true;

  const pieces = board.pieces.map(([, piece]) => piece);
  const nonKings = pieces.filter((piece) => piece.name !== "king");

  if (nonKings.length === 0) return true;

  if (
    nonKings.length === 1 &&
    ["bishop", "knight"].includes(nonKings[0].name)
  ) {
    return true;
  }

  if (nonKings.every((piece) => piece.name === "bishop")) {
    const squareColours = nonKings.map((piece) => {
      const file = piece.square.charCodeAt(0) - "a".charCodeAt(0);
      const rank = Number(piece.square[1]);
      return (file + rank) % 2;
    });
    return squareColours.every((colour) => colour === squareColours[0]);
  }

  return false;
}

export async function createGame(fen = STARTFEN) {
  const board = Board.parse(fen);
  const legalMoves = await getLegalMoves(board.toFen());

  if (legalMoves.length === 0 || isDraw(board)) {
    throw new GameOver();
  }

  const id = randomUUID();
  const game = { id, board, status: "ongoing", lastMove: null };
  games.set(id, game);
  return game;
}

export function getGame(id) {
  const game = games.get(id);
  if (!game) throw new GameNotFound(`no game with id "${id}"`);
  return game;
}

function checkOngoing(game) {
  if (game.status !== "ongoing")
    throw new GameOver(`the game is over (${game.status})`);
}

export async function legalMovesOfGame(id, from) {
  const game = getGame(id);
  checkOngoing(game);
  return getLegalMoves(game.board.toFen(), from);
}

function saveUpdatedGame(game, move, position) {
  const updatedGame = {
    ...game,
    board: Board.parse(position.fen),
    status: position.status,
    lastMove: { ...move, inCheck: position.inCheck },
  };
  games.set(game.id, updatedGame);
  return updatedGame;
}

export async function makeMove(id, { from, to, promotion = null }) {
  const game = getGame(id);
  checkOngoing(game);
  const move = { from, to, promotion };
  const position = await getValidateMove(game.board.toFen(), move);
  if (!position) throw new IllegalMove("illegal move");
  return saveUpdatedGame(game, move, position);
}

export async function makeEngineMove(id, depth) {
  const game = getGame(id);
  checkOngoing(game);
  const { move, position } = await getEngineMove(game.board.toFen(), depth);
  return saveUpdatedGame(game, move, position);
}


// FINIS Task 1
