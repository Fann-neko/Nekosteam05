const app = require("../otakudesu-api-main");

module.exports = (req, res) => {
  req.url = "/api" + req.url;
  return app(req, res);
};
