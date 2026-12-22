sap.ui.define([
    "./BaseController",
    "sap/ui/model/json/JSONModel"
], function (BaseController, JSONModel) {
    "use strict";

    return BaseController.extend("cic.org.quantitysurvey.controller.Details", {

        onInit: function () {
            this.getView().setModel(new JSONModel({
                poNumber: "",
                isEditable: false,
                divisionFilter: "",
                serviceDesc: "",
                showUpdatedServices: false
            }), "details");
            this.getRoute("RouteDetails").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            var oDetails = this.getView().getModel("details");
            oDetails.setProperty("/poNumber", oEvent.getParameter("arguments").poNumber);
            oDetails.setProperty("/isEditable", false);
        },

        onEdit: function () {
            var oQsModel = this.getView().getModel("qsData");
            var aItems = this.getView().getModel("qsData").getProperty("/BoqItemSet");
            this._aBoqBackup = JSON.parse(JSON.stringify(aItems));
            this.getView().getModel("details").setProperty("/isEditable", true);
        },
        onCancelEdit: function () {
            if (this._aBoqBackup) {
                this.getView().getModel("qsData")
                    .setProperty("/BoqItemSet", this._aBoqBackup);
                this._aBoqBackup = null;
            }
            this.getView().getModel("details").setProperty("/isEditable", false);
        },
        onToggleHeader: function (oEvent) {
            var oGrid = this.byId("headerGrid");
            var bShow = !oGrid.getVisible();
            var oBundle = this.getView().getModel("i18n").getResourceBundle();

            oGrid.setVisible(bShow);
            oEvent.getSource()
                .setText(oBundle.getText(bShow ? "HideFilterBar" : "ShowFilterBar"))
                .setIcon(bShow ? "sap-icon://slim-arrow-up" : "sap-icon://slim-arrow-down");
        },
        onHistoryPress: async function (oEvent) {
            // Get selected BOQ item
            var oContext = oEvent.getSource()
                .getBindingContext("qsData");
            var oItem = oContext.getObject();
            // Load fragment only once
            if (!this._oHistoryDialog) {
                this._oHistoryDialog = await this.loadFragment({
                    name: "cic.org.quantitysurvey.view.Fragments.History"
                });
            }
            // Open dialog
            this._oHistoryDialog.open();
            // Later: load history for oItem
            console.log(oItem);
        },
        onCloseHistory: function () {
            this._oHistoryDialog.close();
        },
    });
});
