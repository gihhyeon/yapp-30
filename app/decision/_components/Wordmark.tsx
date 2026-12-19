import { Syncopate } from "next/font/google";
import styles from "./screen.module.css";

const syncopate = Syncopate({ subsets: ["latin"], weight: "700" });

export function Wordmark() {
  return <h1 className={`${styles.wordmark} ${syncopate.className}`}>Twodvent</h1>;
}
