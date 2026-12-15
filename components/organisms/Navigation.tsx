"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogIn, ShoppingBag } from "lucide-react";
import { isAdmin, useAuth } from "../auth/AuthContext";
import { Brand } from "../atoms/Brand";
import { hydrateCart, selectCartCount, useCartStore } from "@/lib/cart-store";

export function Navigation({ solid = false }: { solid?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bump, setBump] = useState(false);
  const { user, isLoading, isInitialized } = useAuth();
  const sessionReady = isInitialized && !isLoading;
  const cartCount = useCartStore(selectCartCount);
  const previousCount = useRef(cartCount);

  useEffect(() => {
    void hydrateCart();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Short pop on the badge only when the cart grows (not on removal/initial hydrate).
  useEffect(() => {
    const grew = cartCount > previousCount.current;
    previousCount.current = cartCount;
    if (!grew) return;
    setBump(true);
    const timer = window.setTimeout(() => setBump(false), 250);
    return () => window.clearTimeout(timer);
  }, [cartCount]);

  const links = solid
    ? [
        ["Inicio", "/"],
        ["Nosotros", "/#nosotros"],
        ["Cursos", "/cursos"],
        ["Productos", "/productos"],
        ["Contacto", "/#contacto"],
      ]
    : [
        ["Inicio", "#inicio"],
        ["Nosotros", "#nosotros"],
        ["Cursos", "/cursos"],
        ["Productos", "/productos"],
        ["Contacto", "#contacto"],
      ];

  return (
    <nav
      className={`nav ${solid ? "nav-solid" : ""} ${scrolled ? "nav-scrolled" : ""}`}
      aria-label="Navegación principal"
    >
      <Link href="/" className="font-brand text-[22px] text-[#E57A3A]">
        <Brand />
      </Link>
      <div id="nav-links" className={`nav-links ${open ? "open" : ""}`}>
        {links.map(([label, href]) => (
          <Link key={href} href={href} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        {!sessionReady || !user ? null : (
          <>
            {isAdmin(user) && <Link href="/admin">Admin</Link>}
            <Link href="/dashboard">Academia</Link>
          </>
        )}
      </div>
      <div className="nav-actions">
        <Link
          className="nav-cart"
          href="/checkout/productos"
          aria-label={`Carrito, ${cartCount} productos`}
        >
          <ShoppingBag aria-hidden="true" size={20} strokeWidth={1.6} />
          {cartCount > 0 && (
            <span className={`nav-cart-badge ${bump ? "is-bump" : ""}`} aria-hidden="true">
              {cartCount}
            </span>
          )}
        </Link>
        {!sessionReady ? null : user ? (
          <Link className="avatar" href="/perfil" aria-label="Abrir perfil">
            {user.initials}
          </Link>
        ) : (
          <Link className="nav-cta" href="/login" aria-label="Iniciar sesión">
            <LogIn className="nav-cta-icon" aria-hidden="true" size={18} strokeWidth={1.8} />
            <span className="nav-cta-label">Iniciar sesión</span>
          </Link>
        )}
        <button
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="nav-links"
          onClick={() => setOpen(!open)}
        >
          Menú <span>{open ? "×" : "＋"}</span>
        </button>
      </div>
    </nav>
  );
}
