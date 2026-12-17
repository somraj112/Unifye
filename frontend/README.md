# Unifye frontend

[Project overview](../README.md) · [Configuration](../docs/setup.md) · [HTTP API](../docs/api.md)

The web app uses React 19, Vite, React Router and Tailwind CSS. Axios handles API requests. FullCalendar renders the personal schedule.

## Development

From `frontend/`, run `npm ci` and then `npm run dev`. Open [localhost:5173](http://localhost:5173). The landing page uses local examples. Follow the [full-stack setup](../README.md#run-locally) for account and data features.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite with hot reloading. |
| `npm test` | Run the React regression tests with Vitest and jsdom. |
| `npm run lint` | Check the frontend with ESLint. |
| `npm run build` | Create the production bundle in `dist/`. |
| `npm run preview` | Serve the latest build locally. Allow the preview origin in the API's `FRONTEND_URL` when testing signed-in flows. |

[api.js](src/services/api.js) reads `VITE_API_BASE_URL` and defaults to `http://localhost:5001`. Only public configuration belongs in the browser build.

## Where to make changes

| Task | Files |
| --- | --- |
| Add a route | [App.jsx](src/App.jsx) and [pages](src/pages) |
| Change login, signup or session restoration | [AuthLayout](src/components/auth/AuthLayout.jsx), [AuthContext](src/context/AuthContext.jsx) and [auth client](src/services/auth.service.js) |
| Change signed-in navigation | [MainLayout](src/layouts/MainLayout.jsx), [Sidebar](src/components/Sidebar.jsx) and [Topbar](src/components/Topbar.jsx) |
| Update the public page | [Landing](src/pages/Landing.jsx), [campus board](src/components/landing/HeroSection.jsx), [feature previews](src/components/landing/ShowcaseSection.jsx) and [paper plane](src/components/landing/PaperFlight.jsx) |
| Change the product UI | [Feature components](src/components), [shared controls](src/components/ui) and [API clients](src/services) |
| Update Schedule | [SchedulePage](src/components/Schedule/SchedulePage.jsx), [calendar](src/components/Schedule/ScheduleCalendar.jsx) and [schedule client](src/services/schedule.service.js) |
| Change branding | [Color variables](src/index.css), [BrandLogo](src/components/BrandLogo.jsx), [favicon](public/favicon.svg), [link preview](public/og-image.png) and [metadata](index.html) |
| Update policy text or links | [LegalPages](src/pages/LegalPages.jsx) and [LegalLink](src/components/LegalLink.jsx) |

The [design originals](../design) live outside the Vite app. Updating those files alone leaves the rendered logo, favicon and sharing image unchanged.

## Routes and checks

- `/` shows the landing page to visitors. [PublicRoute](src/components/PublicRoute.jsx) redirects signed-in users to `/feed`.
- `/login`, `/signup`, `/terms` and `/privacy` are public.
- [ProtectedRoute](src/components/ProtectedRoute.jsx) wraps the six [student features](../README.md#what-students-can-do) and the `/test` component showcase. The showcase is a UI page, separate from automated tests.
- The landing page [mockups](src/components/landing/mockups) use sample data. Verify API changes in the signed-in pages with two separate browser profiles.

For visual changes, check both phone and desktop widths. Verify the menu, sign-in panel, footer and sidebar, then check the feature previews with reduced motion enabled.
