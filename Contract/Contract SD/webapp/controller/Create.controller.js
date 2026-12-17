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
                        // Down Payment
                        ContHeaderToDWPSet: [],

                        // Down Payment Request
                        ContHeaderToDWPRDIVSet: [],
                        originalcontractvalue: "1000000.00", // For testing only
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

            onExit() {
                this.getOwnerComponent()
                    .getRouter()
                    .getRoute("RouteCreate")
                    .detachPatternMatched(this._onRouteMatched, this);
            },
        });
    },
);
