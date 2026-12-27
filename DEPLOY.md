# Deployment on AWS

**Live demo:** https://d2tcom6qw1gdl2.cloudfront.net
(demo account: `user@example.com` / `user12345`)

## Architecture

```
                         https://d2tcom6qw1gdl2.cloudfront.net
                                         │
                              ┌──────────▼──────────┐
                              │     CloudFront      │  HTTPS, HTTP→HTTPS redirect, CDN
                              └───┬─────────────┬───┘
                     default (*)  │             │  /api/*
          + CloudFront Function   │             │  no cache; cookies, headers
            (SPA → index.html)    │             │  and query strings passed through
                       ┌──────────▼───┐   ┌─────▼──────────────────────────┐
                       │  S3 (private)│   │  EC2 t3.micro (Amazon Linux)   │
                       │  React build │   │  Security Group: port 80 only  │
                       │  access only │   │  from the CloudFront prefix    │
                       │  via OAC     │   │  list                          │
                       └──────────────┘   │  ┌──────────────────────────┐  │
                                          │  │ Docker Compose           │  │
                                          │  │  api (Node) ── db (PG 16)│  │
                                          │  └──────────────────────────┘  │
                                          └──────▲──────────────▲──────────┘
                                                 │ IAM role     │
                         ┌───────────────────────┴─┐   ┌────────┴──────────────┐
                         │ SSM Parameter Store     │   │ S3 (private)          │
                         │ secrets (SecureString)  │   │ backend code archive  │
                         └─────────────────────────┘   └───────────────────────┘
```

### Why this setup

- **One origin for the frontend and the API.** CloudFront serves the SPA from S3 and proxies `/api/*` to EC2. The browser sees a single domain, so the `httpOnly` refresh cookie (`Secure`, `SameSite=Lax`, `path=/api/auth`) works without CORS.
- **HTTPS without a custom domain.** CloudFront provides a TLS certificate for `*.cloudfront.net`. The traffic from CloudFront to EC2 goes over HTTP inside AWS.
- **EC2 is closed to the internet.** The Security Group accepts port 80 only from the managed prefix list `com.amazonaws.global.cloudfront.origin-facing`. There is no SSH (port 22): commands run on the server through **SSM Run Command / Session Manager**.
- **No secrets in the code or the archives.** The DB password, the JWT secrets and the admin password live in **SSM Parameter Store** (SecureString). The server reads them at deploy time through its **IAM role**, so no access keys are stored on the server.
- **The S3 frontend bucket is private.** Only this CloudFront distribution can read it, through **Origin Access Control** and a bucket policy restricted by `AWS:SourceArn`.
- **Client IP behind the proxy.** `TRUST_PROXY=1` lets Express take the client IP from `X-Forwarded-For`, so the rate limit on `/api/auth/login` counts each user separately instead of all users behind CloudFront together.
- **Logs contain no secrets.** pino-http redacts `Authorization`, `Cookie` and `Set-Cookie`.

## Resources (region `eu-north-1`)

| Resource | Name / ID |
|---|---|
| CloudFront distribution | `d2tcom6qw1gdl2.cloudfront.net` |
| CloudFront Function | `my-songs-spa-rewrite` |
| S3 frontend bucket | `my-songs-frontend-<account-id>` |
| S3 deploy artifacts bucket | `my-songs-deploy-<account-id>` |
| EC2 instance | `<instance-id>` (t3.micro, 16 GB gp3, 2 GB swap) |
| Elastic IP | one static address, used as the CloudFront origin |
| Security Group | `my-songs-api-sg` |
| IAM role / instance profile | `my-songs-ec2-role` / `my-songs-ec2-profile` |
| Secrets | SSM Parameter Store `/my-songs/*` |

## Updating the app

You need AWS CLI v2 with an active session (`aws login`). Run in Git Bash, Linux or macOS:

```bash
# backend: upload the code to S3 and rebuild the containers on EC2 through SSM
bash deploy/deploy-backend.sh

# frontend (from the frontend repository): build, upload to S3, invalidate the CloudFront cache
bash deploy/deploy-frontend.sh
```

Database migrations run on every deploy (the `migrate` service in `docker-compose.yml`). Seed data is loaded once, on the first deploy (`deploy-backend.sh --seed`).

## Useful commands

```bash
# open a shell on the server (no SSH; needs the Session Manager plugin)
aws ssm start-session --target <instance-id>

# read the admin password
aws ssm get-parameter --name /my-songs/SEED_ADMIN_PASSWORD --with-decryption --query Parameter.Value --output text
```

On the server:

```bash
cd /opt/my-songs/app
sudo docker compose --env-file .env.docker ps
sudo docker compose --env-file .env.docker logs api --tail 50
```

## Cost

The account is on the AWS **Free plan** ($100–200 in credits, up to 6 months, no charges to the card). The stack uses about $12–14 of credits per month: EC2 t3.micro, a public IPv4 address and an EBS volume. CloudFront, S3, SSM Parameter Store and CloudFront Functions stay within their free limits at this traffic.

## Teardown

Delete in this order: CloudFront distribution (disable it first) → CloudFront Function and OAC → EC2 instance → Elastic IP (release it, otherwise it keeps billing) → Security Group → IAM role and instance profile → S3 buckets → `/my-songs/*` parameters.
