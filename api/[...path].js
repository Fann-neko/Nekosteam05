// Vercel catch-all adapter. Normalize both /api/foo and stripped /foo paths
// before passing the request to the bundled Express API.
const app = require("../otakudesu-api-main");
app.use((req, res, next) => {
  if (req.url !== "/" && !req.url.startsWith("/api/")) {
    req.url = "/api" + (req.url.startsWith("/") ? req.url : "/" + req.url);
  }
  next();
});
module.exports = app;
