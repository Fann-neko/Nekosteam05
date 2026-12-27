
const imported = require("../otakudesu-api-main/index.js");
const app = imported.default || imported;

module.exports = (req, res) => {
  if (typeof app === "function") {
    return app(req, res);
  }

  if (app && typeof app.handle === "function") {
    return app.handle(req, res);
  }

  return res.status(500).json({
    status: false,
    message: "Express app tidak berhasil dimuat"
  });
};
