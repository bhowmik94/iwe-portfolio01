# Chess API

This repository contains a chess API built from two services. The web application server exposes HTTP/JSON routes. It uses the move-generator service over gRPC for legal moves, move validation, and engine moves.

## Submission
Here the tag for submission will be added.

## Navigate the project

```text
proto/
  move_generator.proto             Shared gRPC service contract
move-generator/
  src/chess.js                     Provided chess rules and engine functions
  src/server.js                    gRPC server and RPC handlers
web-application-server/
  src/server.js                    HTTP server entry point (Bun)
  src/app.js                       Hono app and API mounting
  src/controller/api.js            HTTP routes and status-code handling
  src/model/board.js               FEN parsing and board representation
  src/model/move-generator.js      gRPC client used by the controller
  src/piece.js                     Piece representation
  src/server-view/serialize.js     JSON response formatting
  src/errors.js                    FEN parsing errors
  test/                            Web application server tests
web-server/
  Caddyfile                        HTTPS server and proxy to the HTTP API
ai-sessions/
  README.md                        Index of AI session records
  ...                              Session logs and transcripts
```

## Request flow

```text
curl or browser
      | HTTPS :8443
      v
    Caddy -- HTTP :3000 --> Web application server
                                  |
                                  | gRPC :50051
                                  v
                           Move-generator service
                                  |
                                  v
                          chess.js functions
```

Caddy serves the site and forwards `/api/*` requests to the web application server. The controller handles HTTP routes, the model calls the gRPC service, and the shared contract in `proto/move_generator.proto` defines the RPC messages. Board and piece routes use the web application's model directly.

## HTTP API

All routes accept an optional `fen`; when omitted, they use the starting position.

| Route | Purpose |
| --- | --- |
| `GET /api/board` | Return the parsed board. |
| `GET /api/board/square?square=e1` | Return the piece on a square, or `null`. |
| `GET /api/board/pieces?color=white` | Return all pieces, optionally filtered by color. |
| `GET /api/moves?from=g1` | Return all legal moves, optionally for the piece on `from`. |
| `GET /api/move?from=e2&to=e4&promotion=q` | Validate a move and return the resulting position, or `null` if illegal. |
| `GET /api/engine-move?depth=2` | Return an engine move and the resulting position. Depth may be 1, 2, or 3. |

Invalid input returns HTTP 400. A finished game during an engine-move request returns HTTP 409. If the move-generator service is unreachable, the move-related routes return HTTP 503.

## Requirements

- [Bun](https://bun.com)
- [Caddy](https://caddyserver.com)
- [xh](https://github.com/ducaale/xh) or `curl` for API requests

## Run the services

Start the move generator in its own terminal. Install its dependencies the first time:

```sh
cd move-generator
bun install
bun run dev
```

Start the web application server in a second terminal. Install its dependencies the first time:

```sh
cd web-application-server
bun install
bun run dev
```

It listens on `127.0.0.1:3000` and restarts when files change.

Start Caddy from the repository root in a third terminal:

```sh
caddy run --config web-server/Caddyfile
```

Caddy serves `https://localhost:8443` with an internal certificate and forwards `/api/*` to `127.0.0.1:3000`. Use `-k` with `curl` or `--verify=no` with `xh` to accept the local certificate. Stop each process with `Ctrl+C`.

## Verify the API

Run the web application server tests from its directory:

```sh
cd web-application-server
bun test
```

Example requests through Caddy:

```sh
curl -k "https://localhost:8443/api/board/square?square=e1"
curl -k "https://localhost:8443/api/moves?from=e2"
curl -k "https://localhost:8443/api/move?from=e2&to=e4"
curl -k "https://localhost:8443/api/engine-move?depth=2"
```

The move-related routes require the move-generator service to be running. Test invalid parameters with values such as `square=z9` or `depth=4`; test the unavailable-service response by stopping the move generator before sending a valid move-related request.

## Submission

Keep this README with the project when creating the submission archive. Include `proto`, `move-generator`, `web-server`, and `web-application-server`; include `ai-sessions` when AI tools were used. Exclude `node_modules`.

If using GitLab, link to the tag for the portfolio being submitted, for example `submission-portfolio-<number>`:

<!-- Add the GitLab tag link for the current portfolio here, if applicable. -->
