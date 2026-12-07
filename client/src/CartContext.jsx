/**
 * CartContext.jsx
 * Manages the single-restaurant shopping cart and preferred campus delivery location
 * in localStorage, exposing addItem, removeItem, replaceCartWithItem, and clearCart.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';

const CART_STORAGE_KEY = 'swiggy_campus_cart';
const LOCATION_STORAGE_KEY = 'swiggy_campus_location';

const EMPTY_CART = {
  restaurantId: null,
  restaurantName: '',
  items: [],
};

const CartContext = createContext(null);

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_CART;
    const parsed = JSON.parse(raw);
    return {
      restaurantId: parsed.restaurantId || null,
      restaurantName: parsed.restaurantName || '',
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return EMPTY_CART;
  }
}

function loadLocation() {
  try {
    return localStorage.getItem(LOCATION_STORAGE_KEY) || 'Hostel B, Block 2';
  } catch {
    return 'Hostel B, Block 2';
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(loadCart);
  const [deliveryPlace, setDeliveryPlace] = useState(loadLocation);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(LOCATION_STORAGE_KEY, deliveryPlace);
  }, [deliveryPlace]);

  /**
   * Adds a dish to the cart.
   * Returns false if the cart currently contains items from a different restaurant
   * so the UI can prompt the user before replacing the cart.
   */
  function addItem(restaurant, dish) {
    if (
      cart.restaurantId &&
      cart.restaurantId !== restaurant.id &&
      cart.items.length > 0
    ) {
      return false;
    }

    setCart((prev) => {
      const existing = prev.items.find((item) => item.menuItemId === dish.id);
      const nextItems = existing
        ? prev.items.map((item) =>
            item.menuItemId === dish.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [
            ...prev.items,
            {
              menuItemId: dish.id,
              name: dish.name,
              price: dish.price,
              quantity: 1,
              isVeg: dish.is_veg,
            },
          ];

      return {
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        items: nextItems,
      };
    });

    return true;
  }

  function replaceCartWithItem(restaurant, dish) {
    setCart({
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      items: [
        {
          menuItemId: dish.id,
          name: dish.name,
          price: dish.price,
          quantity: 1,
          isVeg: dish.is_veg,
        },
      ],
    });
  }

  function removeItem(menuItemId) {
    setCart((prev) => {
      const nextItems = prev.items
        .map((item) =>
          item.menuItemId === menuItemId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0);

      if (nextItems.length === 0) {
        return EMPTY_CART;
      }

      return {
        ...prev,
        items: nextItems,
      };
    });
  }

  function clearCart() {
    setCart(EMPTY_CART);
  }

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const itemTotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        itemTotal,
        deliveryPlace,
        setDeliveryPlace,
        addItem,
        replaceCartWithItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return ctx;
}
