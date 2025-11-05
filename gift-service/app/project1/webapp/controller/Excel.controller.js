sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel"
], function (Controller, MessageBox, MessageToast, JSONModel) {
    "use strict";

    return Controller.extend("project1.controller.Excel", {

        onInit: function () {
            const oModel = new JSONModel({
                items: [],
                hasFailedRecords: false
            });
            this.getView().setModel(oModel, "localModel");
        },

        onUpload: function (oEvent) {
            const oFile = oEvent.getParameter("files")[0];
            if (!oFile) {
                MessageBox.error("Please select an Excel file first.");
                return;
            }

            const reader = new FileReader();
              const that = this;

            reader.onload = function (e) {
                try {
                    const data = e.target.result;
                    const workbook = XLSX.read(data, { type: "binary" });
                    const sheetName = workbook.SheetNames[0];
                    const sheet = workbook.Sheets[sheetName];
                    const excelData = XLSX.utils.sheet_to_json(sheet, { defval: "" });

                    if (!excelData.length) {
                        MessageBox.error("Excel file is empty.");
                        return;
                    }

                    // Add placeholder for upload status and error
                    excelData.forEach(row => {
                        row.UploadStatus = "";
                        row.ErrorReason = "";
                    });

                    // ✅ Convert numeric Excel Dates & Times
                    excelData.forEach((row) => {
                        ["ZGVR_CRTD_DAT", "ZGVR_BUDAT", "ZGVR_CI_BUDAT"].forEach((field) => {
                            if (row[field] && !isNaN(row[field])) {
                                row[field] = that._excelSerialToDate(row[field]);
                            }
                        });
                        ["ZGVR_CRTD_TIM"].forEach((field) => {
                            if (row[field] && !isNaN(row[field]) && row[field] < 1) {
                                row[field] = that._excelFractionToTime(row[field]);
                            }
                        });
                    });

                    that.getView().getModel("localModel").setProperty("/items", excelData);
                    MessageToast.show("Excel data loaded successfully!");

                    MessageBox.confirm("Do you want to upload this data to HANA DB?", {
                        onClose: function (oAction) {
                            if (oAction === "OK") {
                                that._uploadToCAP(excelData);
                            }
                        }
                    });

                } catch (err) {
                    MessageBox.error("Error reading Excel: " + err.message);
                }
            };

            reader.onerror = function () {
                MessageBox.error("Could not read the Excel file.");
            };

            reader.readAsBinaryString(oFile);
        },
/**
 * 🔹 Upload JSON to CAP bulkUpload action & update Upload Status column
 */
_uploadToCAP: function (excelData) {
    const that = this;

    // 🧹 Clean UI-only fields before sending to CAP
    const cleanData = excelData.map(item => {
        const clone = { ...item };
        delete clone.UploadStatus;
        delete clone.ErrorReason;
        return clone;
    });

    // 🚀 Call CAP Service
    $.ajax({
        url: "/gvr/bulkUpload",
        method: "POST",
        contentType: "application/json",
        data: JSON.stringify({ data: cleanData }),

        success: function (response) {
            if (!response || !response.results) {
                MessageBox.error("Unexpected response from backend.");
                return;
            }

            const results = response.results;
            const oModel = that.getView().getModel("localModel");
            const items = oModel.getProperty("/items");

            // 🧩 Update UploadStatus & ErrorReason in UI model
            results.forEach((result) => {
                const match = items.find(
                    (row) => row.ZGVR_NO === result.ZGVR_NO && row.WERKS === result.WERKS
                );
                if (match) {
                    match.UploadStatus = result.status;
                    match.ErrorReason = result.reason || "";
                }
            });

            oModel.setProperty("/items", items);

            // 🟢 Build full message text for all records
            let detailedMsg = "";
            results.forEach((r) => {
                detailedMsg += `${r.ZGVR_NO || "N/A"} (${r.WERKS || "-"}) → ${r.status}`;
                if (r.status === "Failed" && r.reason) {
                    detailedMsg += ` — ${r.reason}`;
                }
                detailedMsg += "\n";
            });

            const summaryMsg =
                `✅ ${response.successCount} record(s) uploaded successfully.\n` +
                `❌ ${response.failedCount} record(s) failed.\n\n` +
                `📋 Detailed Results:\n${detailedMsg}`;

            // 🪟 Show full summary in MessageBox
            MessageBox.information(summaryMsg, {
                title: "Upload Summary",
                styleClass: "sapUiSizeCompact"
            });

            // 📥 Enable Download Failed Button if any failure
            const hasFailed = results.some((r) => r.status === "Failed");
            oModel.setProperty("/hasFailedRecords", hasFailed);

            if (hasFailed) {
                // Store full failed records (with all original columns + status)
                const failedRecords = items.filter(item => item.UploadStatus === "Failed");
                oModel.setProperty("/failedRecords", failedRecords);
            }

            MessageToast.show("Upload process completed!");
        },

        error: function (xhr) {
            let msg = xhr.responseText || xhr.statusText;
            MessageBox.error("Upload failed: " + msg);
        }
    });
},



 
/**
 * 🔹 Download Failed Records as Excel (Full Data)
 */
onDownloadFailed: function () {
    const oModel = this.getView().getModel("localModel");
    const failedRecords = oModel.getProperty("/failedRecords") || [];

    if (!failedRecords.length) {
        MessageToast.show("No failed records to download.");
        return;
    }

    // Convert JSON → Excel worksheet (all columns)
    const ws = XLSX.utils.json_to_sheet(failedRecords);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Failed_Records");

    // Trigger Excel download
    XLSX.writeFile(wb, "Failed_Records.xlsx");
    MessageToast.show("Failed records downloaded successfully!");
},


        // 🧮 Convert Excel serial date (e.g. 45963 → YYYY-MM-DD)
        _excelSerialToDate: function (serial) {
            if (!serial || isNaN(serial)) return null;
            const utcDays = Math.floor(serial - 25569);
            const utcValue = utcDays * 86400;
            const dateInfo = new Date(utcValue * 1000);
            return dateInfo.toISOString().split("T")[0];
        },

        // ⏱ Convert Excel time fraction (e.g. 0.6041667 → HH:mm:ss)
        _excelFractionToTime: function (fraction) {
            const totalSeconds = Math.round(86400 * fraction);
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;
            const pad = n => String(n).padStart(2, "0");
            return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
        },

        // 🧠 Formatter for Upload Status Column
        formatStatusText: function (status, reason) {
            if (status === "Successful") return "✅ Successfully Uploaded";
            if (status === "Failed") return `❌ Failed - ${reason || "Unknown Error"}`;
            return "";
        }
    });
});
