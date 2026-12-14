import { useEffect, useState, useCallback, useRef } from "react";
import { X, Plus, Minus, ShoppingCart, Trash2, ArrowRight, Hash, Heart } from "lucide-react";
import { useCart } from "../../src/contexts/useCart";
import { createOrder } from "../../api/manageOrder";
import { useConfirmation } from "../../src/contexts/useConfirmation";
import { useNavigate } from "react-router-dom";
import { getOptimizedCloudinaryUrl } from "../../utils/cloudinaryImage";
import { isAxiosError } from "axios";
import foodCover from "../../src/assets/foods-images/food-cover.jpg";

export default function CartPopup() {
  const { items, isOpen, close: contextClose, updateQty, removeItem, subtotal, cGst, sGst, total, clearCart } = useCart();

  const { setType } = useConfirmation();

  const navigate = useNavigate();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [tableNumber, setTableNumber] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [tipRate, setTipRate] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tipAmount = +(subtotal * tipRate / 100).toFixed(2);
  const amountBeforeRoundOff = +(total + tipAmount).toFixed(2);
  const roundOff = +(Math.round(amountBeforeRoundOff) - amountBeforeRoundOff).toFixed(2);
  const orderTotal = Math.round(amountBeforeRoundOff);

  // -------- Animation states --------
  const [active, setActive] = useState(false);     // is the panel visible (slide in/out)?
  const closingRef = useRef(false);                // prevent double-close triggers
  const historyEntryRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Trigger slide-in when cart opens
  useEffect(() => {
    if (isOpen) {
      closingRef.current = false;
      // Small delay to ensure the off-screen initial state renders first
      const timer = setTimeout(() => setActive(true), 10);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Custom close handler that plays the exit animation, then calls the real close
  const handleClose = useCallback(() => {
    if (closingRef.current) return;           // ignore if already closing
    closingRef.current = true;
    if (historyEntryRef.current) {
      historyEntryRef.current = false;
      window.history.back();
    }
    setCheckoutOpen(false);
    setError(null);
    setActive(false);                         // start slide-out

    setTimeout(() => {
      contextClose();                         // now actually close (sets isOpen = false)
      closingRef.current = false;
    }, 300);                                   // match transition duration (duration-300)
  }, [contextClose]);

  useEffect(() => {
    if (!isOpen || !window.matchMedia("(max-width: 767px)").matches) return;

    if (!historyEntryRef.current) {
      const currentState = window.history.state;
      window.history.pushState(
        typeof currentState === "object" && currentState !== null
          ? { ...currentState, cartPopupOpen: true }
          : { cartPopupOpen: true },
        "",
      );
      historyEntryRef.current = true;
    }

    const handlePopState = () => {
      historyEntryRef.current = false;
      handleClose();
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isOpen, handleClose]);

  const handleNavigate = () => {
    handleClose();
    navigate("/our-menu");
  }

  // Keep the popup mounted through its closing animation.
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay with blur – closes on click */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
        onClick={handleClose}
      />

      {/* Side panel */}
      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col
          transition-transform duration-300 ease-out
          ${active ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-[#ff9900]" />
            Your Cart
            {items.length > 0 && (
              <span className="text-sm font-normal text-gray-400">
                ({items.length} {items.length === 1 ? "item" : "items"})
              </span>
            )}
          </h3>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 space-y-4">
              <ShoppingCart className="w-16 h-16 text-gray-200" />
              <p className="text-lg font-medium">Your cart is empty</p>
              <p className="text-sm">Add some delicious items to get started</p>
              <button
                onClick={handleNavigate}
                className="mt-4 px-6 py-2 text-sm font-medium text-[#ff9900] border border-[#ff9900] rounded-full hover:bg-orange-50 transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {items.map((it) => (
                <div
                  key={it.id}
                  className="flex gap-4 p-3 rounded-xl border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow"
                >
                  <img
                    src={it.image ? getOptimizedCloudinaryUrl(it.image, 160) : foodCover}
                    alt={it.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-800 truncate">{it.name}</div>
                    <div className="text-sm text-[#ff9900] font-medium mt-0.5">₹{it.price}</div>
                    <div className="flex items-center justify-between mt-3">
                      {/* Quantity controls */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateQty(it.id, it.qty - 1)}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 hover:border-gray-300 transition-all cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-sm font-medium">{it.qty}</span>
                        <button
                          onClick={() => updateQty(it.id, it.qty + 1)}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 hover:border-gray-300 transition-all cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      {/* Remove button */}
                      <button
                        onClick={() => removeItem(it.id)}
                        className="flex items-center gap-1 text-sm text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
                      >
                        <Trash2 size={15} />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer with total and checkout – only when cart has items */}
        {items.length > 0 && (
          <div className="border-t border-gray-100 px-6 py-5 bg-white">
            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between px-3">
                <span className="text-base text-gray-500">Subtotal</span>
                <span className="text-sm font-semibold text-gray-800">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between px-3">
                <span className="text-base text-gray-500">CGST (2.5%)</span>
                <span className="text-sm font-semibold text-gray-800">₹{cGst.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between px-3">
                <span className="text-base text-gray-500">SGST (2.5%)</span>
                <span className="text-sm font-semibold text-gray-800">₹{sGst.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-orange-100 bg-orange-50/70 px-3 py-2">
                <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Heart className="h-4 w-4 text-[#ff9900]" aria-hidden="true" />
                  Optional tip
                </span>
                <span className="text-sm font-bold tabular-nums text-[#ff9900]">₹{tipAmount.toFixed(2)}</span>
              </div>
              <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-3">
                <div className="flex items-center gap-2">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Choose a tip</p>
                    <p className="text-xs text-gray-500">Select an amount for the team</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {[0, 5, 10, 15].map((rate) => {
                    const amount = +(subtotal * rate / 100).toFixed(2);
                    const selected = tipRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        aria-pressed={selected}
                        aria-label={rate === 0 ? "No tip" : `${rate}% tip, ₹${amount.toFixed(2)}`}
                        onClick={() => setTipRate(rate)}
                        className={`flex min-w-0 cursor-pointer flex-col items-center rounded-lg border px-1 py-2 transition-colors ${
                          selected
                            ? "border-[#ff9900] bg-white text-[#ff9900] shadow-sm"
                            : "border-orange-100 bg-white/70 text-gray-600 hover:border-orange-300"
                        }`}
                      >
                        <span className="text-xs font-semibold">{rate === 0 ? "No tip" : `${rate}%`}</span>
                        <span className="mt-0.5 text-[10px] tabular-nums">₹{amount.toFixed(2)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2 border-t border-gray-100 pt-2">
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span>Round-off</span>
                  <span className="font-medium tabular-nums text-gray-700">
                    {roundOff > 0 ? "+" : ""}₹{roundOff.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-gray-700">Total</span>
                  <span className="text-2xl font-bold text-gray-800">₹{orderTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {!checkoutOpen ? (
              <button
                onClick={() => {
                  setError(null);
                  setCheckoutOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 bg-[#ff9900] text-white py-3.5 rounded-xl font-semibold hover:shadow-lg hover:from-[#ff8800] hover:to-[#ff6600] transition-all duration-200 cursor-pointer"
              >
                Proceed to Checkout
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="table-number" className="block text-sm font-semibold text-gray-800">
                    Table number
                  </label>
                  <div className="mt-1.5 flex items-center rounded-xl border border-gray-200 bg-gray-50 px-3 transition-colors focus-within:border-[#ff9900] focus-within:bg-white focus-within:ring-4 focus-within:ring-orange-100">
                    <Hash className="h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
                    <input
                      id="table-number"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, ""))}
                      aria-describedby="table-number-hint"
                      className="w-full bg-transparent px-3 py-2 text-base font-semibold text-gray-900 outline-none"
                      placeholder="Enter table number"
                    />
                  </div>
                  <p id="table-number-hint" className="mt-1 text-xs text-gray-500">
                    Enter the number of your dining table.
                  </p>
                </div>
                <div>
                  <label htmlFor="special-instructions" className="block text-sm font-semibold text-gray-800">
                    Special instructions (optional)
                  </label>
                  <textarea
                    id="special-instructions"
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    maxLength={500}
                    rows={2}
                    placeholder="Allergies, spice level, or anything else we should know"
                    aria-describedby="special-instructions-hint"
                    className="mt-1.5 w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-800 placeholder:text-gray-400 outline-none transition-colors focus:border-[#ff9900] focus:bg-white focus:ring-4 focus:ring-orange-100"
                  />
                  <div className="mt-1 flex items-center justify-between gap-3 text-xs text-gray-500">
                    <p id="special-instructions-hint">We’ll pass your note along to the kitchen.</p>
                    <p className="shrink-0 tabular-nums">{specialInstructions.length}/500</p>
                  </div>
                </div>
                {error && <div className="text-sm text-rose-600">{error}</div>}
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      setError(null);
                      const parsedTableNumber = Number(tableNumber);
                      if (!/^\d+$/.test(tableNumber) || !Number.isSafeInteger(parsedTableNumber) || parsedTableNumber <= 0) {
                        setError("Table number must be a positive integer");
                        return;
                      }

                      // require auth
                      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
                      if (!token) {
                        setError("Please login to complete checkout");
                        return;
                      }

                      const payloadItems = items.map((it) => ({ item: it.id, quantity: it.qty }));
                      setLoading(true);
                      try {
                        await createOrder(payloadItems, parsedTableNumber, specialInstructions, tipAmount);
                        clearCart();
                        setTipRate(0);
                        handleClose();
                        setType("order");
                      } catch (err: unknown) {
                        console.error(err);
                        if (isAxiosError<{ message?: string }>(err) && (err.response?.status === 401 || err.response?.status === 403)) {
                          setError("Please login to complete checkout");
                        } else {
                          const message = isAxiosError<{ message?: string }>(err)
                            ? err.response?.data?.message
                            : undefined;
                          setError(message || "Failed to create order");
                        }
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                    className="flex-1 bg-[#ff9900] text-white py-2 rounded-lg font-semibold cursor-pointer hover:bg-[#ff8800] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    {loading ? "Placing..." : "Place Order"}
                  </button>
                  <button
                    onClick={() => setCheckoutOpen(false)}
                    disabled={loading}
                    className="flex-1 border border-gray-300 text-gray-600 rounded-lg py-2 font-semibold cursor-pointer hover:bg-gray-100 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
                {/* If not authenticated, offer quick login button */}
                {error === "Please login to complete checkout" && (
                  <div className="pt-2">
                    <button
                      onClick={() => {
                        handleClose();
                        navigate("/login");
                      }}
                      className="w-full text-sm text-white bg-blue-600 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                      Login to continue
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}