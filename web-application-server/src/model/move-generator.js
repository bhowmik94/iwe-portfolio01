import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import Board, { STARTFEN } from "./board";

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

const parseFEN = (fen) => Board.parse(fen);

export async function getLegalMoves(fen, from) {
  parseFEN(fen);

  return new Promise((resolve, reject) => {
    client.LegalMoves({ fen, from }, (err, res) => {
      if (err) return reject(err);
      resolve(res.moves);
    });
  });
}
