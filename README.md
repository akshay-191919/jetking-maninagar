# Jetking Maninagar – Next.js

## Requirements
- Node.js 20.9 or newer
- npm

## Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Production
```bash
npm run build
npm start
```

## Lead API
The enquiry form posts to `/api/register`. Configure and test CRM/LMS connectivity before production launch. The route forwards the original fields to the existing CRM and LMS endpoints.

## Notes
- Existing HTML content and styling are retained via server-rendered markup.
- Existing interactions are loaded from `public/assets/js/logic.js`.
- Existing image/font assets remain under `public/assets`.
- Thank-you page route: `/thank-you`.
- GTM container retained: GTM-NS3S5GL.
