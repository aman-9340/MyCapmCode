const cds = require("@sap/cds");
const proxy = require("@sap/cds-odata-v2-adapter-proxy");

// Attach V2 adapter
cds.on("bootstrap", app => {
  app.use(proxy());
});

module.exports = cds.server; // Standard CAP entry point
