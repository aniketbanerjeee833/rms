
export default function FoodItemModal({
  onClose,
  foodItem,
  editingFoodItem,
}) {
  const imageUrl = foodItem?.Item_Image
    ? `http://192.168.1.45:4000/uploads/food-item/${foodItem.Item_Image}`
    : null;

  return (
    <div
      style={{
        position: "fixed",
        inset: "4rem 0 0 0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.3)",
        backdropFilter: "blur(4px)",
        zIndex: 50,
        padding: "1rem",
        overflowY: "auto",
        boxSizing: "border-box",
      }}
    >
      <div
        className="bg-white w-full max-w-3xl rounded-lg shadow-lg p-6 sm:p-8"
        style={{
          maxHeight: "calc(100vh - 6rem)",
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-lg font-semibold text-gray-900">
            {editingFoodItem ? "Edit Food Item" : "View Food Item"}
          </h4>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
            style={{
              backgroundColor: "transparent",
              height: "30px",
              width: "30px",
              fontSize: "20px",
            }}
          >
            ✕
          </button>
        </div>

        {/* First row: Category, Name, Image */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          {/* Category */}
          <div className="min-w-0">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>

            <input
              type="text"
              value={foodItem?.Item_Category ?? ""}
              readOnly
              className="form-control"
              style={{
                width: "100%",
                marginBottom: 0,
                backgroundColor: "#f9fafb",
              }}
            />
          </div>

          {/* Item Name */}
          <div className="min-w-0">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Item Name
            </label>

            <input
              type="text"
              value={foodItem?.Item_Name ?? ""}
              readOnly
              className="form-control"
              style={{
                width: "100%",
                marginBottom: 0,
                backgroundColor: "#f9fafb",
              }}
            />
          </div>

          {/* Item Image */}
          <div className="min-w-0">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Item Image
            </label>

            <div className="h-10 w-full flex items-center gap-2">
              <div className="w-16 h-10 shrink-0 border border-gray-200 rounded overflow-hidden bg-gray-50 flex items-center justify-center">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={foodItem?.Item_Name || "Food item"}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-gray-400 text-xs">
                    No Image
                  </span>
                )}
              </div>

              <span className="text-xs text-gray-500 truncate">
                {foodItem?.Item_Image || "No image uploaded"}
              </span>
            </div>
          </div>
        </div>

        {/* Order Type Pricing */}
        <div className="mt-3 mb-2">
          <h6 className="font-semibold text-gray-800 mb-3">
            Order Type Pricing
          </h6>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Dine-In */}
            <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-3">
              <h6 className="font-semibold text-gray-800 mb-3">
                Dine-In
              </h6>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Dine-In Price
                </label>

                <input
                  type="text"
                  value={foodItem?.DineIn_Item_Price ?? ""}
                  readOnly
                  className="form-control"
                  style={{
                    width: "100%",
                    marginBottom: 0,
                    backgroundColor: "#f3f4f6",
                    cursor: "not-allowed",
                  }}
                />
              </div>
            </section>

            {/* Takeaway */}
            <section className="min-w-0 rounded-lg border border-gray-200 bg-white p-3">
              <h6 className="font-semibold text-gray-800 mb-3">
                Takeaway
              </h6>

              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  Takeaway Price
                </label>

                <input
                  type="text"
                  value={foodItem?.Takeaway_Item_Price ?? ""}
                  readOnly
                  className="form-control"
                  style={{
                    width: "100%",
                    marginBottom: 0,
                    backgroundColor: "#f3f4f6",
                    cursor: "not-allowed",
                  }}
                />
              </div>
            </section>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-4 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="text-white font-bold py-2 px-4 rounded"
            style={{ backgroundColor: "black" }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
