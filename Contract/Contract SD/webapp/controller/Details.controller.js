sap.ui.define([
    "./BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox"
], (BaseController, JSONModel, MessageBox) => {
    "use strict";

    return BaseController.extend(
        "cic.sd.contract.webapp.controller.Details",
        {
            onInit() {
                this.getView().setModel(new JSONModel({
                    busy: false,
                    mode: "display",
                    editable: false
                }), "localJson");

                this.getOwnerComponent().getRouter().getRoute("RouteDetails").attachPatternMatched(this._onRouteMatched, this);
            },

            _onRouteMatched: function (oEvent) {
                this.contNo = oEvent.getParameter("arguments").contractNumber;
                this._bindJSONModel();
            },

            _bindJSONModel: function () {
                var oController = this;
                var oModel = this.getOwnerComponent().getModel();
                var oLocalModel = this.getView().getModel("localJson");

                this.getView().setBusy(true);
                oModel.read("/ContHeaderSet('" + this.contNo + "')", {
                    urlParameters: {
                        "$expand": [
                            "ContHeaderToDWPRDIVNav",
                            "ContHeaderToDWPNav",
                            "ContHeaderToVariationNav",
                            "ContHeaderToDeductionNav",
                            "ContHeaderToSocialInsuranceNav"
                        ].join(",")

                    },
                    success: function (oData) {

                        // keep the screen state: setData replaces everything in the model
                        oLocalModel.setData(Object.assign({}, oData, {
                            busy: false,
                            mode: "display",
                            editable: false
                        }));
                        oController.getView().setBusy(false);
                    },
                    error: function () {
                        oController.getView().setBusy(false);
                        MessageBox.error("Failed to load contract details.");
                    }
                });
            },


            onEditContract() {
                var oViewModel = this.getView().getModel("localJson");
                oViewModel.setProperty("/mode", "edit");
                oViewModel.setProperty("/editable", true);
            },

            //cancel the update: discard the changes and go back to display mode
            onCancelPress: function () {
                var oController = this;

                MessageBox.confirm(this.getResourceBundle().getText("cancelEditConfirm"), {
                    actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                    emphasizedAction: MessageBox.Action.YES,
                    onClose: function (sAction) {
                        if (sAction === MessageBox.Action.YES) {
                            // the note text is not bound to the model, so clear it here
                            oController.byId("contractNoteInput").setValue("");
                            // read the saved contract again, this also resets mode and editable
                            oController._bindJSONModel();
                        }
                    }
                });
            }


        }
    );
});