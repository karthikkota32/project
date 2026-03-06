export const getCartUserPhone = () => localStorage.getItem("userPhone") || "guest";

export const getCartStorageKey = (userPhone = getCartUserPhone()) => `cart_${userPhone}`;

export const normalizeProductId = (product) =>
  String(product?.id ?? product?._id ?? product?.product_id ?? "");

const normalizeCartItem = (item) => ({
  product_id: String(item?.product_id ?? item?.id ?? ""),
  name: item?.name || "Unknown Product",
  price: Number(item?.price) || 0,
  image: item?.image || "",
  location: item?.location || "",
  quantity: Math.max(1, Number(item?.quantity) || 1),
});

const mergeCartItemsByProductId = (items) => {
  const map = new Map();

  items.forEach((raw) => {
    const item = normalizeCartItem(raw);
    if (!item.product_id) return;

    const existing = map.get(item.product_id);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      map.set(item.product_id, item);
    }
  });

  return Array.from(map.values());
};

export const readCartItems = (userPhone = getCartUserPhone()) => {
  const key = getCartStorageKey(userPhone);
  const canonical = JSON.parse(localStorage.getItem(key) || "[]");

  const legacyKeys = ["cart_null", "cart_undefined", "cart_"];
  const legacyItems = legacyKeys.flatMap((legacyKey) => {
    const raw = JSON.parse(localStorage.getItem(legacyKey) || "[]");
    return Array.isArray(raw) ? raw : [];
  });

  const merged = mergeCartItemsByProductId([
    ...(Array.isArray(canonical) ? canonical : []),
    ...legacyItems,
  ]);

  localStorage.setItem(key, JSON.stringify(merged));
  legacyKeys.forEach((legacyKey) => localStorage.removeItem(legacyKey));

  return merged;
};

export const writeCartItems = (items, userPhone = getCartUserPhone()) => {
  const key = getCartStorageKey(userPhone);
  const normalized = mergeCartItemsByProductId(Array.isArray(items) ? items : []);
  localStorage.setItem(key, JSON.stringify(normalized));
  return normalized;
};

export const addItemToCart = (product, quantity = 1, userPhone = getCartUserPhone()) => {
  const productId = normalizeProductId(product);
  if (!productId) {
    return { ok: false, items: readCartItems(userPhone), reason: "invalid-product" };
  }

  const items = readCartItems(userPhone);
  const index = items.findIndex((item) => String(item.product_id) === productId);

  if (index >= 0) {
    items[index].quantity = Math.max(1, Number(items[index].quantity) || 1) + Math.max(1, Number(quantity) || 1);
  } else {
    items.push({
      product_id: productId,
      name: product?.name || "Unknown Product",
      price: Number(product?.price) || 0,
      image: product?.image || "",
      location: product?.location || "",
      quantity: Math.max(1, Number(quantity) || 1),
    });
  }

  return { ok: true, items: writeCartItems(items, userPhone) };
};
