# Deploy the client to Render

The client is a Vite single-page app. `render.yaml` builds it as a Render
Static Site and rewrites app routes to `index.html`, so deep links work.

1. Push the client project to GitHub. In Render, choose **New → Blueprint** and
   connect its repository. If the repository contains only the client project,
   set Blueprint Path to `render.yaml`. If using the combined repository, set
   Blueprint Path to `client/render.yaml` and add `rootDir: client` under the
   service in this file.
2. Provide the environment variables requested by the Blueprint. Set
   `VITE_BACKEND_API_URL` to the Render API URL followed by `/api/v1`, for
   example `https://service-market-api.onrender.com/api/v1`. Add the Firebase,
   Google Maps, and image-hosting values if those features are used.
3. After the site deploys, set the Render API's `CLIENT_URL` to the client
   service origin (for example `https://service-market-client.onrender.com`),
   without a trailing slash, then redeploy the API.

Vite embeds `VITE_*` values in the browser bundle. Do not put private
credentials in client variables; keep API secrets in the API service's
environment settings.

For local development, create `.env` from `.env.example`, set
`VITE_BACKEND_API_URL` to `http://localhost:3000/api/v1`, then run `npm install`
and `npm run dev` from the client project directory.
