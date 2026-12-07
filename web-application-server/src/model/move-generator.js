import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import {
  GameOver,
  InvalidInput,
  ServiceUnavailable,
} from "../../../move-generator/src/chess";
import Board from "./board";

const definition = protoLoader.loadSync(
  `${import.meta.dir}/../../../proto/move_generator.proto`,
  {
    enums: String,
    defaults: true,
    oneofs: true,
  },
);
const MoveGenerator =
  grpc.loadPackageDefinition(definition).chess.movegen.v1.MoveGeneratorService;

const client = new MoveGenerator(
  process.env.MOVE_GENERATOR ?? "127.0.0.1:50051",
  grpc.credentials.createInsecure(),
);

// INCIPIT TUT-03
// Export one function per procedure for the controller.
// Convert its parameters into the messages of your contract and the response back into plain values.
// Turn gRPC status codes into errors of your model.
// FINIS TUT-03

// ### Helper functions - START ###

function modelError(err) {
  switch (err.code) {
    case grpc.status.INVALID_ARGUMENT:
      return new InvalidInput(err.message);

    case grpc.status.FAILED_PRECONDITION:
      return new GameOver(err.message);

    case grpc.status.UNAVAILABLE:
      return new ServiceUnavailable(err.message);

    default:
      return new Error(err.message || "Unexpected move-generator error");
  }
}

const parseFEN = (fen) => Board.parse(fen);

function modifiedPromotion(move) {
  return {
    from: move.from,
    to: move.to,
    promotion: move.promotion || null,
  };
}

// ### Helper functions - END ###

export async function getLegalMoves(fen, from) {
  parseFEN(fen);

  return new Promise((resolve, reject) => {
    client.LegalMoves({ fen, from }, (err, res) => {
      if (err) return reject(modelError(err));
      resolve(res.moves.map(modifiedPromotion));
    });
  });
}

export async function getValidateMove(fen, move) {
  parseFEN(fen);

  return new Promise((resolve, reject) => {
    client.ValidateMove({ fen, move }, (err, res) => {
      if (err) return reject(modelError(err));
      resolve(res.position ?? null);
    });
  });
}

export async function getEngineMove(fen, depth) {
  parseFEN(fen);
  
  return new Promise((resolve, reject) => {
    client.EngineMove({ fen, depth }, (err, res) => {
      if (err) return reject(modelError(err));
      resolve({
        move: modifiedPromotion(res.move),
        position: res.position,
      });
    });
  });
}
