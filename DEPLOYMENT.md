# Deployment

## Local production check

Use Node 24 LTS and the committed npm lockfile.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Request `http://127.0.0.1:8080/healthz` to verify startup. Set `PORT` or `HOST` to configure the self-hosted process. Use a loopback bind when testing. Copy `.env.example` to `.env` if you need local overrides. An empty `CODEFORM_API_KEY` leaves the API disabled.

For static-only hosting, serve `dist` at the root of the origin, with correct MIME types for SVG, JavaScript, manifest and fonts. Use HTTPS for camera and service-worker support. Cache hashed assets indefinitely and revalidate HTML and the service worker. The stateless generation API requires the Node runtime.

## VPS with Docker Compose and Caddy

1. Install Docker Engine and its Compose plugin.
2. Copy `.env.example` to `.env`. Put the public DNS hostname in `CODEFORM_SITE` and point DNS to your VPS. Keep the API key empty unless you plan to use the API.
3. Permit ingress on ports 80 and 443 and run `docker compose up -d --build`.
4. Verify `https://your-domain/healthz` and open the workspace. Test camera permission after HTTPS is active.
5. Read proxy and runtime logs with `docker compose logs -f proxy codeform`. The config omits request headers from access logs. Configure rotation and alerts on health check failures and excessive error rates in your infrastructure.

Caddy persists certificates and configuration in named volumes and redirects to HTTPS for eligible public hostnames. Do not expose the container’s internal port directly. Use the provided health check before rolling out updates. Confirm your proxy configuration and security headers on the live environment. Docker files were prepared on a system without Docker, so container bring-up remains an acceptance check.

## Backups and updates

Guest project records are browser data. Export project JSON from My projects, inventory CSV and invoice drafts separately. CSV backs up the current inventory snapshot. Stock movement history remains in the source browser database. Preserve the origin during host updates to retain local data access. Back up the deployment files, secret values and proxy volumes securely.

For an update, retain the current code and lockfile, build and test the new revision, then deploy it with `docker compose up -d --build` and recheck health. Restore projects by importing their JSON into the workspace. Restore proxy volumes using normal Docker volume backup procedures. Database migrations, object storage, server job queues and cloud backup are part of the hosted milestones.
