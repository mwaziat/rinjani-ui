# Verdaccio Private Registry Setup

Verdaccio configuration for hosting staging builds of `rinjani-ui` on the VPS (`rmt-network`) before publishing final releases to `npmjs.com`.

## 1. GitHub Secrets

Add these secrets under **Settings → Secrets and variables → Actions** in `rinjani-ui`:

### VPS Deployment (same convention as `satu-lapak-hub`)
- `DEPLOY_HOST`: VPS host or IP
- `DEPLOY_USER`: SSH username
- `DEPLOY_SSH_KEY`: SSH private key
- `DEPLOY_PATH`: Target directory on VPS (e.g., `/opt/verdaccio`)

### Staging Publish
- `VERDACCIO_URL`: Public HTTPS URL of Verdaccio (e.g., `https://npm.yourdomain.com/`)
- `VERDACCIO_TOKEN`: `_authToken` generated after running `npm adduser`

## 2. Reverse Proxy Setup

The container joins the external Docker network `rmt-network` with no host ports exposed. Point your reverse proxy (inside `rmt-network`) to `http://verdaccio:4873` with HTTPS enabled (e.g., `https://npm.yourdomain.com`).

## 3. Deploy Verdaccio

Run the [deploy-verdaccio.yml](../.github/workflows/deploy-verdaccio.yml) workflow manually via **Actions → Deploy Verdaccio to VPS → Run workflow** (or push changes under `verdaccio/docker-compose.yml` / `verdaccio/config.yaml` to `staging` or `master`).

## 4. Create Account & Get Publisher Token

After Verdaccio is live:

```bash
npm adduser --registry https://npm.yourdomain.com/
```

Copy the `_authToken` value from `~/.npmrc` into `secrets.VERDACCIO_TOKEN`:

```ini
//npm.yourdomain.com/:_authToken=YOUR_TOKEN
```

Then set `max_users: -1` in `config.yaml` to disable public registration and re-run `deploy-verdaccio.yml`.

## 5. Publish Staging Builds

Every push to the `staging` branch (or manual run) triggers [publish-staging.yml](../.github/workflows/publish-staging.yml), which runs `npm ci`, `tsc --noEmit`, `lint`, `build`, and publishes `rinjani-ui` to Verdaccio under the `staging` tag.

## 6. Usage in Consumer Repos (`inventories-web`, etc.)

Add `.npmrc` in the consumer repository root:

```ini
registry=https://npm.yourdomain.com/
```

Or pass it as a Docker build argument:

```bash
docker build --build-arg NPM_CONFIG_REGISTRY=https://npm.yourdomain.com/ .
```

Then install the staging release:

```bash
npm install rinjani-ui@staging
```

## Unpublishing Staging Versions

Verdaccio allows removing or replacing staging versions at any time:

```bash
npm unpublish rinjani-ui@<version> --force --registry https://npm.yourdomain.com/
```
