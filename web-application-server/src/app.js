import { Hono } from "hono";
import api from "./controller/api.js";
import { FenError, GameNotFound, IllegalMove } from "./errors.js";
import { serializeError, serializeFenError } from "./server-view/serialize.js";
import {
  GameOver,
  InvalidInput,
  ServiceUnavailable,
} from "../../move-generator/src/chess.js";

export const app = new Hono();

app.route("/api", api);

app.onError((error, c) => {
  if (error instanceof FenError || error instanceof InvalidInput)
    return Response.json(serializeFenError(error), { status: 400 });
  if (error instanceof GameNotFound)
    return Response.json(serializeError(error), { status: 404 });
  if (error instanceof GameOver)
    return Response.json(serializeError(error), { status: 409 });
  if (error instanceof IllegalMove)
    return Response.json(serializeError(error), { status: 422 });
  if (error instanceof ServiceUnavailable)
    return Response.json(serializeError(error), { status: 503 });
  
  console.error(error);
  return Response.json(serializeError(error), { status: 500 });
});
