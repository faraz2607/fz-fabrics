"use client";

// Route changes should render immediately. Pages with slower data requests
// already own their loading states, so avoid blocking navigation globally.
export default function NavigationLoader() {
  return null;
}
