"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useMenu } from "./Chrome";
import { jumpToPosition } from "./Motion";
import { AdminModeSwitch, useAdminMode } from "@/components/PrivateRoom/PR-AdminMode";
import "./ScrollStory.css";
import FxGlbIcon from "./FxGlbIcon";
import { useJourneyScene } from "./JourneyContext";
import { journeyTop } from "./journeyNavigation";
export default function ScrollStory(_props: { onOpenTelegram: () => void }) {
  const reduced = useReducedMotion();
  const journey = useJourneyScene();
  const menu = useMenu();
  const admin = useAdminMode();
  const hero = useRef<HTMLElement>(null);
  // FX_PRIVATE_ROOM_DEEP_LINK_V1: /access -> /#landing, after React mounts the hero.
  useEffect(() => {
    if (window.location.hash !== "#landing") return;
    let cancelled = false;
    const positionHero = () => {
      if (cancelled || window.location.hash !== "#landing") return;
      const node = document.getElementById("landing");
      if (!node) return;
      jumpToPosition(journeyTop("landing") ?? (node.getBoundingClientRect().top + window.scrollY));
    };
    const frame = window.requestAnimationFrame(positionHero);
    const retry = window.setTimeout(positionHero, 250);
    return () => { cancelled = true; window.cancelAnimationFrame(frame); window.clearTimeout(retry); };
  }, []);

  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });

  const titleY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const asideY = useTransform(scrollYProgress, [0, 1], [0, -36]);
  const asideOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  return (
    <div className="fx-scroll-story">
      <section ref={hero} id="landing" className="fx-scroll-hero" aria-labelledby="fx-scroll-title">
        <span className="fx-scroll-axis" aria-hidden="true" />
        <header className="fx-scroll-topline">
          <div className="fx-scroll-brand-wrap">
            <button type="button" className="fx-scroll-brand" aria-label="USER FX home" onClick={() => { if (!admin.revealSwitch()) window.location.hash = "#/"; }}>
              <img src="/assets/userfx-logo-sin.png" alt="" width={34} height={34} />
              <span>
                USER FX
              </span>
            </button>
            <AdminModeSwitch />
          </div>
          <nav className="fx-scroll-quick-nav" aria-label="Landing navigation">
            <a href="#landing">Home</a>
            <a href="#spaces">Inside</a>
            <a href="#protocol">Protocol</a>
            <a href="#access">Access</a>
            <span className="fx-scroll-nav-actions">
              <button type="button" className="fx-scroll-nav-icon" aria-label="Open chat" title="Open chat" onClick={() => document.querySelector<HTMLButtonElement>("#fx-chat-dock .fx-web-chat-launcher")?.click()}>
                <img src="/assets/my-room/chat.png" alt="" />
              </button>
              <button type="button" className="fx-scroll-nav-icon" aria-label="Verify identity" title="Profile and identity" onClick={() => document.querySelector<HTMLButtonElement>(".fx-telegram-launch--hero")?.click()}>
                <img src="/assets/room-priv-user-lock.webp" alt="" />
              </button>
              <button type="button" className="fx-scroll-nav-icon fx-scroll-nav-menu" aria-label="Open full navigation" aria-expanded={menu.open} onClick={menu.toggle}>
                <span /><span /><span />
              </button>
            </span>
          </nav>
        </header>
        <div className="fx-scroll-hero-grid">
          <motion.div className="fx-scroll-parallax" style={reduced || journey ? undefined : { y: titleY, opacity: titleOpacity }}>
            <motion.div className="fx-scroll-hero-title" initial={reduced ? false : { opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}>
              <p className="fx-scroll-overline">
                <b>
                  01
                </b>
                <i aria-hidden="true" />
                <span>
                  YOUR MOMENT
                </span>
              </p>
              <h1 id="fx-scroll-title">
                <span>
                  YOUR
                </span>
                <span>
                  PRIVATE
                </span>
                <span className="fx-scroll-accent">
                  ROOM
                </span>
              </h1>
              <p className="fx-scroll-hero-subtitle">
                unlocked with your code.
              </p>
            </motion.div>
          </motion.div>
          <div className="fx-rose-stage">
            <div className="fx-rose-stage-particles">
              <FxGlbIcon src="/assets/logos.glb/fx-midnight.glb" className="fx-scroll-cover-crown" interactive swayAmount={0.14} />
            </div>
          </div>
          <motion.div className="fx-scroll-parallax fx-scroll-parallax--aside" style={reduced || journey ? undefined : { y: asideY, opacity: asideOpacity }}>
            <motion.aside className="fx-scroll-hero-aside" initial={reduced ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25, duration: 0.85 }}>
              <strong>
                01
              </strong>
              <p>
                PRIVATE ACCESS
                <span>
                  USER FX
                </span>
                <span>
                  CONTROLLED BY YOUR SCROLL
                </span>
              </p>
              <a href={journey ? "#crown-playground" : "#protocol"} className="fx-scroll-cue">
                <span>
                  {journey ? "SCROLL RIGHT" : "SCROLL DOWN"}
                </span>
                <span aria-hidden="true">
                  â†“
                </span>
              </a>
            </motion.aside>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
