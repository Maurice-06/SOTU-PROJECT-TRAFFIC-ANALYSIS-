"use client";

import { useEffect } from "react";

export function HideV0Logo() {
  useEffect(() => {
    // Masquer le logo V0/V2
    const hideV0Logo = () => {
      const selectors = [
        '[data-vercel-analytics]',
        '[data-v0]',
        '[class*="v0"]',
        '[class*="V0"]',
        'a[href*="v0.app"]',
        'a[href*="vercel.com"]',
      ];

      selectors.forEach((selector) => {
        try {
          const elements = document.querySelectorAll(selector);
          elements.forEach((el) => {
            const text = el.textContent || "";
            if (
              text.includes("V0") ||
              text.includes("V2") ||
              text.includes("v0.app") ||
              el.getAttribute("href")?.includes("v0.app") ||
              el.getAttribute("href")?.includes("vercel.com")
            ) {
              (el as HTMLElement).style.display = "none";
              (el as HTMLElement).style.visibility = "hidden";
              (el as HTMLElement).style.opacity = "0";
            }
          });
        } catch (e) {
          // Ignore errors
        }
      });
    };

    // Exécuter immédiatement et après le chargement
    hideV0Logo();
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", hideV0Logo);
    }
    window.addEventListener("load", hideV0Logo);

    // Observer les changements du DOM pour masquer les logos ajoutés dynamiquement
    const observer = new MutationObserver(hideV0Logo);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  return null;
}
