import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./style.css";

type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  initDataUnsafe?: { user?: { first_name?: string; username?: string } };
};
declare global { interface Window { Telegram?: { WebApp?: TelegramWebApp } } }

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor?.("#090c10");
  tg.setBackgroundColor?.("#090c10");
  tg.setBottomBarColor?.("#0b1116");
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>
);