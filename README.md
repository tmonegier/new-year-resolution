# New year resolution

Track resolutions you can count: kilometres run, books read, kilos lost. Each one has three targets for
the year (OK, Good, Great), and a graph shows your progress against the steady pace that reaches each of them.

- `frontend/`: Angular 22, Angular Material, Chart.js
- `backend/`: Spring Boot 4.2, Java 25, Spring Security (Google sign-in), Flyway, H2 or PostgreSQL

## Try it without Google

You need Java 25 and Node 24 (or 22.22.3 and later). In two terminals:

```sh
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
cd frontend && npm install && npm start
```

Open http://localhost:4200. Demo data is kept in memory and disappears when the backend stops. The demo
sign-in exists only in this profile, which only accepts connections from your own computer.

## Set up Google sign-in

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a project if you
   have none, and fill in the consent screen when asked. While the app is in testing, add your own Google
   address under Audience > Test users.
2. Create a client of type **Web application** with these authorized redirect URIs:
   - `http://localhost:4200/login/oauth2/code/google` (development)
   - `http://localhost:8080/login/oauth2/code/google` (Docker)
3. Start the backend with the client's ID and secret, and the frontend as above:

```sh
export GOOGLE_CLIENT_ID=...
export GOOGLE_CLIENT_SECRET=...
cd backend && ./mvnw spring-boot:run
```

Data is stored in `backend/data/`. Any Google account that your consent screen allows can sign in, and each
account sees only its own resolutions.

## Run everything with Docker

```sh
cp .env.example .env   # fill in the three values
docker compose up --build
```

The app is on http://localhost:8080, with PostgreSQL. To host it behind an HTTPS proxy, set
`SERVER_FORWARD_HEADERS_STRATEGY=framework` on the `app` service and add
`https://<your domain>/login/oauth2/code/google` to the redirect URIs.

## Tests

```sh
cd backend && ./mvnw test
cd frontend && npm test
```

TypeScript stays on 6.0 because Angular 22 doesn't support TypeScript 7 yet.
