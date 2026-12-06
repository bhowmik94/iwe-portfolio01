import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import {
  GameOver,
  InvalidInput,
  engineMove,
  legalMoves,
  validateMove,
} from "./chess.js";

const definition = protoLoader.loadSync(
  `${import.meta.dir}/../../proto/move_generator.proto`,
  {
    enums: String,
    defaults: true,
    oneofs: true,
  },
);
const MoveGenerator =
  grpc.loadPackageDefinition(definition).chess.movegen.v1.MoveGeneratorService;

// INCIPIT TUT-03
// Convert between the messages of your contract and the values of chess.js.
// Turn the errors of chess.js into gRPC status codes.
// FINIS TUT-03

// Reusable gRPC error helper function
function grpcError(err) {
  if (err instanceof InvalidInput) {
    return { code: grpc.status.INVALID_ARGUMENT, message: err.message };
  }
  if (err instanceof GameOver) {
    return { code: grpc.status.FAILED_PRECONDITION, message: err.message };
  }
  return {
    code: grpc.status.INTERNAL,
    message: err.message || "Internal error",
  };
}

const server = new grpc.Server();

server.addService(MoveGenerator.service, {
  LegalMoves: (call, callback) => {
    // INCIPIT TUT-03
    // Answer with the legal moves of the position, optionally of a single piece.
    // FINIS TUT-03

    try {
      const fen = call.request.fen;
      const from = call.request.from || undefined;
      const moves = legalMoves(fen, from);
      callback(null, { moves: moves });
    } catch (err) {
      callback(grpcError(err));
    }
  },

  ValidateMove: (call, callback) => {
    // INCIPIT TUT-03
    // Answer whether the move is legal and, if it is, with the position after it.
    // FINIS TUT-03

    try {
      const fen = call.request.fen;
      const reqMove = call.request.move;

      if (!reqMove) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: "Move is required.",
        });
      }

      const promotion = reqMove.promotion
        ? { promotion: rawMove.promotion }
        : {};
      const move = {
        from: reqMove.from,
        to: reqMove.to,
        promotion: promotion,
      };

      const position = validateMove(fen, move);
      callback(null, { position: position ? { position } : {} });
    } catch (err) {
      callback(grpcError(err));
    }
  },

  EngineMove: (call, callback) => {
    // INCIPIT TUT-03
    // Answer with the move of the engine and the position after it.
    // FINIS TUT-03

    try {
      const fen = call.request.fen;

      // keeps default depth value 2 intact for chess.js
      const depth = call.request.depth === 0 ? undefined : call.request.depth;

      const { move, position } = engineMove(fen, depth);

      callback(null, {
        move: move,
        position: position,
      });
    } catch (err) {
      callback(grpcError(err));
    }
  },
});

const address = process.env.ADDRESS ?? "127.0.0.1:50051";
server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error) => {
  if (error) throw error;
  console.log(`Move generator listening on ${address}`);
});
