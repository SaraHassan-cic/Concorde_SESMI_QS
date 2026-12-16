# Fragments

- `common/FilterValueHelp`: generic filter value-help dialog.
- `contract/dialogs/`: Create Contract and Reference Quotation dialogs.
- `contract/FinancialSummary`: shared financial summary in the page header.
- `contract/sections/`: one file per main contract section: Header, Boqs, VariationOrders, Addendum, ContractTerms, Documents.

Create and Details reuse these fragments. Their views retain page-specific titles and footer actions. Header and Boqs contain section content; their existing section wrappers remain in each view to preserve IDs. The other four section fragments include their existing section wrappers.

ContractTerms contains all financial subsections. Documents contains notes, attachments, and approvals. Split a subsection further only when independent reuse or complexity justifies it.

Fragments inherit the host view's controller and models. File moves must update both XML fragmentName references and JavaScript loadFragment module names. Preserve existing IDs, bindings, events, and behavior during structural changes.