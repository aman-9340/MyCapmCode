sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/QuickView",
    "sap/m/QuickViewGroup",
    "sap/m/QuickViewGroupElement",
    "sap/m/MessageToast"
], (Controller, QuickView, QuickViewGroup, QuickViewGroupElement, MessageToast) => {
    "use strict";

    return Controller.extend("project1.controller.Tableview", {

        onInit() {},

        onUserLinkPress: async function (oEvent) {
    const oCtx = oEvent.getSource().getBindingContext();
    const iUserId = oCtx.getProperty("userId");

    if (!iUserId) {
        sap.m.MessageToast.show("User ID not found");
        return;
    }

    const oModel = this.getView().getModel();

    try {
        
        const oBinding = oModel.bindContext(`/Users(${iUserId})`);
        await oBinding.requestObject(); 
        const oUser = oBinding.getBoundContext().getObject();

    
        const oQuickView = new QuickView({
            pages: [{
                pageId: "userDetailsPage",
                header: `${oUser.firstName} ${oUser.lastName}`,
                title: "User Details",
                description: oUser.CompanyName,
                groups: [
                    new QuickViewGroup({
                        heading: "Personal Info",
                        elements: [
                            new QuickViewGroupElement({ label: "First Name", value: oUser.firstName }),
                            new QuickViewGroupElement({ label: "Last Name", value: oUser.lastName }),
                            new QuickViewGroupElement({ label: "Address", value: oUser.address }),
                            new QuickViewGroupElement({ label: "City", value: oUser.city }),
                            new QuickViewGroupElement({ label: "Mobile No", value: oUser.MobileNo }),
                            new QuickViewGroupElement({ label: "Phone No", value: oUser.PhoneNo }),
                            new QuickViewGroupElement({ label: "Email", value: oUser.Email })
                        ]
                    }),
                    new QuickViewGroup({
                        heading: "Company Info",
                        elements: [
                            new QuickViewGroupElement({ label: "Company Name", value: oUser.CompanyName }),
                            new QuickViewGroupElement({ label: "Company Address", value: oUser.CompanyAddress })
                        ]
                    })
                ]
            }]
        });

        oQuickView.openBy(oEvent.getSource());
    } catch (err) {
        console.error(err);
        MessageToast.show("Failed to fetch user details.");
    }
}

    });
});
