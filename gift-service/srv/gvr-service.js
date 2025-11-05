const cds = require("@sap/cds");

module.exports = cds.service.impl(async function () {
  const { ZMMT_GVR_HDR, ZMMT_PLANT_DETAILS } = this.entities;

  this.on("bulkUpload", async (req) => {
    const data = req.data.data;

    // 🧩 1️⃣ Input Validation
    if (!Array.isArray(data) || data.length === 0) {
      return req.error(400, "No data provided for upload");
    }

    try {
      const results = [];

      // 🧩 2️⃣ Fetch Valid Plants
      const plantList = await SELECT.from(ZMMT_PLANT_DETAILS).columns("WERKS");
      const validPlants = plantList.map(p => p.WERKS);

      // 🧩 3️⃣ Process Each Row
      for (const [index, item] of data.entries()) {
        const rowNum = index + 1;

        const mandatoryFields = [
          "ZGVR_NO", "WERKS", "ZGVR_TYP", "ZGVR_CRTD_BY", "ZGVR_CUST_TYP",
          "ZGVR_EMPLY_ID_NAM", "ZGVR_CUST_MOBL_NO", "ZGVR_CSE_USR_NAM",
          "ZGVR_MBLNR", "ZGVR_MJAHR", "ZGVR_BUDAT", "ZGVR_CI_MBLNR",
          "ZGVR_CI_MJAHR", "ZGVR_CI_BUDAT", "ZGVR_CUST_OTP",
          "ZGVR_CMT", "ZGVR_CAMPAIGN", "WAERS", "ZGVR_NO_RT"
        ];

        // --- Missing Field Check ---
        const missing = mandatoryFields.filter(f => !item[f] && item[f] !== 0);
        if (missing.length > 0) {
          results.push({
            row: rowNum,
            WERKS: item.WERKS || "N/A",
            ZGVR_NO: item.ZGVR_NO || "N/A",
            status: "Failed",
            reason: `Missing mandatory fields: ${missing.join(", ")}`
          });
          continue;
        }

        // --- Plant Validation ---
        if (!validPlants.includes(item.WERKS)) {
          results.push({
            row: rowNum,
            WERKS: item.WERKS,
            ZGVR_NO: item.ZGVR_NO,
            status: "Failed",
            reason: `WERKS '${item.WERKS}' not found in Plant Details`
          });
          continue;
        }

        // --- Date Conversion ---
        const parseDate = (val) => {
          if (!val) return null;
          if (!isNaN(val)) {
            const utcDays = Math.floor(val - 25569);
            const utcValue = utcDays * 86400;
            const dateInfo = new Date(utcValue * 1000);
            return dateInfo.toISOString().split("T")[0];
          }
          return val.toString().split("T")[0];
        };

        item.ZGVR_BUDAT = parseDate(item.ZGVR_BUDAT);
        item.ZGVR_CI_BUDAT = parseDate(item.ZGVR_CI_BUDAT);

        // --- Logical Date Validation ---
        const budat = new Date(item.ZGVR_BUDAT);
        const ciBudat = new Date(item.ZGVR_CI_BUDAT);
        if (budat >= ciBudat) {
          results.push({
            row: rowNum,
            WERKS: item.WERKS,
            ZGVR_NO: item.ZGVR_NO,
            status: "Failed",
            reason: `Invalid date range: BUDAT (${item.ZGVR_BUDAT}) >= CI_BUDAT (${item.ZGVR_CI_BUDAT})`
          });
          continue;
        }

        // --- Time Conversion ---
        if (item.ZGVR_CRTD_TIM && !isNaN(item.ZGVR_CRTD_TIM)) {
          const timeInSeconds = 86400 * parseFloat(item.ZGVR_CRTD_TIM);
          const date = new Date(timeInSeconds * 1000);
          item.ZGVR_CRTD_TIM = date.toISOString().substr(11, 8);
        }

        // --- Database Insert ---
        try {
          await INSERT.into(ZMMT_GVR_HDR).entries(item);
          results.push({
            row: rowNum,
            WERKS: item.WERKS,
            ZGVR_NO: item.ZGVR_NO,
            status: "Successful"
          });
        } catch (err) {
          results.push({
            row: rowNum,
            WERKS: item.WERKS,
            ZGVR_NO: item.ZGVR_NO,
            status: "Failed",
            reason: err.message
          });
        }
      }

      // 🧩 4️⃣ Final Summary
      const successCount = results.filter(r => r.status === "Successful").length;
      const failedCount = results.filter(r => r.status === "Failed").length;

      // 🧩 5️⃣ Return Response
      return {
        successCount,
        failedCount,
        results
      };

    } catch (err) {
      console.error("Bulk upload error:", err);
      req.error(500, `Server error: ${err.message}`);
    }
  });
});
