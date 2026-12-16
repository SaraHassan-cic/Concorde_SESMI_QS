sap.ui.define(
    ["./BaseController", "sap/ui/model/json/JSONModel", "sap/m/MessageBox", "sap/ui/model/Filter",
        "sap/ui/model/FilterOperator"],
    (BaseController, JSONModel, MessageBox, Filter, FilterOperator) => {
        "use strict";

        return BaseController.extend("cic.sd.contract.webapp.controller.Create", {
            onInit() {
                this.getView().setModel(
                    new JSONModel({
                        quotationId: "",
                        busy: false,
                        saving: false,
                        mode: "create",
                        editable: true,
                    }),
                    "localJson",
                );

                this.getOwnerComponent()
                    .getRouter()
                    .getRoute("RouteCreate")
                    .attachPatternMatched(this._onRouteMatched, this);
            },

            _onRouteMatched(oEvent) {
                const sQuotationId = oEvent.getParameter("arguments").quotationId;

                this.getView()
                    .getModel("localJson")
                    .setProperty("/quotationId", sQuotationId);

                this._loadQuotation(sQuotationId);
            },
            _loadQuotation: function (sQuotationId) {

            },

            _buildContractPayload: function () {
                var oData = this.getView().getModel("localJson").getData();
                return {
                    // Header
                    Customer: oData.Customer || "",
                    DocType: oData.DocType || "",
                    Description: oData.Description || "",
                    Project: oData.project || "",
                    SalesOrganization: oData.salesOrganization || "",
                    DistributionChannel: oData.distributionChannel || "",
                    Division: oData.division || "",
                    Currency: oData.currency || "",

                    // Related tables
                    ContHeaderToDWPRDIVNav: oData.ContHeaderToDWPRDIVSet || [],

                    ContHeaderToDWPNav: oData.ContHeaderToDWPSet || [],

                    ContHeaderToVariationNav: oData.ContHeaderToVariationSet || [],

                    ContHeaderToDeductionNav: oData.ContHeaderToDeductionSet || [],

                    ContHeaderToSocialInsuranceNav:
                        oData.ContHeaderToSocialInsuranceSet || [],

                    ContHeaderToRetentionNav: oData.ContHeaderToRetentionSet || [],

                    ContHeaderToToleranceNav: oData.ContHeaderToToleranceSet || [],

                    // Empty until MOS data is connected
                    ContHeaderToMosNav: [],
                };
            },

            onSubmit: function () {
                var oView = this.getView();
                var oLocalModel = oView.getModel("localJson");
                var oModel = this.getOwnerComponent().getModel();

                // Prevent another submission while saving
                if (oLocalModel.getProperty("/saving")) {
                    return;
                }
                var oPayload = this._buildContractPayload();
                oLocalModel.setProperty("/saving", true);
                oView.setBusy(true);

                oModel.create("/ContHeaderSet", oPayload, {
                    success: function (oData) {
                        oLocalModel.setProperty("/saving", false);
                        oView.setBusy(false);

                        console.log("Create response:", oData);

                        MessageBox.success("Create request completed successfully.");
                    },

                    error: function (oError) {
                        oLocalModel.setProperty("/saving", false);
                        oView.setBusy(false);

                        console.error("Create failed:", oError);

                        var sMessage = "Failed to create contract.";

                        try {
                            var oResponse = JSON.parse(oError.responseText);
                            sMessage = oResponse.error.message.value || sMessage;
                        } catch (oParseError) {
                            // Keep the default message
                        }

                        MessageBox.error(sMessage);
                    },
                });
            },
            onExit() {
                this.getOwnerComponent()
                    .getRouter()
                    .getRoute("RouteCreate")
                    .detachPatternMatched(this._onRouteMatched, this);
            },
        });
    },
);
