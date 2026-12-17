sap.ui.define([
    "./BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/ui/core/format/DateFormat"
], (BaseController, JSONModel, MessageBox, DateFormat) => {
    "use strict";

    return BaseController.extend(
        "cic.sd.contract.webapp.controller.Details",
        {
            onInit() {
                this.getView().setModel(new JSONModel({
                    busy: false,
                    mode: "display",
                    editable: false,
                   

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
                            "ContHeaderToSocialInsuranceNav",
                            "ContHeaderToVatNav",
                            "ContHeaderToWthNav",
                            "ContHeaderToMosNav",
                            "ContHeaderToToleranceNav",
                            "ContHeaderToRetentionNav"
                        ].join(",")

                    },
                    success: function (oData) {

                        oLocalModel.setData(oController._mapContractData(oData));
                        oController.getView().setBusy(false);
                    },
                    error: function () {
                        oController.getView().setBusy(false);
                        MessageBox.error("Failed to load contract details.");
                    }
                });
            },

            _mapContractData: function (oData) {
                // the date pickers need text like 2026-12-31, but OData V2 returns Date objects
                // UTC: true keeps the same day that is saved in SAP
                var oDateFormat = DateFormat.getDateInstance({ pattern: "yyyy-MM-dd", UTC: true });
                var formatDate = function (vDate) {
                    return vDate instanceof Date ? oDateFormat.format(vDate) : vDate;
                };

                var Data = {
                    busy: false,
                    mode: "display",
                    editable: false
                };

                // Header
                Data.ContractNo = oData.ContractNo;
                Data.Status = oData.Status;
                Data.CompCode = oData.CompCode;
                Data.Customer = oData.Customer;
                Data.DocType = oData.DocType;
                Data.Description = oData.Description;
                Data.project = oData.Project;
                Data.salesOrganization = oData.SalesOrganization;
                Data.distributionChannel = oData.DistributionChannel;
                Data.division = oData.Division;
                Data.currency = oData.Currency;
                Data.salesdocument = oData.SalesDocument;
                Data.createdBy = oData.CreatedBy;
                Data.createdOn = formatDate(oData.CreatedOn);
                Data.signOffDate = formatDate(oData.SignOffDate);
                Data.validFrom = formatDate(oData.ValidFrom);
                Data.validTo = formatDate(oData.ValidTo);
                Data.lastChangedBy = oData.LastChangedBy;
                Data.lastChangedOn = formatDate(oData.LastChangedOn);
                Data.paymenttermscode = oData.PaymentTermsCode;
                Data.originalcontractvalue = oData.OriginalContractValue;

                // navigations
                Data.ContHeaderToDWPSet = oData.ContHeaderToDWPNav?.results || [];
                Data.ContHeaderToDWPRDIVSet = oData.ContHeaderToDWPRDIVNav?.results || [];
                Data.ContHeaderToVariationSet = oData.ContHeaderToVariationNav.results || [];
                Data.ContHeaderToDeductionSet = oData.ContHeaderToDeductionNav.results || [];
                Data.ContHeaderToSocialInsuranceSet = oData.ContHeaderToSocialInsuranceNav.results || [];
                Data.ContHeaderToVatSet = oData.ContHeaderToVatNav.results || [];
                Data.ContHeaderToWthSet = oData.ContHeaderToWthNav.results || [];
                Data.ContHeaderToMosSet = oData.ContHeaderToMosNav.results || [];
                Data.ContHeaderToRetentionSet = oData.ContHeaderToRetentionNav.results || [];
                Data.ContHeaderToToleranceSet = oData.ContHeaderToToleranceNav.results || [];

                return Data;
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