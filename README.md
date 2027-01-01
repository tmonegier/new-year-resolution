# New year resolution

Track resolutions you can count: kilometres run, books read, kilos lost. Each one has three targets for
the year (OK, Good, Great), and a graph shows your progress against the steady pace that reaches each of them.

- `frontend/`: Angular 22, Angular Material, Chart.js
- `backend/`: Spring Boot 4.2, Java 25, Spring Security, Flyway, H2 or PostgreSQL
- Accounts: [Neon Auth](https://neon.com/docs/auth/overview), with an email address and a password

## Run it on your computer

You need Java 25 and Node 24 (or 22.22.3 and later). In two terminals:

```sh
cd backend && ./mvnw spring-boot:run
cd frontend && npm install && npm start
```

Open http://localhost:4200 and create an account. Resolutions are stored on your computer, in `backend/data/`.
Accounts are not: they are the same ones as on the deployed app.

## How sign-in works

The browser reaches Neon Auth through `/auth` on the app's own address, so its session cookie also works in
browsers that block third-party cookies. The Angular app gets a token that lasts 15 minutes from it and sends it
to the API, which checks the signature and uses the user ID inside. Each account sees only its own resolutions.

To use another Neon project, replace the Neon Auth address in these three files:

- `vercel.json`
- `frontend/proxy.conf.json`
- `backend/src/main/resources/application.yaml` (or set `NEON_AUTH_BASE_URL`)

## Deployment

Each push to `main` deploys to Vercel. `vercel.json` puts the Angular app (static files) and the API (a container)
on one domain. Vercel's container runtime and Services are in beta.

The API needs `PGHOST_UNPOOLED`, `PGDATABASE`, `PGUSER` and `PGPASSWORD` in the Vercel project's production
environment variables. It creates its tables when it starts.

Good to know:

- Vercel stops the API after 5 minutes without traffic. The next visit waits a few seconds while it starts.
- A new domain must be added to the trusted domains in Neon Auth, otherwise sign-in is refused there.
- Preview deployments have no database variables, so their API doesn't start.
- To move the app, change `regions` in `vercel.json` and use a Neon project in the matching region.
- Don't set `PORT` or `SPRING_PROFILES_ACTIVE` in Vercel: the image already has the right values.

## Tests

```sh
cd backend && ./mvnw test
cd frontend && npm test
```

TypeScript stays on 6.0 because Angular 22 doesn't support TypeScript 7 yet.
