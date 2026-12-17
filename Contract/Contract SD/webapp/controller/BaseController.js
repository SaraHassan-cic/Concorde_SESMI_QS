sap.ui.define(
    [
        "sap/ui/core/mvc/Controller",
        "sap/ui/model/Filter",
        "sap/ui/model/FilterOperator",
        "sap/ui/model/json/JSONModel",
        "sap/ui/core/BusyIndicator",
        "sap/m/MessageBox",
        "sap/m/StandardListItem",
        "sap/m/MessageToast",
    ],
    function (
        Controller,
        Filter,
        FilterOperator,
        JSONModel,
        BusyIndicator,
        MessageBox,
        StandardListItem,
        MessageToast,
    ) {
        "use strict";

        return Controller.extend(
            "cic.sd.contract.webapp.controller.BaseController",
            {
                getModel: function (sName) {
                    return this.getView().getModel(sName);
                },

                getResourceBundle: function () {
                    return this.getView().getModel("i18n").getResourceBundle();
                },

                handleErrorMessageBox: function (sMessage) {
                    MessageBox.error(sMessage);
                },

                //*******************************ValueHelp Dialog**************************************** */

                //open the value help dialog of the pressed filter field
                onValueHelpPress: function (oEvent) {
                    var oController = this,
                        oFilters = [],
                        sPath = "/ValueHelpSet",
                        oDialog,
                        sControlId;

                    oController._valueHelpControl = oEvent.getSource();
                    sControlId = oController._valueHelpControl.getId();

                    if (oController._valueHelpDialog) {
                        oController._valueHelpDialog.destroy();
                        oController._valueHelpDialog = null;
                    }
                    oController._valueHelpDialog = sap.ui.xmlfragment(
                        oController.getView().getId(),
                        "cic.sd.contract.webapp.view.fragments.common.FilterValueHelp",
                        oController,
                    );
                    oController.getView().addDependent(oController._valueHelpDialog);
                    oDialog = oController._valueHelpDialog;

                    // ValueHelpType must match the CASE names in ABAP method GET_VALUE_HELP (case-sensitive)
                    if (
                        sControlId.lastIndexOf("customerInput") > -1 ||
                        sControlId.lastIndexOf("quotationFilterCustomerInput") > -1
                    ) {
                        oFilters.push(new Filter("ValueHelpType", "EQ", "customer"));
                    }
                    if (sControlId.lastIndexOf("contractNumberInput") > -1) {
                        oFilters.push(new Filter("ValueHelpType", "EQ", "contract"));
                    }
                    if (sControlId.lastIndexOf("contractTypeInput") > -1) {
                        oFilters.push(new Filter("ValueHelpType", "EQ", "CTYPE"));
                    }
                    if (
                        sControlId.lastIndexOf("salesOrganizationInput") > -1 ||
                        sControlId.lastIndexOf("quotationFilterSalesOrganizationInput") > -1
                    ) {
                        oFilters.push(new Filter("ValueHelpType", "EQ", "SalesOrg"));
                        oFilters.push(new Filter("SelectionParameter2", "EQ", "CONS"));
                    }
                    if (
                        sControlId.lastIndexOf("distributionChannelInput") > -1 ||
                        sControlId.lastIndexOf("quotationFilterDistributionChannelInput") >
                        -1
                    ) {
                        oFilters.push(new Filter("ValueHelpType", "EQ", "DisChannel"));
                        oFilters.push(new Filter("SelectionParameter2", "EQ", "CONS"));
                    }
                    if (
                        sControlId.lastIndexOf("divisionInput") > -1 ||
                        sControlId.lastIndexOf("quotationFilterDivisionInput") > -1
                    ) {
                        oFilters.push(new Filter("ValueHelpType", "EQ", "Division"));
                        oFilters.push(new Filter("SelectionParameter2", "EQ", "CONS"));
                    }

                    oController
                        ._read(sPath, oFilters)
                        .then(function (aData) {
                            // another value help was opened while this one was loading
                            if (oDialog !== oController._valueHelpDialog) {
                                return;
                            }
                            oDialog.setModel(new JSONModel({ ValueHelpSet: aData }));
                            oDialog.bindAggregation("items", {
                                path: "/ValueHelpSet",
                                template: new StandardListItem({
                                    title: "{IdNumber}",
                                    description: "{IdText}",
                                    info: "{SelectionParameter2}",
                                    type: "Active",
                                }),
                            });
                            oDialog.open();
                        })
                        .catch(function (oError) {
                            MessageBox.error(
                                oController
                                    .getOwnerComponent()
                                    .getModel("i18n")
                                    .getResourceBundle()
                                    .getText("filterValueHelpError") +
                                " " +
                                oError.message,
                            );
                        });
                },

                //read an entity set from the OData service, returns a promise with the results
                _read: function (sPath, aFilters) {
                    var oModel = this.getOwnerComponent().getModel();

                    return new Promise(function (resolve, reject) {
                        oModel.read(sPath, {
                            filters: aFilters,
                            success: function (oData) {
                                resolve(oData.results);
                            },
                            error: reject,
                        });
                    });
                },

                //search in the loaded items by key or text
                handleValueHelpSearch: function (oEvent) {
                    var sValue = oEvent.getParameter("value");
                    var oBinding = oEvent.getSource().getBinding("items");

                    if (!sValue) {
                        oBinding.filter([]);
                    } else {
                        oBinding.filter([
                            new Filter({
                                filters: [
                                    new Filter("IdText", FilterOperator.Contains, sValue),
                                    new Filter("IdNumber", FilterOperator.Contains, sValue),
                                ],
                                and: false,
                            }),
                        ]);
                    }
                },

                //put the selected key in the pressed filter field
                handleValueHelpClose: function (oEvent) {
                    var oSelectedItem = oEvent.getParameter("selectedItem");

                    if (oSelectedItem && this._valueHelpControl) {
                        this._valueHelpControl.setValue(oSelectedItem.getTitle());
                    }
                },

                //********************************************************** */

                ///////////Variation Order////////////
                onAddItemVA: function (oEvent) {
                    var dataModel = this.getView().getModel("localJson");
                    var sTarget = oEvent.getSource().data("target"),
                        itemsPath = "",
                        newObject = {};

                    var aItems = dataModel.getProperty("/ContHeaderToVariationSet") || [];

                    var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({
                        pattern: "yyyy-MM-dd",
                    });

                    if (sTarget === "VARIATION") {
                        var bHasCreatedVariation = aItems.some(function (oItem) {
                            return (
                                (oItem.OrderType === "V" && oItem.Status === "Created") ||
                                (oItem.OrderType === "A" && oItem.Status === "Created")
                            );
                        });

                        if (bHasCreatedVariation) {
                            sap.m.MessageToast.show("Cannot add.");
                            return;
                        }

                        itemsPath = "/ContHeaderToVariationSet";

                        var maxOrderNo = 0;
                        if (aItems.length > 0) {
                            aItems.forEach(function (oItem) {
                                if (Number(oItem.UserOrder) > maxOrderNo && oItem.OrderType == "V") {
                                    maxOrderNo = Number(oItem.UserOrder);
                                }
                            });
                        }
                        var nextOrderNo = maxOrderNo + 1;

                        newObject = {
                            UserOrder: nextOrderNo,
                            OrderType: "V",
                            ChangeAmount: "0.00",
                            OrderDate: new Date(),
                            // monthno: "01",
                            Status: "Created",
                            // wfstatus: "",
                            VirtualFlg: "A",
                        };
                    } else if (sTarget === "ADDENDUM") {
                        var bHasCreatedAddendum = aItems.some(function (oItem) {
                            return (
                                (oItem.OrderType === "V" && oItem.Status === "Created") ||
                                (oItem.OrderType === "A" && oItem.Status === "Created")
                            );
                        });

                        if (bHasCreatedAddendum) {
                            sap.m.MessageToast.show("Cannot add.");
                            return;
                        }

                        itemsPath = "/ContHeaderToVariationSet";

                        var maxOrderNo = 0;
                        if (aItems.length > 0) {
                            aItems.forEach(function (oItem) {
                                if (Number(oItem.UserOrder) > maxOrderNo && oItem.OrderType == "A") {
                                    maxOrderNo = Number(oItem.UserOrder);
                                }
                            });
                        }
                        var nextOrderNo = maxOrderNo + 1;

                        newObject = {
                            UserOrder: nextOrderNo,
                            OrderType: "A",
                            ChangeAmount: "0.00",
                            OrderDate: new Date(),
                            // monthno: "01",
                            Status: "Created",
                            // wfstatus: "",
                            VirtualFlg: "A",
                        };
                    }

                    var aEntitySet = dataModel.getProperty(itemsPath) || [];

                    aEntitySet.push(newObject);
                    dataModel.setProperty(itemsPath, aEntitySet);
                },

                ////////Applied Tax//////////////
                onTaxChange: function (oEvent) {
                    var dataModel = this.getModel("localJson"),
                        //   TaxPercent = oEvent.getSource().getSelectedItem().getProperty("additionalText"),
                        itemsPath = oEvent
                            .getSource()
                            .getParent()
                            .getParent()
                            .getBinding("items").sPath;
                    var oComboBox = oEvent.getSource();
                    var oSelectedItem = oComboBox.getSelectedItem();
                    if (!oSelectedItem) {
                        return;
                    }
                    // Now additionalText works cleanly
                    var sAdditionalText = oSelectedItem.getAdditionalText(),
                        TaxCode = oSelectedItem.getKey();

                    this.TaxPercent = parseFloat(sAdditionalText) || "0.00";

                    var sPath = oEvent
                        .getSource()
                        .getBindingContext("localJson")
                        .getPath(),
                        sObject = dataModel.getProperty(sPath);
                    if (itemsPath === "/ContHeaderToVatSet") {
                        sObject.TaxPerc = this.TaxPercent;
                        sObject.TaxCode = TaxCode;
                    } else if (itemsPath === "/ContHeaderToWthSet") {
                        sObject.WthPerc = this.TaxPercent;
                        sObject.WthCode = TaxCode;
                    }

                    dataModel.setProperty(sPath, sObject);
                    dataModel.refresh();
                },

                ////////////////    DownPayment             ///////////////
                //1) Open DownPayment Dialoge
                onOpenDownPayment: function (oEvent) {
                    var oController = this,
                        sTarget = oEvent.getSource().data("target");

                    if (oController._addDownPaymenDialog) {
                        oController._addDownPaymenDialog.destroy();
                        oController._addDownPaymenDialog = null;
                    }
                    if (!oController._addDownPaymenDialog) {
                        oController._addDownPaymenDialog = sap.ui.xmlfragment(
                            oController.getView().getId(),
                            "cic.sd.contract.webapp.view.fragments.contract.dialogs.AddDownPayment",
                            oController,
                        );
                        oController
                            .getView()
                            .addDependent(oController._addDownPaymenDialog);
                    }
                    oController._addDownPaymenDialog.open();

                    if (sTarget === "createDP") {
                        oController.totalamount = oController
                            .getView()
                            .getModel("localJson")
                            .getProperty("/originalcontractvalue");
                        var comboBox = oController.byId("idSelectDPType");
                        var removeItemOne = comboBox.getItemByKey("ADD");
                        var removeItemTwo = comboBox.getItemByKey("VAR");
                        comboBox.removeItem(removeItemOne);
                        comboBox.removeItem(removeItemTwo);
                    }
                },
                handleCloseFragments: function (oEvent) {
                    if (this._addDownPaymenDialog) {
                        this._addDownPaymenDialog.close();
                        this._addDownPaymenDialog.destroy();
                        this._addDownPaymenDialog = null;
                    }

                    if (this._selectDPRCreateDialog) {
                        this._selectDPRCreateDialog.close();
                        this._selectDPRCreateDialog.destroy();
                        this._selectDPRCreateDialog = null;
                    }
                },
                //////////// 2) Calculate Amount Dp/////////////////
                onCalculateAmountDP: function (oEvent) {
                    var oController = this,
                        Perc = oController.getView().byId("idInputPercentage").getValue();

                    if (parseFloat(Perc) > 100 || parseFloat(Perc) <= 0) {
                        sap.m.MessageToast.show(
                            this.getView()
                                .getModel("i18n")
                                .getResourceBundle()
                                .getText("Invalidpercent"),
                        );

                        oController.getView().byId("idInputPercentage").setValue("");
                        oController
                            .getView()
                            .byId("idInputPercentage")
                            .setValueState("Error");
                        oController.getView().byId("idAddDownPayment").setEnabled(false);
                        // oRowData.Validated = false;
                    } else {
                        var Amount = parseFloat((Perc * oController.totalamount) / 100);
                        oController
                            .getView()
                            .byId("idInputPercentage")
                            .setValueState("None");
                        oController.getView().byId("idInputAmount").setValueState("None");
                        oController
                            .getView()
                            .byId("idInputAmount")
                            .setValue(Amount.toFixed(2));
                        oController.getView().byId("idAddDownPayment").setEnabled(true);

                        // oRowData.Validated = true;
                    }

                    if (this.byId("idSelectDPType").getSelectedKey() == "MN") {
                    } else if (this.byId("idSelectDPType").getSelectedKey() == "ADD") {
                    } else if (this.byId("idSelectDPType").getSelectedKey() == "VAR") {
                    }
                },

                //----------3) ADD Downpayment-------------------
                onAddDownPayment: function (oEvent) {
                    var oController = this,
                        sTarget = oEvent.getSource().data("target"),
                        ContHeaderToDWPSet =
                            oController
                                .getView()
                                .getModel("localJson")
                                .getProperty("/ContHeaderToDWPSet") || [];

                    var dataModel = this.getView().getModel("localJson"),
                        newObject = {},
                        canContinue = true;
                    //  totalamount = '' ;
                    /* if (sTarget === 'createDP') {
                           oController.totalamount = oController.getView().getModel("localJson").getProperty("/originalcontractvalue");
                       }*/

                    var inputs = [
                        this.getView().byId("idSelectDPType"),
                        this.getView().byId("idInputDate"),
                        this.getView().byId("idInputPercentage"),
                    ];
                    inputs.forEach(function (oInput) {
                        oInput.setValueState("None");
                        if (
                            oInput.getValue() === "" ||
                            oInput.getValue() === undefined ||
                            oInput.getValue() === null
                        ) {
                            canContinue = false;
                            oInput.setValueState("Error");
                        }
                    });

                    if (!canContinue) {
                        sap.m.MessageToast.show(
                            this.getView()
                                .getModel("i18n")
                                .getResourceBundle()
                                .getText("Msg_Mandatory"),
                        );
                        return;
                    }

                    newObject = {
                        ContractNo: "",
                        Category: this.byId("idSelectDPType").getSelectedKey(),
                        CategoryDesc: this.byId("idSelectDPType")
                            .getSelectedItem()
                            .getText(),
                        Perc: "0.00",
                        Flg: "A",
                        Status: "CREATED",
                        TotalAmount: oController.TotalAmount,
                        Amount: this.byId("idInputAmount").getValue(),
                        MaxPerc: this.byId("idInputPercentage").getValue(),
                        DpDate: this.byId("idInputDate").getDateValue(),
                        Variation: "0.0",
                    };

                    ContHeaderToDWPSet.push(newObject);
                    oController
                        .getView()
                        .getModel("localJson")
                        .setProperty("/ContHeaderToDWPSet", ContHeaderToDWPSet);
                    dataModel.refresh();
                    oController.handleCloseFragments();
                },

                // 4) open add dpr request dialog
                onDPRPress: function (oEvent) {
                    var itemsPath = oEvent
                        .getSource()
                        .getParent()
                        .getParent()
                        .getBinding("items").sPath,
                        sPath = oEvent.getSource().getBindingContext("localJson").getPath(),
                        dataModel = this.getModel("localJson"),
                        sObject = dataModel.getProperty(sPath),
                        oController = this;

                    oController.downPaymentObject = sObject;

                    if (oController._selectDPRCreateDialog) {
                        oController._selectDPRCreateDialog.destroy();
                        oController._selectDPRCreateDialog = null;
                    }
                    if (!oController._selectDPRCreateDialog) {
                        oController._selectDPRCreateDialog = sap.ui.xmlfragment(
                            oController.getView().getId(),
                            "cic.sd.contract.webapp.view.fragments.contract.dialogs.AddDownPaymentRequest",
                            oController,
                        );
                        oController
                            .getView()
                            .addDependent(oController._selectDPRCreateDialog);
                    }
                    oController._selectDPRCreateDialog.open();
                },
                onChangeDPType: function (oEvent) {
                    var selectedKey = this.byId("idSelectDPType").getSelectedKey();

                    if (selectedKey === "DP") {
                        this.getView().byId("idAddendumSelected").setSelectedKey("");
                        this.getView().byId("idVariationSelected").setSelectedKey("");
                        this.getView().byId("idAddendumSelected").setVisible(false);
                        this.getView().byId("idVariationSelected").setVisible(false);
                    } else if (selectedKey === "ADD") {
                        this.getView().byId("idAddendumSelected").setSelectedKey("");
                        this.getView().byId("idVariationSelected").setSelectedKey("");
                        this.getView().byId("idAddendumSelected").setVisible(true);
                        this.getView().byId("idVariationSelected").setVisible(false);
                    } else if (selectedKey === "VAR") {
                        this.getView().byId("idAddendumSelected").setSelectedKey("");
                        this.getView().byId("idVariationSelected").setSelectedKey("");
                        this.getView().byId("idAddendumSelected").setVisible(false);
                        this.getView().byId("idVariationSelected").setVisible(true);
                    }
                },

                ////////Down Payment Request//////////////
                onAddDPRDialog: function () {
                    var oController = this,
                        canContinue = true,
                        percentage,
                        newObject = {},
                        oModel = this.getView().getModel("localJson"),
                        ContHeaderToDWPRDIVSet =
                            this.getView()
                                .getModel("localJson")
                                .getProperty("/ContHeaderToDWPRDIVSet") || [];

                    var inputs = [
                        this.getView().byId("idCreateAmountText"),
                        this.getView().byId("idCreatePercText"),
                        this.getView().byId("idCreateDueOnText"),
                    ];

                    inputs.forEach(function (oInput) {
                        oInput.setValueState("None");
                        if (
                            oInput.getValue() === "" ||
                            oInput.getValue() === undefined ||
                            oInput.getValue() === null
                        ) {
                            canContinue = false;
                            oInput.setValueState("Error");
                        }
                    });

                    if (!canContinue) {
                        sap.m.MessageToast.show(
                            this.getView()
                                .getModel("i18n")
                                .getResourceBundle()
                                .getText("Msg_Mandatory"),
                        );
                        return;
                    }
                    percentage = this.getView().byId("idCreatePercText").getValue();
                    oController.onValidateDownPaymentRequest(
                        oController.downPaymentObject,
                        percentage,
                    );

                    if (oController.downPaymentObject.Category == "MN") {
                    } else if (oController.downPaymentObject.Category == "ADD") {
                    } else if (oController.downPaymentObject.Category == "VAR") {
                    }

                    var oDP = oController.downPaymentObject;
                    newObject = {
                        ContractNo: oDP.ContractNo || "",
                        Variation: "",
                        Category: oDP.Category,
                        CategoryDesc: oDP.CategoryDesc,
                        Perc: this.byId("idCreatePercText").getValue(),
                        Amount: this.byId("idCreateAmountText").getValue(),
                        DueDate: this.byId("idCreateDueOnText").getDateValue(),
                        Status: "CREATED",
                    };
                    ContHeaderToDWPRDIVSet.push(newObject);
                    oModel.setProperty("/ContHeaderToDWPRDIVSet", ContHeaderToDWPRDIVSet);
                    oModel.refresh();

                    oController._selectDPRCreateDialog.close();
                },
                onValidateDownPaymentRequest: function (object, percentage) {
                    var ContHeaderToDWPRDIVSet = this.getView()
                        .getModel("localJson")
                        .getProperty("/ContHeaderToDWPRDIVSet");
                    $.each(
                        ContHeaderToDWPRDIVSet.aNewDeduction,
                        function (index, value) { },
                    );
                },
                onDeleteDownPaymentRequest: function (oEvent) {
                    var itemsPath = oEvent
                        .getSource()
                        .getParent()
                        .getParent()
                        .getBinding("items").sPath,
                        sPath = oEvent.getSource().getBindingContext("localJson").getPath(),
                        splitedPath = oEvent
                            .getSource()
                            .getParent()
                            .getBindingContext("localJson")
                            .getPath()
                            .split("/"),
                        sIndex = parseInt(splitedPath[2]),
                        dataModel = this.getModel("localJson"),
                        sObject = dataModel.getProperty(sPath),
                        oController = this,
                        aItems = dataModel.getProperty(itemsPath),
                        i18nBundle = oController
                            .getView()
                            .getModel("i18n")
                            .getResourceBundle();

                    var dialog = new sap.m.Dialog({
                        title: i18nBundle.getText("Delete"),
                        type: "Message",
                        content: new sap.m.Text({
                            text: i18nBundle.getText("DeleteWarningMsg"),
                        }),
                        beginButton: new sap.m.Button({
                            text: i18nBundle.getText("Delete"),
                            type: "Emphasized",
                            press: function () {
                                if (sObject.Flg == "A") {
                                    aItems.splice(sIndex, 1);
                                    dataModel.setProperty(itemsPath, aItems);
                                    dataModel.refresh();
                                } else {
                                    sObject.Flg = "D";
                                    //   aItems.splice(sIndex, 1);
                                    dataModel.setProperty(itemsPath, aItems);
                                }
                                dialog.close();
                                dataModel.refresh();
                            },
                        }),
                        endButton: new sap.m.Button({
                            text: i18nBundle.getText("Cancel"),
                            press: function () {
                                dialog.close();
                            },
                        }),
                        afterClose: function () {
                            dialog.destroy();
                        },
                    });
                    dialog.open();
                },
                onCalculateAmount: function (oEvent) {
                    var oController = this;
                    var Perc = oController.getView().byId("idCreatePercText").getValue();

                    if (parseFloat(Perc) > 100 || parseFloat(Perc) <= 0) {
                        sap.m.MessageToast.show(
                            oController.getResourceBundle().getText("Invalidpercent"),
                        );

                        oController.byId("idCreatePercText").setValueState("Error");
                        oController.byId("idCreatePercText").setValue("");
                    } else {
                        var Amount = parseFloat(
                            (parseFloat(Perc) * oController.downPaymentObject.TotalAmount) /
                            100,
                        );

                        oController.byId("idCreatePercText").setValueState("None");
                        oController.byId("idCreateAmountText").setValueState("None");
                        oController
                            .byId("idCreateAmountText")
                            .setValue(isNaN(Amount) ? "" : Amount.toFixed(2));
                    }
                },
                //calculating percentage from amount
                onCalculatePercent: function (oEvent) {
                    var oController = this;
                    var Amount = oController
                        .getView()
                        .byId("idCreateAmountText")
                        .getValue();
                    if (
                        parseFloat(Amount) >
                        parseFloat(oController.downPaymentObject.TotalAmount) ||
                        parseFloat(Amount) <= 0
                    ) {
                        sap.m.MessageToast.show(
                            oController
                                .getView()
                                .getModel("i18n")
                                .getResourceBundle()
                                .getText("InvalidAmount"),
                        );
                        oController
                            .getView()
                            .byId("idCreateAmountText")
                            .setValueState("Error");
                    } else {
                        var perc =
                            parseFloat(Amount / oController.downPaymentObject.TotalAmount) *
                            100;
                        oController
                            .getView()
                            .byId("idCreateAmountText")
                            .setValueState("None");
                        oController
                            .getView()
                            .byId("idCreatePercText")
                            .setValueState("None");
                        oController
                            .getView()
                            .byId("idCreatePercText")
                            .setValue(perc.toFixed(5));
                    }
                },

                /////////////////////Notes////////////////////
                onAddNote: function () {
                    var oModel = this.getView().getModel("localJson");
                    var sNoteText = this.getView().byId("contractNoteInput").getValue();

                    var aNotes = oModel.getProperty("/ContHeaderToNoteSet") || [];

                    if (!sNoteText || !sNoteText.trim()) {
                        sap.m.MessageToast.show("Please enter a note before adding.");
                        return;
                    }

                    aNotes.push({
                        notetext: sNoteText,
                        // createdOn: new Date(),
                        itemno: 0,
                        Flg: "A",
                    });

                    oModel.setProperty("/ContHeaderToNoteSet", aNotes);
                    this.getView().byId("contractNoteInput").setValue("");
                },
                onDeleteNote: function (oEvent) {
                    var dataModel = this.getView().getModel("localJson");
                    var sPath = oEvent
                        .getSource()
                        .getBindingContext("localJson")
                        .getPath();
                    var sObject = oEvent
                        .getSource()
                        .getBindingContext("localJson")
                        .getObject();

                    var iIndex = parseInt(
                        sPath.substring(sPath.lastIndexOf("/") + 1),
                        10,
                    );
                    var sArrayPath = sPath.substring(0, sPath.lastIndexOf("/"));

                    if (sObject.Flg == "A") {
                        var aItems = dataModel.getProperty(sArrayPath);
                        aItems.splice(iIndex, 1);

                        dataModel.setProperty(sArrayPath, aItems);
                        dataModel.refresh();
                    }
                },

                ///////////////////////////Attachment //////////////////////////////
                handleAddAttachmentPress: function (oEvent) {
                    // var oController = this;
                    // if (oController._addAttachmentDialog) {
                    //     oController._addAttachmentDialog.destroy();
                    //     oController._addAttachmentDialog = null;
                    // }
                    // if (!oController._addAttachmentDialog) {
                    //     oController._addAttachmentDialog = sap.ui.xmlfragment(oController.getView().getId(), "cic.sd.contract.webapp.view.fragments.contract.dialogs.Attachment",
                    //         oController);
                    //     oController.getView().addDependent(oController._addAttachmentDialog);
                    // }
                    // oController._addAttachmentDialog.open();

                    if (!this._addAttachmentDialog) {
                        this._addAttachmentDialog = sap.ui.xmlfragment(
                            this.getView().getId(),
                            "cic.sd.contract.webapp.view.fragments.contract.dialogs.Attachment",
                            this,
                        );
                        this.getView().addDependent(this._addAttachmentDialog);
                    }
                    var oFileUploader = this.byId("idRequestAttachment");

                    oFileUploader.clear();
                    oFileUploader.data("details", null);

                    this._addAttachmentDialog.open();
                },

                handleUploadPress: function (oEvent) {
                    var attachmentTypes = [
                        "pdf",
                        "jpg",
                        "jpeg",
                        "png",
                        "txt",
                        "xls",
                        "xlsx",
                        "xlsm",
                        "xltx",
                        "xltm",
                        "doc",
                        "docx",
                    ];
                    var oController = this;
                    var id = oEvent.getParameters().id;
                    var oFileUploader = sap.ui.getCore().byId(id);
                    oFileUploader.data("details", "");
                    var periodIndex = oFileUploader.getValue().lastIndexOf(".");
                    var filename = oFileUploader.getValue().substring(0, periodIndex);
                    if (!oFileUploader.getValue()) {
                        oController.handleErrorMessageBox(
                            oController.getResourceBundle().getText("baseMSGNoAttachment"),
                        );
                        return;
                    }
                    var file = jQuery.sap.domById(oFileUploader.getId() + "-fu").files[0];
                    var type = file.type;

                    var fileType = file.name.substring(periodIndex + 1, file.name.length);
                    fileType = fileType.toLowerCase();
                    if ($.inArray(fileType, attachmentTypes) > -1) {
                        var BASE64_MARKER = "data:" + file.type + ";base64,";
                        var reader = new FileReader();
                        reader.onload = (function (theFile) {
                            return function (evt) {
                                var base64Index =
                                    evt.target.result.indexOf(BASE64_MARKER) +
                                    BASE64_MARKER.length;
                                var base64 = evt.target.result.substring(base64Index);
                                var attachment = {
                                    attachmentvalue: base64,
                                    attachmentextension: fileType,
                                    attachmentvfilename: filename,
                                    attachmentdocno: oController
                                        .getView()
                                        .getModel("localJson")
                                        .getProperty("/contractno"),
                                    Flg: "A",
                                };
                                oFileUploader.data("details", JSON.stringify(attachment));
                            };
                        })(file);
                        reader.readAsDataURL(file);
                    } else {
                        oFileUploader.data("details", null);
                        oFileUploader.setValue("");
                        oController.handleErrorMessageBox(
                            oController
                                .getResourceBundle()
                                .getText("baseMSGMismatchAttachmentType", [
                                    attachmentTypes.join(", "),
                                ]),
                        );
                    }
                },

                onAddAttachment: function (oEvent) {
                    var oFileUploader = this.byId("idRequestAttachment");
                    var sDetails = oFileUploader.data("details");

                    if (!sDetails) {
                        MessageBox.warning("Please select a file");
                        return;
                    }
                    var oAttachment = JSON.parse(sDetails);
                    var oLocalModel = this.getView().getModel("localJson");
                    var aAttachment = oLocalModel.getProperty("/AttachmentSet") || [];

                    aAttachment.push(oAttachment);
                    oLocalModel.setProperty("/AttachmentSet", aAttachment);
                },

                onCancelAttachment: function (oEvent) {
                    this._addAttachmentDialog.close();
                },

                _onAttachmentItemPress: function (oEvent) {
                    sap.ui.core.BusyIndicator.show();

                    // var that = this,
                    //     viewModel = this.getView().getModel("localJson"),
                    //     ReqId = viewModel.getProperty("/RequestId"),
                    //     object = oEvent.getSource().getBindingContext("localJson").getObject(),
                    //     path = `/PrintAttachmentSet(RequestId='` + object.attachmentdocno + `',SequenceNo='` + object.SequenceNo + `')/$value`;

                    // var url = this.getOwnerComponent().getModel().sServiceUrl + path;
                    // window.open(url, '_blank');

                    var object = oEvent
                        .getSource()
                        .getBindingContext("localJson")
                        .getObject();
                    debugger;

                    // var oPayload = {
                    //     attachmentdocno: object.attachmentdocno,
                    //     attachmentid: object.attachmentid,
                    // };

                    // this._createRaw("/PrintAttachmentSet", oPayload)
                    Promise.resolve({
                        value: object.attachmentvalue,
                    })
                        .then(function (data) {
                            debugger;
                            var base64Data = data.value;

                            // Decode base64 to binary
                            var byteCharacters = atob(base64Data);
                            var byteNumbers = new Array(byteCharacters.length);

                            for (var i = 0; i < byteCharacters.length; i++) {
                                byteNumbers[i] = byteCharacters.charCodeAt(i);
                            }

                            var byteArray = new Uint8Array(byteNumbers);
                            // var blob = new Blob([byteArray], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
                            var blob = new Blob([byteArray], {
                                type: "application/octet-stream",
                            });

                            // Create a temporary link to download
                            var link = document.createElement("a");
                            link.href = window.URL.createObjectURL(blob);
                            link.download =
                                object.attachmentvfilename + "." + object.attachmentextension;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            sap.ui.core.BusyIndicator.hide();
                        })
                        .catch(function (oError) {
                            sap.ui.core.BusyIndicator.hide();
                            MessageBox.error(
                                oError.message || "Failed to download attachment.",
                            );
                        });
                },

                //------------Delete Item-----------------------
                onDeleteItem: function (oEvent) {
                    var ocontroller = this,
                        dataModel = this.getModel("localJson"),
                        itemsPath = oEvent
                            .getSource()
                            .getParent()
                            .getParent()
                            .getBinding("items").sPath,
                        splitedPath = oEvent
                            .getSource()
                            .getParent()
                            .getBindingContext("localJson")
                            .getPath()
                            .split("/"),
                        sIndex = parseInt(splitedPath[2]),
                        sObject = oEvent
                            .getSource()
                            .getBindingContext("localJson")
                            .getObject(),
                        aItems = dataModel.getProperty(itemsPath),
                        i18nBundle = ocontroller
                            .getView()
                            .getModel("i18n")
                            .getResourceBundle();

                    var dialog = new sap.m.Dialog({
                        title: i18nBundle.getText("Delete"),
                        type: "Message",
                        content: new sap.m.Text({
                            text: i18nBundle.getText("DeleteWarningMsg"),
                        }),
                        beginButton: new sap.m.Button({
                            text: i18nBundle.getText("Delete"),
                            type: "Emphasized",
                            press: function () {
                                if (sObject.Flg == "A") {
                                    aItems.splice(sIndex, 1);
                                    dataModel.setProperty(itemsPath, aItems);
                                    dataModel.refresh();
                                } else {
                                    sObject.Flg = "D";
                                    //   aItems.splice(sIndex, 1);
                                    dataModel.setProperty(itemsPath, aItems);
                                }
                                dialog.close();
                                dataModel.refresh();
                            },
                        }),
                        endButton: new sap.m.Button({
                            text: i18nBundle.getText("Cancel"),
                            press: function () {
                                dialog.close();
                            },
                        }),
                        afterClose: function () {
                            dialog.destroy();
                        },
                    });
                    dialog.open();
                },

                //////////COMMON Add//////////////////////
                // Add Item Dynamically for create and display screens
                onAddItem: function (oEvent) {
                    var dataModel = this.getView().getModel("localJson");
                    var sTarget = oEvent.getSource().data("target"),
                        itemsPath = "",
                        oController = this,
                        newObject = {};

                    if (sTarget === "Retention") {
                        itemsPath = "/ContHeaderToRetentionSet";
                    } else if (sTarget === "DP") {
                        itemsPath = "/ContHeaderToDWPSet";
                    } else if (sTarget === "Deduction") {
                        itemsPath = "/ContHeaderToDeductionSet";
                    } else if (sTarget === "Discount") {
                        itemsPath = "/ContHeaderToDiscountSet";
                    } else if (sTarget === "AD") {
                        itemsPath = "/ContHeaderToAdvancePaymentSet";
                    } else if (sTarget === "PS") {
                        itemsPath = "/ContHeaderToPaymentScheduleSet";
                    } else if (sTarget === "SocialInsurance") {
                        itemsPath = "/ContHeaderToSocialInsuranceSet";
                    } else if (sTarget === "WHT") {
                        itemsPath = "/ContHeaderToWthSet";
                    } else if (sTarget === "VAT") {
                        itemsPath = "/ContHeaderToVatSet";
                    } else if (sTarget === "Tolerance") {
                        itemsPath = "/ContHeaderToToleranceSet";
                    } else if (sTarget === "MOS") {
                        itemsPath = "/ContHeaderToMosSet";
                    }

                    if (itemsPath == "/ContHeaderToRetentionSet") {
                        newObject = {
                            Flg: "A",
                            Category: "",
                            Perc: "0.00",
                        };
                    } else if (itemsPath === "/ContHeaderToDWPSet") {
                        newObject = {
                            CategoryDesc: "",
                            Variation: "",
                            Amount: "",
                            Perc: "",
                            DpDate: "",
                            Status: "",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToDeductionSet") {
                        newObject = {
                            Category: "",
                            Amount: "0.00",
                            Perc: "0.00",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToDiscountSet") {
                        newObject = {
                            contractno: "",
                            category: "",
                            calculationtype: "",
                            perc: "0.00",
                            amount: "0.00",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToAdvancePaymentSet") {
                        newObject = {
                            category: "",
                            categorydesc: "",
                            amount: "",
                            perc: "",
                            currency: "",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToPaymentScheduleSet") {
                        newObject = {
                            category: "",
                            categorydesc: "",
                            amount: "",
                            perc: "",
                            currency: "",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToSocialInsuranceSet") {
                        newObject = {
                            // Category: "",
                            Amount: "0.00",
                            Perc: "0.00",
                            CalculationType: "",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToVatSet") {
                        newObject = {
                            Category: "VTAX",
                            TaxCode: "",
                            TaxPerc: "0.00",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToWthSet") {
                        newObject = {
                            Category: "WTAX",
                            WthCode: "",
                            WthPerc: "0.00",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToToleranceSet") {
                        newObject = {
                            Category: "",
                            Perc: "0.00",
                            Flg: "A",
                        };
                    } else if (itemsPath === "/ContHeaderToMosSet") {
                        newObject = {
                            Category: "",
                            Quotation: "",
                            DivisionNo: "",
                            Perc: "0.00",
                            Flg: "A",
                        };
                    }
                    var aEntitySet = dataModel.getProperty(itemsPath) || [];

                    aEntitySet.push(newObject);
                    dataModel.setProperty(itemsPath, aEntitySet);
                },

                //**************************Allocate MOS******************************** */

                onAllocateMOS: function (oEvent) {
                    var oController = this;
                    var oSource = oEvent.getSource();
                    var oContext = oSource.getBindingContext("localJson");

                    if (oContext) {
                        oController._sSelectedMOSPath = oContext.getPath();
                    }

                    if (!oController._oAllocateDialog) {
                        oController._oAllocateDialog = sap.ui.xmlfragment(
                            oController.getView().getId(),
                            "cic.sd.contract.webapp.view.fragments.contract.dialogs.AllocateMOS",
                            oController,
                        );
                        oController.getView().addDependent(oController._oAllocateDialog);
                    }

                    oController.byId("filterMOSQuotation").setValue("");
                    oController.byId("filterMOSDivision").setValue("");
                    oController.byId("filterMOSWBS").setValue("");
                    oController.byId("filterMOSIndicator").setSelectedKey("");

                    var oTable = oController.byId("tblAllocateMOS");
                    if (oTable) {
                        oTable.clearSelection();
                        oTable.getBinding("rows").filter([]);
                    }

                    oController._oAllocateDialog.open();
                },

                onCancelAllocateMOS: function () {
                    this._oAllocateDialog.close();
                },

                onMOSSearch: function () {
                    var oController = this;
                    var aFilters = [];
                    var sQID = oController.byId("filterMOSQuotation").getValue();
                    var sDivision = oController.byId("filterMOSDivision").getValue();
                    var sIndicator = oController
                        .byId("filterMOSIndicator")
                        .getSelectedKey();
                    var sWBS = oController.byId("filterMOSWBS").getValue();

                    if (sQID) {
                        aFilters.push(new Filter("quotation", FilterOperator.EQ, sQID));
                    }
                    if (sDivision) {
                        aFilters.push(
                            new Filter("divisionno", FilterOperator.EQ, sDivision),
                        );
                    }
                    if (sIndicator) {
                        aFilters.push(
                            new Filter("contractualindicator", FilterOperator.EQ, sIndicator),
                        );
                    }
                    if (sWBS) {
                        aFilters.push(new Filter("wbs", FilterOperator.EQ, sWBS));
                    }

                    oController
                        .byId("tblAllocateMOS")
                        .getBinding("rows")
                        .filter(aFilters);
                },

                onClearMOSFilters: function () {
                    this.byId("filterMOSQuotation").setValue("");
                    this.byId("filterMOSDivision").setValue("");
                    this.byId("filterMOSWBS").setValue("");
                    this.byId("filterMOSIndicator").setSelectedKey("");
                    this.onMOSSearch();
                },

                onConfirmAllocateMOS: function () {
                    var oTable = this.byId("tblAllocateMOS");

                    var iSelectedIndex = oTable.getSelectedIndex();

                    if (iSelectedIndex === -1) {
                        MessageToast.show("Please select a row from the table first.");
                        return;
                    }

                    var oSelectedContext = oTable.getContextByIndex(iSelectedIndex);

                    var oSelectedData = oSelectedContext.getObject();
                    var oModel = this.getView().getModel("localJson");

                    if (this._sSelectedMOSPath && oSelectedData) {
                        oModel.setProperty(
                            this._sSelectedMOSPath + "/quotation",
                            oSelectedData.quotation,
                        );
                        oModel.setProperty(
                            this._sSelectedMOSPath + "/divisionno",
                            oSelectedData.divisionno,
                        );
                    }

                    this._oAllocateDialog.close();
                },

                //**********Create & Updata************* */

                _buildContractPayload: function () {
                    var oData = this.getView().getModel("localJson").getData();
                    return {
                        // Header
                        ContractNo: oData.ContractNo || "",
                        Customer: oData.Customer || "",
                        DocType: oData.DocType || "",
                        Description: oData.Description || "",
                        Project: oData.project || "",
                        SalesOrganization: oData.salesOrganization || "",
                        DistributionChannel: oData.distributionChannel || "",
                        Division: oData.division || "",
                        Currency: oData.currency || "",
                        SignOffDate: new Date(oData.signOffDate),
                        ValidFrom: new Date(oData.validFrom),
                        ValidTo: new Date(oData.validTo),

                        // Related tables
                        ContHeaderToDWPRDIVNav: oData.ContHeaderToDWPRDIVSet || [],

                        ContHeaderToDWPNav: oData.ContHeaderToDWPSet || [],

                        ContHeaderToVariationNav: oData.ContHeaderToVariationSet || [],

                        ContHeaderToDeductionNav: oData.ContHeaderToDeductionSet || [],

                        ContHeaderToSocialInsuranceNav:
                            oData.ContHeaderToSocialInsuranceSet || [],

                        ContHeaderToRetentionNav: oData.ContHeaderToRetentionSet || [],

                        ContHeaderToToleranceNav: oData.ContHeaderToToleranceSet || [],

                        ContHeaderToMosNav: oData.ContHeaderToMosSet || [],

                        ContHeaderToVatNav: oData.ContHeaderToVatSet || [],

                        ContHeaderToWthNav: oData.ContHeaderToWthSet || [],
                    };
                },

                onSubmit: function () {
                    var oController = this;
                    var oView = this.getView();
                    var oLocalModel = oView.getModel("localJson");
                    var oModel = this.getOwnerComponent().getModel();

                    var bCreate = oLocalModel.getProperty("/mode") === "create";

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

                            if (bCreate) {
                                oController._onCreateSuccess(oData.ContractNo);
                            } else {
                                oController._onUpdateSuccess();
                            }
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

                //after create: open the details screen of the new contract
                _onCreateSuccess: function (sContractNo) {
                    var oController = this;

                    // without the new number there is no details page to open
                    if (!sContractNo) {
                        MessageBox.warning(
                            this.getResourceBundle().getText("contractCreatedNoNumber"),
                        );
                        return;
                    }

                    MessageBox.success(
                        this.getResourceBundle().getText("contractCreated", [sContractNo]),
                        {
                            onClose: function () {
                                // true: replace the create page in the history, so Back does not return to the saved form
                                oController.getOwnerComponent().getRouter().navTo(
                                    "RouteDetails",
                                    {
                                        contractNumber: sContractNo,
                                    },
                                    true,
                                );
                            },
                        },
                    );
                },

                //after update: read the saved contract again, this also goes back to display mode
                _onUpdateSuccess: function () {
                    var oController = this;

                    MessageBox.success(
                        this.getResourceBundle().getText("contractUpdated"),
                        {
                            onClose: function () {
                                oController._bindJSONModel();
                            },
                        },
                    );
                },

                onValidFromToChange: function (oEvent) {
                    var oData = this.getView().getModel("localJson").getData();
                    var validFrom = oData.validFrom;
                    var validTo = oData.validTo;

                    if (validFrom && validTo && validFrom > validTo) {
                        sap.m.MessageToast.show("Valid To must be greater than Valid From");
                        oEvent.getSource().setValue("");
                    }
                },
            },
        );
    },
);
