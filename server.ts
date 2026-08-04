console.log("Nova Server: server.ts file loading...");
import express from "express";
import { createServer as createViteServer } from "vite";
import { google } from "googleapis";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
// Removed Clerk imports

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log("Nova Server: Initializing...");
  const app = express();
  const PORT = 3000;
  const isProduction = process.env.NODE_ENV === "production";

  // Trust proxy is essential for correct protocol/host detection in Cloud Run
  app.set('trust proxy', true);

  // Initialize Vite in development mode
  let vite: any;
  if (!isProduction) {
    console.log("Nova Server: Creating Vite dev server...");
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
      configFile: path.resolve(__dirname, "vite.config.ts"),
    });
    app.set('vite', vite);
  }

  // Request logging middleware
  app.use((req, res, next) => {
    // Skip verbose logs for static code assets in dev
    if (!req.url.startsWith('/api') && !req.url.includes('/auth/')) {
      return next();
    }
    const origin = req.headers.origin || 'No Origin';
    const referer = req.headers.referer || 'No Referer';
    const userAgent = req.headers['user-agent'] || 'Unknown UA';
    console.log(`[Nova Request] ${req.method} ${req.url} | Origin: ${origin} | Referer: ${referer} | UA: ${userAgent}`);
    if (req.url.includes('/auth/')) {
      console.log("[Nova Auth] Request Headers:", JSON.stringify(req.headers, null, 2));
    }
    next();
  });

  app.use(express.json());
  app.use(cookieParser());
  
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Nova Server is running", mode: isProduction ? "production" : "development" });
  });
  
  // --- SPA ROUTE HANDLER ---
  const serveIndex = async (req: any, res: any, next: any) => {
    try {
      const url = req.originalUrl;
      const templatePath = path.resolve(__dirname, isProduction ? "dist/index.html" : "index.html");
      
      console.log(`Nova Server: Serving index for ${url} (Mode: ${isProduction ? "prod" : "dev"}, Path: ${templatePath})`);

      if (!isProduction && vite) {
        if (fs.existsSync(templatePath)) {
          let template = fs.readFileSync(templatePath, "utf-8");
          template = await vite.transformIndexHtml(url, template);
          return res.status(200).set({ "Content-Type": "text/html" }).end(template);
        }
      }
      
      if (fs.existsSync(templatePath)) {
        return res.sendFile(templatePath);
      }
      
      // Fallback for dev if index.html is missing or vite not ready
      if (!isProduction) {
        return res.status(200).send(`
          <html>
            <head><title>Nova Loading...</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
            <body style="background: #020617; color: white; display: flex; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif;">
              <div style="text-align: center;">
                <div style="width: 40px; height: 40px; border: 4px solid #3b82f6; border-top-color: transparent; border-radius: 50%; animate: spin 1s linear infinite; margin: 0 auto 20px;"></div>
                <p>Nova is initializing...</p>
                <script>setTimeout(() => window.location.reload(), 2000);</script>
                <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
              </div>
            </body>
          </html>
        `);
      }

      console.error(`Nova Server: Index file not found at ${templatePath}`);
      next();
    } catch (e) {
      console.error(`Nova Server: Error in serveIndex for ${req.url}:`, e);
      next(e);
    }
  };

  // Explicitly handle auth routes to prevent 404s on mobile
  app.get("/auth/supabase/callback", serveIndex);
  app.get("/auth/supabase/login", serveIndex);
  app.get("/auth/google/callback", serveIndex); // Also handle google callback if needed as SPA

  // --- GOOGLE OAUTH ROUTES ---
  const getGoogleOAuthClient = (req: express.Request) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    // Determine canonical host and protocol
    let origin = process.env.APP_URL;
    if (!origin) {
      const host = req.get('x-forwarded-host') || req.get('host') || req.hostname;
      const proto = req.get('x-forwarded-proto') || 'https';
      origin = `${proto}://${host}`;
    }
    origin = origin.replace(/\/$/, '');

    const redirectUri = `${origin}/api/auth/google/callback`;
    
    console.log(`Nova Server: Detected Redirect URI: ${redirectUri}`);

    if (!clientId || !clientSecret) {
      if (!clientId) console.error("Nova Server: GOOGLE_CLIENT_ID is missing!");
      if (!clientSecret) console.error("Nova Server: GOOGLE_CLIENT_SECRET is missing!");
      return null;
    }
    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  };

  app.get("/api/auth/google/url", (req, res) => {
    console.log(`Nova Server: HIT /api/auth/google/url | Request IP: ${req.ip}`);
    try {
      const oauth2Client = getGoogleOAuthClient(req);
      if (!oauth2Client) {
        return res.status(500).json({ 
          error: "Google OAuth credentials not configured. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to environment variables.", 
          code: "MISSING_OAUTH_CREDENTIALS" 
        });
      }

      const scopes = [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile'
      ];

      const url = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
        prompt: 'consent'
      });

      res.json({ url });
    } catch (error: any) {
      console.error("Nova Server: Error generating Google Auth URL:", error);
      res.status(500).json({ error: "Failed to generate security handshake URL. Please check server logs.", details: error.message });
    }
  });

  app.get("/api/auth/google/callback", async (req, res) => {
    const { code } = req.query;
    const oauth2Client = getGoogleOAuthClient(req);

    if (!oauth2Client) {
      return res.status(500).send("OAuth Client not configured");
    }

    try {
      const { tokens } = await oauth2Client.getToken(code as string);
      console.log("Nova Server: Google Auth tokens received.");
      
      // Store tokens in a secure cookie
      res.cookie('google_tokens', JSON.stringify(tokens), {
        httpOnly: true,
        secure: true,
        sameSite: 'none',
        path: '/',
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
      });

      // Redirect back to the app with a success trigger
      res.send(`
        <script>
          window.opener.postMessage({ type: 'GOOGLE_AUTH_SUCCESS' }, '*');
          window.close();
        </script>
      `);
    } catch (error) {
      console.error("Nova Server: Google Auth Callback Error:", error);
      res.status(500).send("Authentication failed. Please try again.");
    }
  });

  app.get("/api/auth/google/logout", (req, res) => {
    res.clearCookie('google_tokens', { path: '/' });
    res.json({ success: true });
  });

  app.get("/api/auth/google/config", (req, res) => {
    let origin = process.env.APP_URL;
    if (!origin) {
      const host = req.get('x-forwarded-host') || req.get('host') || req.hostname;
      const proto = req.get('x-forwarded-proto') || 'https';
      origin = `${proto}://${host}`;
    }
    origin = origin.replace(/\/$/, '');
    const redirectUri = `${origin}/api/auth/google/callback`;

    res.json({
        clientId: process.env.GOOGLE_CLIENT_ID ? "SET (ends with ..." + process.env.GOOGLE_CLIENT_ID.slice(-5) + ")" : "MISSING",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ? "SET" : "MISSING",
        detectedHostname: req.hostname,
        detectedHostHeader: req.get('host'),
        forwardedHost: req.get('x-forwarded-host'),
        forwardedProto: req.get('x-forwarded-proto'),
        generatedRedirectUri: redirectUri,
        mode: process.env.NODE_ENV || "development"
    });
  });

  app.get("/api/calendar/events", async (req, res) => {
    const tokens = req.cookies.google_tokens;
    if (!tokens) {
      return res.status(401).json({ error: "No Google account connected", code: "NOT_CONNECTED" });
    }

    const oauth2Client = getGoogleOAuthClient(req);
    if (!oauth2Client) {
      return res.status(500).json({ error: "Google OAuth not configured" });
    }

    try {
      oauth2Client.setCredentials(JSON.parse(tokens));
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      
      const response = await calendar.events.list({
        calendarId: 'primary',
        timeMin: new Date().toISOString(),
        maxResults: 20,
        singleEvents: true,
        orderBy: 'startTime',
      });

      res.json(response.data.items || []);
    } catch (error: any) {
      console.error("Nova Server: Google Calendar List Error:", error);
      if (error.code === 401) {
        res.clearCookie('google_tokens');
        return res.status(401).json({ error: "Google session expired. Please reconnect.", code: "SESSION_EXPIRED" });
      }
      res.status(500).json({ error: "Failed to fetch calendar events" });
    }
  });

  // --- VITE MIDDLEWARE ---
  if (!isProduction && vite) {
    app.use(vite.middlewares);

    app.get("*all", async (req, res, next) => {
      const url = req.originalUrl;
      console.log(`Nova Server: SPA Fallback triggered for URL: ${url}`);
      try {
        const templatePath = path.resolve(__dirname, "index.html");
        let template = fs.readFileSync(templatePath, "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        console.error(`Nova Server: SPA Fallback Error for ${url}:`, e);
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else if (isProduction) {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nova Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
