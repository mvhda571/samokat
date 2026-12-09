<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Scooter API

NestJS backend for managing electric scooters, issuing QR codes, and returning
short-lived one-time unlock codes after an authenticated QR scan.

## Setup

```powershell
npm install
Copy-Item .env.example .env
npm install --prefix frontend
```

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters), and
`JWT_ACCESS_TOKEN_KEY` (at least 32 bytes) in `.env` before starting the server.
The SQLite database is stored at `data/scooters.sqlite` by default.

## Run

Start the backend and frontend in separate terminals:

```powershell
npm run start:dev
npm run dev --prefix frontend
```

Website: `http://localhost:5173`  
Swagger UI: `http://localhost:3000/docs`  
Raw OpenAPI document: `http://localhost:3000/docs-json`

The Swagger UI documents the website's authentication, wallet, scooter map and
filters, scooter creation and reservations, QR/code scanning, unlock, and ride
start/end/history APIs. The map endpoint is public; use **Authorize** with the
JWT from login or registration for protected actions.

Users can register at `POST /auth/register` with an email and a password of at
least 12 characters. New accounts start with a 5,000 UZS test balance.
Registration returns a JWT that can be pasted into
Swagger's **Authorize** dialog as a Bearer token. Registered users can scan and
unlock scooters. Only the configured admin can create scooters or view the
fleet.

The configured admin signs in at `POST /auth/login`. To create a scooter with
`POST /scooters`, use the admin's Bearer token:

```bash
curl -X POST http://localhost:3000/scooters `
  -H "Authorization: Bearer <accessToken>" `
  -H "Content-Type: application/json" `
  -d '{"name":"Samokat A-1","serialNumber":"SC-0001"}'
```

The creation endpoint returns HTTP `201`, a QR image (`qrCode` data URL), and
its opaque scan value (`qrToken`). A scanner sends that value to
`POST /scooters/scan` and receives a six-digit code valid for 60 seconds.
Redeem it once with `POST /scooters/unlock`; the endpoint authorizes the unlock
but does not actuate physical scooter hardware.

## Test

```bash
npm test
npm run test:e2e
```

## Mock card ride test

Wallet top-ups and ride starts accept only the mock Visa
`4242 4242 4242 4242` with PIN `1234`; other card details return an error.
This never contacts a payment provider. The fare (unlock fee plus up to five
minutes) is deducted from the user's test wallet when stopped automatically at
five minutes or with the **Stop** button. The database stores the ride cost and
only the card's last four digits.

## Deployment

Deploy the **frontend** to Vercel with the project root set to `frontend`.
Vercel will build it with `npm run build` and serve `dist`; set
`VITE_API_URL` to the public backend URL (for example,
`https://your-api.example.com`).

The NestJS API can run on a Node host such as Render or Railway. This app uses
SQLite, so configure `DATABASE_FILE` on persistent storage and keep the API
running on one instance; a Vercel serverless filesystem is temporary and must
not hold this database. Set `FRONTEND_URL` to the exact Vercel site origin,
alongside `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `JWT_ACCESS_TOKEN_KEY`.

After deployment, the site URL comes from Vercel and Swagger is served by the
API at `https://your-api.example.com/docs`. The API and database need their own
hosting; deploying only the frontend to Vercel will not make the API available.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
