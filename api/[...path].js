const app = require("../otakudesu-api-main");

module.exports = (req, res) => {
  const originalUrl = req.url;

  if (!originalUrl.startsWith("/api/")) {
    req.url = "/api" + (
      originalUrl.startsWith("/")
        ? originalUrl
        : "/" + originalUrl
    );
  }

  return app(req, res);
};
