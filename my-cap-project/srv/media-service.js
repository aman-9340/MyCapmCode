const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {
  const { UploadSet } = this.entities;

  this.on('CREATE', UploadSet, async (req) => {
    const data = req.data;
    // Basic validation
    if (!data.Name || !data.Age) {
      return req.reject(400, 'Name and Age are required.');
    }
    // Optional: block "null" textual values
    for (const k of ['Name','Age','Job','Address']) {
      const v = data[k];
      if (v === null || v === undefined) {
        return req.reject(400, `${k} cannot be null or empty.`);
      }
      if (typeof v === 'string' && v.trim().toLowerCase() === 'null') {
        return req.reject(400, `${k} must not contain the text "null".`);
      }
      if (typeof v === 'string' && v.trim() === '') {
        return req.reject(400, `${k} cannot be empty.`);
      }
    }

    // Persist using CDS built-in persistence (sqlite in dev)
    const tx = cds.transaction(req);
    const inserted = await tx.run( INSERT.into(UploadSet).entries(data) );
    return inserted; // OData will return created entry
  });
});
