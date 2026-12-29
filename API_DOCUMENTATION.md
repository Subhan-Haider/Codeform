# Codeform API

The self-hosted API generates static symbols on demand. It is disabled by default. Set `CODEFORM_API_KEY` to a random value of at least 32 characters before starting the server. Store the key in a server-side secret store or local environment. Guest tools use independent local encoders.

| Method | Route | Body | Result |
| --- | --- | --- | --- |
| GET | /healthz | None | JSON process status |
| POST | /api/v1/qr | `{"type":"url","fields":{"value":"https://example.com"}}` | SVG attachment |
| POST | /api/v1/barcode | `{"format":"EAN-13","value":"590123412345"}` | SVG attachment |

The generation routes take JSON up to 16 KiB and use the default appearance. The optional QR type defaults to `text`. Field names and exact type IDs are defined in [the payload registry](src/lib/payload.ts). The barcode route takes an exact display label from [the format registry](src/lib/symbols.ts).

All responses from generation routes are non-cacheable. Errors use `{"error":{"code":"invalid_input","message":"..."}}`. The service returns 401 for an invalid key, 413 for oversized requests, 415 for other media types, 422 for invalid input and 429 when its per-process request budget of 120 generation attempts per minute is exhausted. Disabled endpoints return 404. Configure a reverse proxy or API gateway before public use. This release uses one operator-managed key per process.

## Request examples

Examples use a shell or server process with `CODEFORM_API_KEY` configured.

```sh
curl -f http://127.0.0.1:8080/api/v1/qr \
  -H "Authorization: Bearer $CODEFORM_API_KEY" \
  -H "Content-Type: application/json" \
  --data '{"type":"url","fields":{"value":"https://example.com"}}' \
  -o code.svg
```

```js
import { writeFile } from 'node:fs/promises';

const result = await fetch('http://127.0.0.1:8080/api/v1/barcode', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer ' + process.env.CODEFORM_API_KEY,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ format: 'Code 128', value: 'ASSET-001' }),
});
if (!result.ok) throw new Error(await result.text());
await writeFile('barcode.svg', await result.text());
```

```python
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen

request = Request(
    "http://127.0.0.1:8080/api/v1/qr",
    data=json.dumps({"fields": {"value": "Hello from Codeform"}}).encode(),
    headers={
        "Authorization": "Bearer " + os.environ["CODEFORM_API_KEY"],
        "Content-Type": "application/json",
    },
)
with urlopen(request, timeout=15) as response:
    Path("code.svg").write_bytes(response.read())
```

See [OpenAPI](openapi.yaml) for the implemented contract. Scoped keys, usage reporting, authenticated bulk jobs, hosted redirect management, signed webhooks and embeds are planned.
