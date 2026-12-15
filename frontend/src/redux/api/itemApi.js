import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const itemApi = createApi({
  reducerPath: "itemApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "http://192.168.1.45:4000/api/",
    credentials: "include",
  }),
  tagTypes: ["Item", "New-Item", "Category", "Tax", "Purchase", "Sale"],
  endpoints: (builder) => ({

    getAllItems: builder.query({
      query: ({ page, search = "", fromDate = "", toDate = "" } = {}) => {
        const params = new URLSearchParams();

        if (page) params.append("page", page);
        if (search) params.append("search", search);
        if (fromDate) params.append("fromDate", fromDate);
        if (toDate) params.append("toDate", toDate);

        const queryString = params.toString();

        return queryString
          ? `item/get-all-items?${queryString}`
          : "item/get-all-items";
      },
      providesTags: ["Item"],
    }),

    getAllNewItems: builder.query({
      query: ({ page, search = "", fromDate = "", toDate = "" } = {}) => {
        const params = new URLSearchParams();

        if (page) params.append("page", page);
        if (search) params.append("search", search);
        if (fromDate) params.append("fromDate", fromDate);
        if (toDate) params.append("toDate", toDate);

        const queryString = params.toString();

        return queryString
          ? `item/get-all-new-items?${queryString}`
          : "item/get-all-new-items";
      },
      providesTags: ["New-Item"],
    }),

    addItem: builder.mutation({
      query: ({ body }) => ({
        url: "item/add-item",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Item", id: "LIST" }],
    }),

    editItem: builder.mutation({
      query: ({ body, Item_Id }) => ({
        url: `item/edit-item/${Item_Id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Item", "Purchase", "Sale"],
    }),

    getEachItemBillAndInvoiceNumbers: builder.query({
      query: (Item_Id) =>
        `item/each-item-bill-and-invoice-numbers/${Item_Id}`,
      providesTags: ["Item"],
    }),

    addCategory: builder.mutation({
      query: ({ body }) => ({
        url: "item/add-category",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Category"],
    }),

    getAllCategories: builder.query({
      query: () => "item/get-all-categories",
      providesTags: ["Category"],
    }),

    getEachItemSalesPurchasesDetails: builder.query({
      query: (Item_Id) =>
        `item/each-item-sales-purchase-details/${Item_Id}`,
      providesTags: ["Item"],
    }),

    printEachItemSalesPurchasesDetailsReport: builder.mutation({
      query: (payload) => ({
        url: "item/print-each-item-sales-purchases-report",
        method: "POST",
        body: JSON.stringify(payload),
        headers: {
          "Content-Type": "application/json",
        },
        responseHandler: (response) => response.blob(),
      }),
    }),

    // TAX SETTINGS

    addTaxType: builder.mutation({
      query: ({ body }) => ({
        url: "item/add-tax-type",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Tax"],
    }),

    getActiveTaxType: builder.query({
      query: () => "item/get-active-tax-type",
      providesTags: ["Tax"],
    }),

    getAllTaxTypes: builder.query({
      query: () => "item/get-all-tax-types",
      providesTags: ["Tax"],
    }),

    setTaxStatus: builder.mutation({
      query: ({ id, is_active }) => ({
        url: `item/set-tax-status/${id}`,
        method: "PATCH",
        body: { is_active },
      }),
      invalidatesTags: ["Tax"],
    }),

  }),
});

export const {
  useGetAllItemsQuery,
  useGetAllNewItemsQuery,
  useAddItemMutation,
  useEditItemMutation,
  useGetEachItemBillAndInvoiceNumbersQuery,

  useAddCategoryMutation,
  useGetAllCategoriesQuery,

  useGetEachItemSalesPurchasesDetailsQuery,
  usePrintEachItemSalesPurchasesDetailsReportMutation,

  // TAX HOOKS
  useAddTaxTypeMutation,
  useGetActiveTaxTypeQuery,
  useGetAllTaxTypesQuery,
  useSetTaxStatusMutation,

} = itemApi;