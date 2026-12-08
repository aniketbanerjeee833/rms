
import {
  itemApi,
  useAddCategoryMutation,
  useGetAllCategoriesQuery,
  useAddTaxTypeMutation,
  useGetAllTaxTypesQuery,
  useSetTaxStatusMutation,
} from "../../redux/api/itemApi";

import { useDispatch } from "react-redux";
import { useState } from "react";
import { toast } from "react-toastify";

import {
  foodItemApi,
  useToggleCategoryAvailabilityToBeShownOnMenuMutation,
  useUpdateFoodItemCategoryMutation,
} from "../../redux/api/foodItemApi";

export default function AddCategory() {
  const dispatch = useDispatch();

  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editingValue, setEditingValue] = useState("");

  const [taxRate, setTaxRate] = useState("GST5");

  // CATEGORY QUERIES AND MUTATIONS
  const { data: categories = [], isLoading } =
    useGetAllCategoriesQuery();

  const [addCategory, { isLoading: isAddingCategory }] =
    useAddCategoryMutation();

  const [toggleCategoryAvailabilityToBeShownOnMenu] =
    useToggleCategoryAvailabilityToBeShownOnMenuMutation();

  const [updateFoodItemCategory, { isLoading: isUpdatingCategory }] =
    useUpdateFoodItemCategoryMutation();

  // TAX QUERIES AND MUTATIONS
  const {
    data: taxResponse,
    isLoading: isTaxLoading,
  } = useGetAllTaxTypesQuery();

  const [addTaxType, { isLoading: isAddingTax }] =
    useAddTaxTypeMutation();

  const [setTaxStatus, { isLoading: isUpdatingTaxStatus }] =
    useSetTaxStatusMutation();

  const taxTypes = taxResponse?.data || [];

  // ADD CATEGORY
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!newCategory.trim()) {
      setCategoryError("Category cannot be empty");
      return;
    }

    try {
      const res = await addCategory({
        body: { Item_Category: newCategory.trim() },
      }).unwrap();

      if (res?.success) {
        toast.success("New Category added successfully!");
        dispatch(itemApi.util.invalidateTags(["Category"]));
        setNewCategory("");
        setCategoryError("");
      } else {
        toast.error(res?.message || "Category not added");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to add category");
    }
  };

  // TOGGLE CATEGORY MENU VISIBILITY
  const handleToggleCategoryAvailability = async (
    id,
    currentValue,
    itemCategory
  ) => {
    try {
      const res =
        await toggleCategoryAvailabilityToBeShownOnMenu(id).unwrap();

      if (res.success) {
        dispatch(itemApi.util.invalidateTags(["Category"]));

        toast.success(
          currentValue === 1
            ? `${itemCategory} shown in menu`
            : `${itemCategory} hidden from menu`
        );
      }
    } catch (err) {
      toast.error("Failed to update category");
    }
  };

  // UPDATE CATEGORY NAME
  const handleUpdateCategory = async (id) => {
    if (!editingValue.trim()) return;

    try {
      const res = await updateFoodItemCategory({
        Category_Id: id,
        newCategoryName: editingValue.trim(),
      }).unwrap();

      if (res?.success !== false) {
        setEditingId(null);
        setEditingValue("");

        dispatch(itemApi.util.invalidateTags(["Category"]));
        dispatch(foodItemApi.util.invalidateTags(["Food-Item"]));

        toast.success("Category updated successfully!");
      }
    } catch (err) {
      toast.error("Failed to update category");
    }
  };

  // TAX TYPE AND RATE DISPLAY
  // const getTaxParts = (taxCode) => {
  //   if (taxCode === "NONE") {
  //     return {
  //       type: "NONE",
  //       rate: "0%",
  //     };
  //   }

  //   const match = taxCode?.match(/^(IGST|GST)(.+)$/);

  //   if (!match) {
  //     return {
  //       type: taxCode || "-",
  //       rate: "-",
  //     };
  //   }

  //   return {
  //     type: match[1],
  //     rate: `${match[2]}%`,
  //   };
  // };
const getTaxParts = (taxCode) => {
  if (taxCode === "NONE") {
    return {
      type: "NONE",
      rate: "0%",
      cgst: "0%",
      sgst: "0%",
    };
  }

  const match = taxCode?.match(/^(IGST|GST)(.+)$/);

  if (!match) {
    return {
      type: taxCode || "-",
      rate: "-",
      cgst: "-",
      sgst: "-",
    };
  }

  const totalRate = Number(match[2]);

  return {
    type: match[1],
    rate: `${totalRate}%`,
    cgst:
      match[1] === "GST" ? `${(totalRate / 2).toFixed(2)}%` : "-",
    sgst:
      match[1] === "GST" ? `${(totalRate / 2).toFixed(2)}%` : "-",
  };
};
  // ADD TAX TYPE
  const handleAddTaxRate = async () => {
    if (!taxRate) {
      toast.error("Please select a tax type");
      return;
    }

    try {
      const res = await addTaxType({
        body: {
          tax_type: taxRate,
        },
      }).unwrap();

      if (res?.success) {
        toast.success("Tax type added and activated successfully!");
      } else {
        toast.error(res?.message || "Failed to add tax type");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to add tax type");
    }
  };

  // ACTIVATE / DEACTIVATE TAX TYPE
  const handleTaxStatusChange = async (id, checked) => {
    try {
      const res = await setTaxStatus({
        id,
        is_active: checked ? 1 : 0,
      }).unwrap();

      if (res?.success) {
        toast.success(
          checked
            ? "Tax type activated successfully"
            : "Tax type deactivated successfully"
        );
      } else {
        toast.error(res?.message || "Failed to update tax status");
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update tax status");
    }
  };

 
return (
  <div className="
    min-h-[calc(100vh-100px)]
    lg:h-[calc(100vh-100px)]
    overflow-y-auto lg:overflow-hidden
    bg-white p-3 md:p-6 rounded-lg
    flex flex-col
  ">

    {/* HEADER */}
    <div className="mb-4 shrink-0">
      <h4 className="text-xl md:text-2xl font-bold mb-1">
        Category & Tax Management
      </h4>

      <p className="text-gray-500 text-sm">
        Manage food categories and takeaway GST configuration.
      </p>
    </div>

    {/* MAIN GRID */}
    <div className="
      grid grid-cols-1 lg:grid-cols-5
      gap-4 lg:gap-6
      lg:flex-1 lg:min-h-0
      lg:overflow-hidden
    ">

      {/* LEFT: CATEGORY MANAGEMENT */}
      <div className="lg:col-span-3 min-w-0 min-h-0">

        <div className="
          border border-gray-200 rounded-lg
          p-3 md:p-4 bg-white
          min-h-[360px] h-[360px]
          lg:h-full lg:min-h-0
          flex flex-col
        ">

          <h5 className="text-lg font-bold mb-3 shrink-0">
            Manage Categories
          </h5>

          {/* ADD CATEGORY */}
          <form onSubmit={handleSubmit} className="shrink-0">

            <div className="flex items-end gap-2">

              <div className="flex-1 min-w-0">
                <label className="block text-sm font-medium mb-1">
                  Item Category
                  <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => {
                    setNewCategory(e.target.value);
                    setCategoryError("");
                  }}
                  style={{ marginBottom: "0px" }}
                  placeholder="Enter category name"
                  className="w-full outline-none border-b-2 text-gray-900 py-2"
                />

                {categoryError && (
                  <p className="text-red-500 text-xs mt-1">
                    {categoryError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isAddingCategory}
                style={{ backgroundColor: "#ff0000" }}
                className="text-white text-sm px-4 py-2 rounded shrink-0 disabled:opacity-50"
              >
                {isAddingCategory ? "Adding..." : "Add"}
              </button>

            </div>
          </form>

          {/* CATEGORY HEADER */}
          <div className="mt-4 mb-2 flex justify-between items-center shrink-0">

            <h6 className="font-semibold text-gray-700 text-sm">
              All Categories
            </h6>

            <span className="text-xs text-gray-500">
              {categories?.length || 0} categories
            </span>

          </div>

          {/* CATEGORY LIST */}
          <div className="
            flex-1 min-h-[150px] lg:min-h-0
            overflow-y-auto overflow-x-hidden
            overscroll-contain pr-2 pb-2 space-y-2
          ">

            {isLoading ? (
              <p className="text-gray-500 text-sm py-4">
                Loading categories...
              </p>
            ) : !categories?.length ? (
              <p className="text-gray-500 text-sm py-4">
                No categories found.
              </p>
            ) : (
              categories.map((cat) => (
                <div
                  key={cat.id}
                  className="
                    flex flex-wrap sm:flex-nowrap
                    justify-between items-center gap-2
                    px-3 py-3 bg-white border
                    rounded-md
                  "
                >

                  {/* CATEGORY NAME */}
                  <div className="flex items-center gap-2 min-w-0 flex-1">

                    {editingId === cat.id ? (
                      <>
                        <input
                          type="text"
                          value={editingValue}
                          onChange={(e) =>
                            setEditingValue(e.target.value)
                          }
                          className="border rounded px-2 py-1 text-sm w-full min-w-0"
                        />

                        <button
                          type="button"
                          disabled={isUpdatingCategory}
                          onClick={() => handleUpdateCategory(cat.id)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-xs shrink-0"
                        >
                          Save
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingValue("");
                          }}
                          className="bg-gray-200 px-3 py-1 rounded text-xs shrink-0"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="text-sm font-medium whitespace-normal break-words min-w-0">
                          {cat.Item_Category}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditingValue(cat.Item_Category);
                          }}
                          className="text-gray-500 hover:text-black shrink-0"
                        >
                          ✏️
                        </button>
                      </>
                    )}

                  </div>

                  {/* MENU VISIBILITY */}
                  <div className="flex items-center gap-2 shrink-0 ml-auto">

                    <span
                      className={`text-xs whitespace-nowrap ${
                        cat.is_shown_on_menu === 1
                          ? "text-green-600"
                          : "text-gray-500"
                      }`}
                    >
                      {cat.is_shown_on_menu === 1
                        ? "Active"
                        : "Inactive"}
                    </span>

                    <input
                      type="checkbox"
                      checked={cat.is_shown_on_menu === 1}
                      onChange={(e) =>
                        handleToggleCategoryAvailability(
                          cat.id,
                          e.target.checked ? 1 : 0,
                          cat.Item_Category
                        )
                      }
                      className="w-4 h-4 cursor-pointer accent-red-600"
                    />

                  </div>

                </div>
              ))
            )}

          </div>
        </div>
      </div>


      {/* RIGHT: GST CONFIGURATION */}
      <div className="lg:col-span-2 min-w-0 min-h-0">

        <div className="
          border border-gray-200 rounded-lg
          p-3 md:p-4 bg-white
          min-h-[430px] h-[430px]
          lg:h-full lg:min-h-0
          flex flex-col
        ">

          {/* GST HEADER */}
          <div className="mb-4 shrink-0">

            <h5 className="text-lg font-bold text-gray-900">
              GST Configuration
            </h5>

            <p className="text-sm text-gray-500 mt-1">
              Add and manage GST rates for billing.
            </p>

          </div>

          {/* ADD GST RATE */}
          <div className="shrink-0">

            <label className="block text-sm font-medium mb-2 text-gray-700">
              Select GST Rate
            </label>

            <div className="flex gap-2">

              <select
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="
                  flex-1 min-w-0 border rounded-md
                  px-3 py-2 bg-white text-sm outline-none
                "
              >
                <option value="NONE">None</option>
                <option value="GST0">GST @0%</option>
                <option value="GST0.25">GST @0.25%</option>
                <option value="GST3">GST @3%</option>
                <option value="GST5">GST @5%</option>
                <option value="GST12">GST @12%</option>
                <option value="GST18">GST @18%</option>
                <option value="GST28">GST @28%</option>
                <option value="GST40">GST @40%</option>
              </select>

              <button
                type="button"
                onClick={handleAddTaxRate}
                disabled={isAddingTax}
                style={{ backgroundColor: "#ff0000" }}
                className="text-white text-sm px-4 py-2 rounded shrink-0 disabled:opacity-50"
              >
                {isAddingTax ? "Adding..." : "Add"}
              </button>

            </div>
          </div>


          {/* TAX LIST HEADER */}
          <div className="
            grid grid-cols-[minmax(0,1fr)_85px_90px]
            items-center gap-2
            mt-5 mb-2 px-2 shrink-0
          ">

            <span className="text-xs font-semibold text-gray-600">
              Tax Type
            </span>

            <span className="text-xs font-semibold text-gray-600 text-center">
              Rate
            </span>

            <span className="text-xs font-semibold text-gray-600 text-right">
              Status
            </span>

          </div>


          {/* SCROLLABLE TAX LIST */}
          <div className="
            flex-1 min-h-[200px] lg:min-h-0
            overflow-y-auto overflow-x-hidden
            overscroll-contain space-y-2 pr-1
          ">

            {isTaxLoading ? (
              <p className="text-sm text-gray-500 py-3">
                Loading tax types...
              </p>
            ) : taxTypes.length === 0 ? (
              <p className="text-sm text-gray-500 py-3">
                No tax types added yet.
              </p>
            ) : (
              taxTypes.map((tax) => {

                const { type, rate, cgst, sgst } =
                  getTaxParts(tax.tax_type);

                const isActive = Number(tax.is_active) === 1;

                return (
                  <div
                    key={tax.id}
                    className="
                      grid grid-cols-[minmax(0,1fr)_85px_90px]
                      items-center gap-2
                      px-2 py-3 bg-white
                      border border-gray-200
                      rounded-md
                    "
                  >

                    {/* TAX TYPE */}
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-gray-800">
                        {type}
                      </span>
                    </div>


                    {/* RATE + CGST / SGST */}
                    <div className="flex flex-col items-center min-w-0">

                      <span className="text-sm font-semibold text-gray-800">
                        {rate}
                      </span>

                      {type === "GST" && (
                        <div className="mt-1 flex flex-col items-center gap-0.5">

                          <span className="text-[10px] text-gray-500 whitespace-nowrap">
                            CGST {cgst}
                          </span>

                          <span className="text-[10px] text-gray-500 whitespace-nowrap">
                            SGST {sgst}
                          </span>

                        </div>
                      )}

                    </div>


                    {/* STATUS */}
                    <div className="flex items-center justify-end gap-1.5 min-w-0">

                      <span
                        className={`text-[11px] whitespace-nowrap ${
                          isActive
                            ? "text-green-600"
                            : "text-gray-500"
                        }`}
                      >
                        {isActive ? "Active" : "Inactive"}
                      </span>

                      <input
                        type="checkbox"
                        checked={isActive}
                        disabled={isUpdatingTaxStatus}
                        onChange={(e) =>
                          handleTaxStatusChange(
                            tax.id,
                            e.target.checked
                          )
                        }
                        className="w-4 h-4 shrink-0 cursor-pointer accent-red-600"
                      />

                    </div>

                  </div>
                );
              })
            )}

          </div>


          {/* FOOTER */}
          <div className="border-t mt-3 pt-3 shrink-0">

            <p className="text-xs text-gray-500">
              The active tax type will be used by the billing screen.
            </p>

          </div>

        </div>
      </div>

    </div>
  </div>
);

}
