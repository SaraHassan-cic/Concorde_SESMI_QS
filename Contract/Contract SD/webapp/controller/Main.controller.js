sap.ui.define(
  [
    "./BaseController",
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/FilterType",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageBox"
  ],
  (
    BaseController,
    Controller,
    JSONModel,
    Filter,
    FilterOperator,
    FilterType,
    Spreadsheet,
    MessageBox
  ) => {
    "use strict";

    return BaseController.extend("cic.sd.contract.webapp.controller.Main", {
      onInit() {
        this.getView().setModel(
          new JSONModel({
            busy: false,
            exporting: false,

            // Contract Filters
            filters: this._getDefaultFilters(),

            // Quotation
            quotationNumber: "",
            quotationCount: 0,
            ContQuotationSet: [],
            quotationLoaded: false,
            quotationBusy: false,
            quotationFilters: this._getQuotationFilters()
          }),
          "localJson"
        );
      },
      _getDefaultFilters() {
        return {
          customerId: "",
          contractNumber: "",
          contractType: "",
          description: "",
          salesOrganization: "",
          distributionChannel: "",
          division: "",
          createdFrom: null,
          createdTo: null,
          createdBy: "",
          status: ""
        };

      },
      _getQuotationFilters() {
        return {
          quotationId: "",
          customerId: "",
          customerReference: "",
          salesOrganization: "",
          distributionChannel: "",
          division: "",
          CreatedAt: ""
        }
      },


      //on Search button click, get the filter values and apply the filters to the contract table
      onSearch() {
        var aFilters = [];
        var oLocalModel = this.getView().getModel("localJson");
        var sCustomerId = this.byId("customerInput").getValue();
        var sContractNo = this.byId("contractNumberInput").getValue();
        var sContractType = this.byId("contractTypeInput").getValue();
        var sDescription = this.byId("descriptionInput").getValue();
        var sSalesOrganization = this.byId("salesOrganizationInput").getValue();
        var sDistributionChannel = this.byId("distributionChannelInput").getValue();
        var sDivision = this.byId("divisionInput").getValue();
        var oCreatedFrom = this.byId("createdFromInput").getDateValue();
        var oCreatedTo = this.byId("createdToInput").getDateValue();
        var sCreatedBy = this.byId("createdByInput").getValue();
        var sStatus = this.byId("statusSelect").getSelectedKey();


        if (sCustomerId) {
          aFilters.push(
            new Filter("Customer", FilterOperator.Contains, sCustomerId)
          );
        }

        if (sContractNo) {
          aFilters.push(
            new Filter("ContractNo", FilterOperator.Contains, sContractNo)
          );
        }

        if (sContractType) {
          aFilters.push(
            new Filter("DocType", FilterOperator.EQ, sContractType)
          );
        }

        if (sDescription) {
          aFilters.push(
            new Filter("Description", FilterOperator.Contains, sDescription)
          );
        }

        if (sSalesOrganization) {
          aFilters.push(
            new Filter("SalesOrganization", FilterOperator.Contains, sSalesOrganization)
          );
        }

        if (sDistributionChannel) {
          aFilters.push(
            new Filter("DistributionChannel", FilterOperator.Contains, sDistributionChannel)
          );
        }

        if (sDivision) {
          aFilters.push(
            new Filter("Division", FilterOperator.Contains, sDivision)
          );
        }
        if (oCreatedFrom) {
          aFilters.push(
            new Filter("CreatedAt", FilterOperator.GE, oCreatedFrom)
          );
        }

        if (oCreatedTo) {
          aFilters.push(
            new Filter("CreatedAt", FilterOperator.LE, oCreatedTo)
          );
        }
        if (sStatus) {
          aFilters.push(
            new Filter("Status", FilterOperator.EQ, sStatus)
          );
        }
        var oBinding = this.byId("contractTable").getBinding("items");
        if (oBinding) {
          oBinding.filter(aFilters, FilterType.Application);
        }

      },
      //on Clear button click, reset the filter values and clear the filters from the contract table
      onClearFilters() {
        this.getView()
          .getModel("localJson")
          .setProperty("/filters", this._getDefaultFilters());

        this.byId("contractTable")
          .getBinding("items")
          .filter([], FilterType.Application);
      },

      //update the contract count 
      onContractsUpdateFinished: function (oEvent) {
        var iTotal = oEvent.getParameter("total");

        this.getView()
          .getModel("localJson")
          .setProperty("/contractCount", iTotal);
      },

      //on export download button click, export the filtered contract data to excel
      onExportContracts: function () {
        var oBinding = this.byId("contractTable").getBinding("items");
        if (!oBinding) {
          return;
        }
        var oLocalModel = this.getView().getModel("localJson");
        if (oLocalModel.getProperty("/exporting")) {
          return;
        }
        oLocalModel.setProperty("/exporting", true);
        var osheet = new Spreadsheet({
          workbook: {
            columns: this.createColumnConfig()
          },
          dataSource: oBinding,
          fileName: "Contracts.xlsx"
        });
        return osheet.build().catch(function () {
          MessageBox.error("Failed to export Contracts");
        })
          .finally(function () {
            osheet.destroy();
            oLocalModel.setProperty("/exporting", false);
          });
      },
      createColumnConfig: function () {
        var oResourceBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
        return [
          {
            label: oResourceBundle.getText("columnContractNumber"),
            property: "ContractNo",
            type: "String",
            width: "20"
          },
          {
            label: oResourceBundle.getText("columnSalesDocument"),
            property: "SalesDocument",
            type: "String",
            width: "20"
          },
          {
            label: oResourceBundle.getText("columnDescription"),
            property: "Description",
            type: "String",
            width: 35
          },
          {
            label: oResourceBundle.getText("columnContractType"),
            property: "DocType",
            type: "String",
            width: 15
          },
          {
            label: oResourceBundle.getText("columnCustomer"),
            property: "Customer",
            type: "String",
            width: 20
          },
          {
            label: oResourceBundle.getText("columnCreatedBy"),
            property: "CreatedBy",
            type: "String",
            width: 20
          },
          {
            label: oResourceBundle.getText("columnCreatedOn"),
            property: "CreatedOn",
            type: "Date",
            format: "dd-mm-yyyy",
            width: 18
          },
          {
            label: oResourceBundle.getText("columnStatus"),
            property: "Status",
            type: "String",
            width: 18
          }


        ];
      },

      //open create contract dialog
      async onOpenCreateContract() {
        if (!this._pCreateContractDialog) {
          this._pCreateContractDialog = this.loadFragment({
            name: "cic.sd.contract.webapp.view.fragments.contract.dialogs.CreateContract",
          });
        }
        const oDialog = await this._pCreateContractDialog;
        oDialog.open();
      },

      //Close create contract dialog
      async onCancelCreateContract() {
        const oDialog = await this._pCreateContractDialog;
        oDialog.close();
      },


      //Open ValueHelp of Reference Quotation
      async onOpenReferenceQuotation() {
        if (!this._ReferenceQuotationDialog) {
          this._ReferenceQuotationDialog = this.loadFragment({
            name: "cic.sd.contract.webapp.view.fragments.contract.dialogs.ReferenceQuotation",
          });
        }
        const oDialog = await this._ReferenceQuotationDialog;
        this.byId("referenceQuotationTable").removeSelections(true);

        this.getView()
          .getModel("localJson")
          .setProperty("/canConfirmQuotation", false);
        oDialog.open();
      },

      //update the quotation count: total is the number of all matching records, not only the loaded rows
      onQuotationsUpdateFinished: function (oEvent) {
        this.getView()
          .getModel("localJson")
          .setProperty("/quotationCount", oEvent.getParameter("total"));
      },

    //search quotations by the filter values in the reference quotation dialog
     onSearchQuotations: function () {
    var aFilters = [];
    var oLocalModel = this.getView().getModel("localJson");
    var sQuotationId = this.byId("quotationFilterIdInput").getValue();
    var sCustomerId = this.byId("quotationFilterCustomerInput").getValue();
    var sCustomerReference = this.byId("quotationFilterCustomerReferenceInput").getValue();
    var sSalesOrganization = this.byId("quotationFilterSalesOrganizationInput").getValue();
    var sDistributionChannel = this.byId("quotationFilterDistributionChannelInput").getValue();
    var sDivision = this.byId("quotationFilterDivisionInput").getValue();
    var sCreatedOn = this.byId("quotationFilterCreatedOnInput").getValue();

    if (sQuotationId) {
        aFilters.push(
            new Filter("SalesQuotation", FilterOperator.Contains, sQuotationId)
        );
    }

    if (sCustomerId) {
        aFilters.push(
            new Filter("Kunnr", FilterOperator.Contains, sCustomerId)
        );
    }

    if (sCustomerReference) {
        aFilters.push(
            new Filter("CustomerRef", FilterOperator.Contains, sCustomerReference)
        );
    }

    if (sSalesOrganization) {
        aFilters.push(
            new Filter("SalesOrganization", FilterOperator.Contains, sSalesOrganization)
        );
    }

    if (sDistributionChannel) {
        aFilters.push(
            new Filter("DistributionChannel", FilterOperator.Contains, sDistributionChannel)
        );
    }

    if (sDivision) {
        aFilters.push(
            new Filter("OrganizationDivision", FilterOperator.Contains, sDivision)
        );
    }

    if (sCreatedOn) {
        aFilters.push(
            new Filter("CreatedAt", FilterOperator.Contains, sCreatedOn)
        );
    }

    var oBinding = this.byId("referenceQuotationTable").getBinding("items");
        if (oBinding) {
          oBinding.filter(aFilters, FilterType.Application);
        }
},
  //clear the quotation filters in the reference quotation dialog
    onClearQuotationFilters() {
        this.getView()
          .getModel("localJson")
          .setProperty("/quotationFilters", this._getQuotationFilters());

        this.byId("referenceQuotationTable")
          .getBinding("items")
          .filter([], FilterType.Application);
      },
      //select the Quotation number when click confirm

      async onConfirmReferenceQuotation() {
        const oTable = this.byId("referenceQuotationTable");
        const oSelectedItem = oTable.getSelectedItem();

        if (!oSelectedItem) {
          MessageBox.warning("Please select a quotation");
          return;
        }
        const oContext = oSelectedItem.getBindingContext();
        const sQuotationId = oContext.getProperty("SalesQuotation");

        this.getView()
          .getModel("localJson")
          .setProperty("/quotationNumber", sQuotationId);

        const oDialog = await this._ReferenceQuotationDialog;
        oDialog.close();
      },

      async onCancelReferenceQuotation() {
        const oDialog = await this._ReferenceQuotationDialog;
        oDialog.close();

      },
      async onCreateContract() {
        const sQuotationId = (
          this.getView()
            .getModel("localJson")
            .getProperty("/quotationNumber") || ""
        ).trim();

        if (!sQuotationId) {
          MessageBox.warning("Please enter or select a quotation.");
          return;
        }

        const oDialog = await this._pCreateContractDialog;
        oDialog.close();

        this.getOwnerComponent().getRouter().navTo("RouteCreate", {
          quotationId: sQuotationId
        });
      },

      //Details page Routing on contract press
      onContractPress: function (oEvent) {
        var oContext = oEvent.getSource().getBindingContext();
        var sContractNo = oContext.getProperty("ContractNo");

        this.getOwnerComponent().getRouter().navTo("RouteDetails", { contractNumber: sContractNo });
      },

      onCreatedFromToChange: function (oEvent) {
        var createdFrom = this.getView().byId("createdFromInput").getValue();
        var createdTo = this.getView().byId("createdToInput").getValue();

        if (createdFrom && createdTo && createdFrom > createdTo) {
          sap.m.MessageToast.show("Created To must be greater than Created From");
          oEvent.getSource().setValue("");
        }
      },


    });
  }
);
